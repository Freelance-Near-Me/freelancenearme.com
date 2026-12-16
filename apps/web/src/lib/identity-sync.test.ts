import test from "node:test";
import assert from "node:assert/strict";
import { reconcileIdentity, verifiedPrimaryEmail, type SyncIdentity } from "./identity-sync";

const EMAIL = "person@example.test";
const OLD = "user_old";
const NEW = "user_new";
function account(values: Partial<SyncIdentity> = {}): SyncIdentity {
  return {
    id: "persisted-user", clerkId: OLD, email: EMAIL, role: "TALENT",
    clientProfile: null, talentProfile: null, stripeCustomerId: null, ...values,
  };
}
function fixture(initial: SyncIdentity[], options: { orphan?: boolean; history?: boolean; race?: boolean } = {}) {
  const rows = [...initial];
  const operations: string[] = [];
  const store = {
    byClerkId: async () => rows.find((u) => u.clerkId === NEW) ?? null,
    byEmail: async (email: string) => rows.filter((u) => u.email.toLowerCase() === email),
    create: async (email: string) => {
      operations.push("create");
      const row = account({ id: "new-row", clerkId: NEW, email });
      rows.push(row);
      if (options.race) throw Object.assign(new Error("concurrent insert"), { code: "P2002" });
      return row;
    },
    update: async (id: string, email: string) => {
      operations.push("update");
      const row = rows.find((u) => u.id === id && u.clerkId === NEW)!;
      row.email = email;
      return row;
    },
    isPriorIdentityMissing: async () => options.orphan === true,
    reclaimPending: async (prior: SyncIdentity) => {
      operations.push("reclaim");
      if (options.history) return null;
      const row = rows.find((u) => u.id === prior.id && u.clerkId === OLD)!;
      row.clerkId = NEW;
      return row;
    },
  };
  return { rows, operations, run: (email: string | null = EMAIL, recovery = true) =>
    reconcileIdentity(NEW, email, recovery, store) };
}

test("only the verified primary address is accepted", () => {
  const email_addresses = [
    { id: "a", email_address: "Person@Example.Test", verification: { status: "verified" } },
    { id: "b", email_address: "unverified@example.test", verification: { status: "unverified" } },
  ];
  assert.equal(verifiedPrimaryEmail({ primary_email_address_id: "a", email_addresses }), EMAIL);
  assert.equal(verifiedPrimaryEmail({ primary_email_address_id: "b", email_addresses }), null);
  assert.equal(verifiedPrimaryEmail({ email_addresses }), null);
});

test("new registration creates one marketplace record", async () => {
  const f = fixture([]);
  assert.equal((await f.run())?.clerkId, NEW);
  assert.equal(f.rows.length, 1);
  assert.equal((await f.run())?.id, "new-row");
  assert.equal(f.rows.length, 1);
});

test("unverified signup cannot reserve a unique email", async () => {
  const f = fixture([]);
  assert.equal(await f.run(null), null);
  assert.deepEqual(f.operations, []);
});

test("returning linked account keeps id, role and profile", async () => {
  const row = account({ clerkId: NEW, role: "CLIENT", clientProfile: { id: "profile" } });
  const f = fixture([row]);
  assert.deepEqual(await f.run(), row);
  assert.deepEqual(f.operations, ["update"]);
});

test("recover an abandoned unfinished account in production without replacing its row", async () => {
  const row = account();
  const f = fixture([row], { orphan: true });
  assert.equal((await f.run())?.id, "persisted-user");
  assert.equal(f.rows[0].clerkId, NEW);
  assert.equal(f.rows.length, 1);
  assert.deepEqual(f.operations, ["reclaim"]);
});

test("active Clerk identity collision is not reassigned", async () => {
  const f = fixture([account()]);
  assert.equal(await f.run(), null);
  assert.equal(f.rows[0].clerkId, OLD);
  assert.deepEqual(f.operations, []);
});

test("preview or webhook cannot reclaim a record", async () => {
  const f = fixture([account()], { orphan: true });
  assert.equal(await f.run(EMAIL, false), null);
  assert.deepEqual(f.operations, []);
});

test("protected roles, profiles and payment identities are never auto-reclaimed", async () => {
  for (const row of [
    account({ role: "ADMIN" }),
    account({ clientProfile: {} }),
    account({ talentProfile: {} }),
    account({ stripeCustomerId: "stripe-linked" }),
    account({ clerkId: "seed_admin_1" }),
  ]) {
    const f = fixture([row], { orphan: true });
    assert.equal(await f.run(), null);
    assert.deepEqual(f.operations, []);
  }
});

test("related marketplace activity blocks conditional reclaim", async () => {
  const f = fixture([account()], { orphan: true, history: true });
  assert.equal(await f.run(), null);
  assert.equal(f.rows[0].clerkId, OLD);
});

test("changing a linked user's email to another account's address preserves both accounts", async () => {
  const existing = account({ id: "own", clerkId: NEW, email: "old@example.test" });
  const other = account();
  const f = fixture([existing, other]);
  assert.equal((await f.run())?.id, "own");
  assert.equal(existing.email, "old@example.test");
  assert.equal(other.clerkId, OLD);
  assert.deepEqual(f.operations, []);
});

test("ambiguous case-insensitive legacy emails are never automatically linked", async () => {
  const f = fixture([account(), account({ id: "second", clerkId: "user_second", email: EMAIL.toUpperCase() })], { orphan: true });
  assert.equal(await f.run(), null);
  assert.deepEqual(f.operations, []);
});

test("concurrent insert P2002 resolves by Clerk id instead of creating another user", async () => {
  const f = fixture([], { race: true });
  assert.equal((await f.run())?.clerkId, NEW);
  assert.equal(f.rows.length, 1);
});
