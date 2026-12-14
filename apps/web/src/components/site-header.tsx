import Link from "next/link";
import { Show, UserButton } from "@clerk/nextjs";
import { AccountLinks, ExploreNav, MobileMenu } from "./layout/app-nav";
import { prisma } from "@fnm/database";
import { getCurrentUser } from "@/lib/auth";
import { isClerkConfigured, isDatabaseConfigured } from "@/lib/env";
import { getUnreadMessageCount } from "@/actions/inbox";
import { routes } from "@/lib/routes";
import { ButtonLink } from "@/components/ui/button";

async function unreadCount(userId: string) {
  try {
    return await prisma.notification.count({ where: { userId, read: false } });
  } catch {
    return 0;
  }
}

export async function SiteHeader() {
  const hasClerk = isClerkConfigured();
  const user = isDatabaseConfigured() ? await getCurrentUser() : null;
  const [unread, unreadMessages] = user
    ? await Promise.all([unreadCount(user.id), getUnreadMessageCount(user.id)])
    : [0, 0];

  return (
    <header className="mast">
      <div>
        <Link
          href={routes.home}
          className="flex items-center gap-2 text-xl font-extrabold tracking-tighter text-black"
        >
          <svg aria-hidden="true" width="25" height="30" viewBox="0 0 32 38">
            <path d="M16 38Q0 23 0 15A16 15 0 1 1 32 15Q32 23 16 38" />
            <circle cx="16" cy="15" r="8" fill="#efff00" />
            <circle cx="16" cy="15" r="3" />
          </svg>
          Freelance Near Me
        </Link>

        <ExploreNav />
        <div className="account-tools">
          {hasClerk ? (
            <>
              <Show when="signed-out">
                <Link href={routes.signIn}>Sign in</Link>
                <ButtonLink href={routes.signUp("talent")}>Join as a freelancer</ButtonLink>
              </Show>
              <Show when="signed-in">
                <AccountLinks messages={unreadMessages} alerts={unread} />
                <UserButton />
              </Show>
            </>
          ) : user ? (
            <AccountLinks messages={unreadMessages} alerts={unread} />
          ) : (
            <ButtonLink href="/#brief" variant="ochre">
              Build a brief →
            </ButtonLink>
          )}
          <MobileMenu auth={hasClerk} signedIn={!!user} role={user?.role} />
        </div>
      </div>
    </header>
  );
}
