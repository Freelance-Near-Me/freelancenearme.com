import { prisma, UserRole } from "@fnm/database";
import { clerkClient } from "@clerk/nextjs/server";
import { getClerkSecretKey, getClerkPublishableKey } from "./env-clerk";
import { reconcileIdentity, verifiedPrimaryEmail, type VerifiedEmailPayload } from "./identity-sync";

/** Clerk webhook / API user payload (snake_case) */
export type ClerkUserPayload = VerifiedEmailPayload & {
  id: string;
  first_name?: string | null;
  last_name?: string | null;
  username?: string | null;
  image_url?: string | null;

  public_metadata?: Record<string, unknown>;
  unsafe_metadata?: Record<string, unknown>;
};

function resolveRole(clerkUser: ClerkUserPayload): UserRole {
  const publicRole = clerkUser.public_metadata?.role as string | undefined;
  if (publicRole === "CLIENT") return UserRole.CLIENT;
  if (publicRole === "TALENT") return UserRole.TALENT;

  const signupRole = clerkUser.unsafe_metadata?.signupRole as string | undefined;
  if (signupRole === "client") return UserRole.CLIENT;
  if (signupRole === "talent") return UserRole.TALENT;

  return UserRole.TALENT;
}

function defaultUsername(clerkUser: ClerkUserPayload, email: string): string {
  const base =
    clerkUser.username ??
    email
      .split("@")[0]
      .replace(/[^a-z0-9._-]/gi, "")
      .toLowerCase() ??
    `user_${clerkUser.id.slice(-8)}`;
  return `${base.slice(0, 21) || "user"}_${clerkUser.id.slice(-8).toLowerCase()}`;
}

const include = { clientProfile: true, talentProfile: true } as const;

async function priorIdentityMissing(id: string) {
  try {
    const client = await clerkClient();
    await client.users.getUser(id);
    return false;
  } catch (error) {
    // Fail closed on auth errors, network failures, rate limits, or unknown errors.
    return typeof error === "object" && error !== null && "status" in error && error.status === 404;
  }
}

export async function upsertUserFromClerk(clerkUser: ClerkUserPayload, sessionRecovery = false) {
  // Preview uses development Clerk IDs. Never reserve live emails with them.
  // Enable preview sync only after provisioning a separate preview database.
  if (process.env.VERCEL_ENV === "preview" &&
      process.env.FNM_ISOLATED_PREVIEW_DATABASE !== "true") {
    console.warn("[clerk-sync] Skipped preview sync without isolated database");
    return null;
  }
  if (process.env.VERCEL_ENV === "production" &&
      (!getClerkSecretKey()?.startsWith("sk_live_") ||
       !getClerkPublishableKey()?.startsWith("pk_live_"))) {
    console.error("[clerk-sync] Production requires live Clerk keys");
    return null;
  }
  const email = verifiedPrimaryEmail(clerkUser);
  const recoveryEnabled = sessionRecovery &&
    process.env.VERCEL_ENV === "production" &&
    Boolean(getClerkSecretKey()?.startsWith("sk_live_"));

  const linked = await reconcileIdentity(clerkUser.id, email, recoveryEnabled, {
    byClerkId: () => prisma.user.findUnique({ where: { clerkId: clerkUser.id }, include }),
    byEmail: (value) => prisma.user.findMany({
      where: { email: { equals: value, mode: "insensitive" } },
      take: 2,
      include,
    }),
    create: (value) => prisma.user.create({
      data: {
        clerkId: clerkUser.id,
        email: value,
        username: defaultUsername(clerkUser, value),
        firstName: clerkUser.first_name ?? "User",
        lastName: clerkUser.last_name ?? "",
        role: resolveRole(clerkUser),
        avatarUrl: clerkUser.image_url ?? undefined,
      },
      include,
    }),
    update: (id, value) => prisma.user.update({
      where: { id, clerkId: clerkUser.id },
      data: { email: value, avatarUrl: clerkUser.image_url ?? undefined },
      include,
    }),
    isPriorIdentityMissing: priorIdentityMissing,
    reclaimPending: async (prior) => prisma.$transaction(async (tx) => {
      // MessageThread participant IDs are scalar fields, not User relations.
      if (await tx.messageThread.findFirst({
        where: { OR: [{ clientId: prior.id }, { talentId: prior.id }] },
        select: { id: true },
      })) return null;
      // The conditional write prevents races and protects accounts with any
      // marketplace history. Keep User.id, role, username and all fields.
      const claimed = await tx.user.updateMany({
        where: {
          id: prior.id,
          clerkId: prior.clerkId,
          email: prior.email,
          role: { not: UserRole.ADMIN },
          clientProfile: null,
          talentProfile: null,
          stripeCustomerId: null,
          jobsPosted: { none: {} },
          proposals: { none: {} },
          contractsAsClient: { none: {} },
          contractsAsTalent: { none: {} },
          messagesSent: { none: {} },
          deliverables: { none: {} },
          activities: { none: {} },
          notifications: { none: {} },
          reviewsGiven: { none: {} },
          reviewsReceived: { none: {} },
          threadReads: { none: {} },
          savedSearches: { none: {} },
          paymentsAsPayer: { none: {} },
          paymentsAsPayee: { none: {} },
          pilotRequests: { none: {} },
          pilotOwnedRequests: { none: {} },
          pilotEvents: { none: {} },
          pilotQuotesRecorded: { none: {} },
          pilotRepliesRecorded: { none: {} },
          pilotShortlists: { none: {} },
          roomPosts: { none: {} },
        },
        data: { clerkId: clerkUser.id },
      });
      if (!claimed.count) return null;
      return tx.user.findUnique({ where: { clerkId: clerkUser.id }, include });
    }, { isolationLevel: "Serializable" }),
  });
  if (!linked && email) {
    console.warn("[clerk-sync] Verified identity needs review", { source: sessionRecovery ? "session" : "webhook" });
  }
  return linked;
}

export async function deleteUserByClerkId(clerkId: string) {
  await prisma.user.deleteMany({ where: { clerkId } });
}
