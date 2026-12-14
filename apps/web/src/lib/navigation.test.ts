import test from "node:test";
import assert from "node:assert/strict";
import { workspace, current } from "./navigation";
import { routes } from "./routes";
import { categoryTaxonomy } from "@fnm/database/taxonomy";

test("only freelancer navigation offers payout setup", () => {
  assert.equal(
    workspace("CLIENT").some((item) => item.href === routes.payouts),
    false,
  );
  assert.equal(
    workspace("TALENT").some((item) => item.href === routes.payouts),
    true,
  );
});
test("deep links preserve workspace context", () => {
  assert.ok(current("/contracts/example", routes.dashboard));
  assert.ok(current("/jobs/example/messages/freelancer", routes.inbox));
  assert.ok(!current("/jobs/post", routes.jobs));
  assert.ok(current("/settings/transactions", routes.transactions));
  assert.ok(!current("/settings/transactions", routes.payouts));
});
test("category and skill slugs are unique and URL safe", () => {
  const groups = categoryTaxonomy.map((c) => c.slug);
  const skills = categoryTaxonomy.flatMap((c) => c.skills.map((s) => s.slug));
  assert.equal(new Set(skills).size, skills.length);
  assert.equal(new Set(groups).size, groups.length);
  assert.ok([...groups, ...skills].every((s) => /^[a-z0-9-]+$/.test(s)));
});
