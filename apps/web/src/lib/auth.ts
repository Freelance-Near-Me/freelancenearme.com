import { cache } from "react";
import { auth, currentUser } from "@clerk/nextjs/server";
import { prisma, UserRole } from "@fnm/database";
import { redirect } from "next/navigation";
import { upsertUserFromClerk, type ClerkUserPayload } from "@/lib/clerk-sync";
import { needsOnboarding, onboardingPath } from "@/lib/onboarding";
import { isClerkConfigured, isDatabaseConfigured, isDevAuthBypass } from "@/lib/env";

/**
 * Next.js signals control flow (redirects, notFound, dynamic rendering) by
 * throwing errors carrying a `digest`. These must bubble up, not be caught by
 * our own try/catch, otherwise the framework can't detect dynamic usage and we
 * emit misleading "session lookup failed" logs.
 */
function isNextControlFlowError(error: unknown): boolean {
  const digest = (error as { digest?: unknown } | null)?.digest;
  return typeof digest === "string";
}

// Request-scoped only. Header, workspace and page share a single lookup.
export const getCurrentUser = cache(async function getCurrentUser() {
  if (!isDatabaseConfigured()) return null;

  if (isDevAuthBypass()) {
    const clerkId =
      process.env.DEV_AUTH_USER === "talent"
        ? "seed_talent_1"
        : process.env.DEV_AUTH_USER === "admin"
          ? "seed_admin_1"
          : "seed_client_1";
    try {
      return await prisma.user.findUnique({
        where: { clerkId },
        include: { clientProfile: true, talentProfile: true },
      });
    } catch (error) {
      console.error("[auth] dev bypass user lookup failed", error);
      return null;
    }
  }

  if (!isClerkConfigured()) return null;

  try {
    const { userId } = await auth();
    if (!userId) return null;

    const existing = await prisma.user.findUnique({
      where: { clerkId: userId },
      include: { clientProfile: true, talentProfile: true },
    });
    if (existing) return existing;

    return await syncUserFromClerk();
  } catch (error) {
    if (isNextControlFlowError(error)) throw error;
    console.error("[auth] Clerk session lookup failed", error);
    return null;
  }
});

export async function requireUser() {
  if (!isClerkConfigured()) {
    throw new Error(
      "Authentication is not configured. Set NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY on the server.",
    );
  }
  if (!isDatabaseConfigured()) {
    throw new Error(
      "Database URL is not configured (connect Neon to this Vercel project or set DATABASE_URL_UNPOOLED).",
    );
  }
  const user = await getCurrentUser();
  if (!user) {
    if ((await auth()).userId) redirect("/onboarding");
    redirect("/sign-in");
  }
  return user;
}

export async function requireRole(role: UserRole) {
  const user = await requireUser();
  if (needsOnboarding(user))
    redirect(
      onboardingPath(undefined, role === "CLIENT" ? "client" : role === "TALENT" ? "talent" : undefined),
    );
  if (user.role !== role) redirect("/dashboard");
  return user;
}

export async function syncUserFromClerk() {
  if (!isClerkConfigured() || !isDatabaseConfigured()) return null;

  const clerkUser = await currentUser();
  if (!clerkUser) return null;

  const payload: ClerkUserPayload = {
    id: clerkUser.id,
    first_name: clerkUser.firstName,
    last_name: clerkUser.lastName,
    username: clerkUser.username,
    image_url: clerkUser.imageUrl,
    primary_email_address_id: clerkUser.primaryEmailAddressId,
    email_addresses: clerkUser.emailAddresses.map((e) => ({
      id: e.id,
      email_address: e.emailAddress,
      verification: e.verification ? { status: e.verification.status } : null,
    })),
    public_metadata: clerkUser.publicMetadata as Record<string, unknown>,
    unsafe_metadata: clerkUser.unsafeMetadata as Record<string, unknown>,
  };

  return upsertUserFromClerk(payload, true);
}
