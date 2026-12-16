/** Account identity rules shared by session sync and verified Clerk webhooks.
 * Email alone must never grant access to another Clerk identity.
 */
export type SyncIdentity = {
  id: string;
  clerkId: string;
  email: string;
  role: string;
  clientProfile: unknown;
  talentProfile: unknown;
  stripeCustomerId: string | null;
};

export type VerifiedEmailPayload = {
  primary_email_address_id?: string | null;
  email_addresses?: {
    id: string;
    email_address: string;
    verification?: { status?: string | null } | null;
  }[];
};

export function verifiedPrimaryEmail(payload: VerifiedEmailPayload): string | null {
  const primary = payload.email_addresses?.find((e) => e.id === payload.primary_email_address_id);
  return primary?.verification?.status === "verified"
    ? primary.email_address.trim().toLowerCase() || null
    : null;
}

export function isUniqueConflict(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

type Store<T extends SyncIdentity> = {
  byClerkId: () => Promise<T | null>;
  byEmail: (email: string) => Promise<T[]>;
  create: (email: string) => Promise<T>;
  update: (id: string, email: string) => Promise<T>;
  reclaimPending: (prior: T) => Promise<T | null>;
  isPriorIdentityMissing: (id: string) => Promise<boolean>;
};

/** Retry once on a concurrent insert/relink. No delete, merge or duplicate email. */
export async function reconcileIdentity<T extends SyncIdentity>(
  clerkId: string,
  email: string | null,
  recoveryEnabled: boolean,
  store: Store<T>,
): Promise<T | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const existing = await store.byClerkId();
    if (!email) return existing;
    const matches = await store.byEmail(email);
    if (matches.length > 1) return existing;
    const match = matches[0];
    try {
      if (existing) {
        // A signed-in user is already linked. An email change must not steal
        // another user's unique email or block access to their own account.
        if (match && match.id !== existing.id) return existing;
        return await store.update(existing.id, email);
      }
      if (!match) return await store.create(email);
      if (match.clerkId === clerkId) return match;
      // Only an abandoned, non-privileged, not-yet-onboarded account may be
      // reclaimed, in the live Clerk environment, with verified primary email.
      // Existing profiles, payment accounts, and linked activity require review.
      if (!recoveryEnabled || !match.clerkId.startsWith("user_") ||
          match.role === "ADMIN" || match.clientProfile || match.talentProfile ||
          match.stripeCustomerId || !(await store.isPriorIdentityMissing(match.clerkId))) {
        return null;
      }
      const reclaimed = await store.reclaimPending(match);
      if (reclaimed) return reclaimed;
    } catch (error) {
      if (!isUniqueConflict(error) &&
          !(typeof error === "object" && error !== null && "code" in error && error.code === "P2034")) throw error;
    }
  }
  // Another request may have completed the same operation.
  return store.byClerkId();
}
