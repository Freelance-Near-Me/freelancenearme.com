import Image from "next/image";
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
        <Link href={routes.home} className="min-w-0 shrink">
          <Image src="/brand/logo-light.png" alt="Freelance Near Me" width={1516} height={294}
            className="h-auto w-[min(52vw,196px)] sm:w-[218px]" priority unoptimized />
        </Link>

        <ExploreNav />
        <div className="account-tools">
          {hasClerk ? (
            <>
              <Show when="signed-out">
                <Link href={routes.signIn}>Sign in</Link>
                <ButtonLink href={routes.signUp()}>Join free</ButtonLink>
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
