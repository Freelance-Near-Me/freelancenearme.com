import { currentUser } from "@clerk/nextjs/server";
import type { UserRole } from "@fnm/database";
import { isDevAuthBypass } from "@/lib/env";
import type { Actor } from "./access";

export async function isCurrentEmailVerified(): Promise<boolean> {
  if (isDevAuthBypass()) return true;
  try {
    const clerkUser = await currentUser();
    if (!clerkUser) return false;
    const primary = clerkUser.emailAddresses.find((item) => item.id === clerkUser.primaryEmailAddressId);
    return primary?.verification?.status === "verified";
  } catch {
    return false;
  }
}

export function toActor(
  user: { id: string; role: UserRole },
  emailVerified: boolean
): Actor {
  return { id: user.id, role: user.role, emailVerified };
}
