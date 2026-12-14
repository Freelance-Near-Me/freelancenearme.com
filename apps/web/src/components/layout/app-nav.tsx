"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { current, explore, workspace } from "@/lib/navigation";
import { routes } from "@/lib/routes";
import { ArrowUpRight, Bell, Mail, Menu } from "lucide-react";

type Props = { role?: string; messages?: number; alerts?: number };

function Items({ items }: { items: typeof explore }) {
  const path = usePathname();
  return items.map(({ href, label }) => (
    <Link key={href} href={href} aria-current={current(path, href) ? "page" : undefined}>
      {label}
    </Link>
  ));
}

export function AppNav({ role }: Props) {
  return (
    <nav className="work-nav" aria-label="Workspace">
      <p className="eyebrow">Workspace</p>
      <Items items={workspace(role)} />
      <Link className="btn-ochre" href={role === "CLIENT" ? routes.postJob : routes.jobs}>
        {role === "CLIENT" ? "Post a project" : "Browse work"} <ArrowUpRight size={16} />
      </Link>
    </nav>
  );
}

export function ExploreNav() {
  return (
    <nav className="explore-nav" aria-label="Explore">
      <Items items={explore} />
    </nav>
  );
}

export function AccountLinks({ messages = 0, alerts = 0 }: Props) {
  return (
    <>
      <Link href={routes.inbox} aria-label={`Inbox, ${messages} unread`}>
        <Mail size={20} />
        {messages > 0 && <sup>{messages}</sup>}
      </Link>
      <Link href={routes.notifications} aria-label={`Notifications, ${alerts} unread`}>
        <Bell size={20} />
        {alerts > 0 && <sup>{alerts}</sup>}
      </Link>
      <Link href={routes.dashboard}>Workspace</Link>
    </>
  );
}

export function MobileMenu({ role, signedIn, auth }: Props & { signedIn: boolean; auth: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <div className="mobile-menu">
      <button aria-label="Open navigation" onClick={() => dialog.current?.showModal()}>
        <Menu />
      </button>
      <dialog
        aria-label="Navigation"
        ref={dialog}
        onClick={(e) => {
          if (e.target === e.currentTarget || (e.target as Element).closest("a"))
            dialog.current?.close();
        }}
      >
        <div>
          <div className="flex items-center justify-between">
            <span className="eyebrow">Explore</span>
            <button onClick={() => dialog.current?.close()}>Close ×</button>
          </div>
          <nav aria-label="Mobile navigation">
            <Items items={explore} />
            <Link href="/">Start a task</Link>
            <Link href="/how-it-works">How it works</Link>
            <Link href="/trust">Trust &amp; payments</Link>
            {signedIn ? (
              <>
                <p className="eyebrow mt-6">Workspace</p>
                <Items items={workspace(role)} />
                {role === "CLIENT" && <Link href={routes.postJob}>Post a project ↗</Link>}
              </>
            ) : (
              auth && (
                <>
                  <Link href={routes.signIn}>Sign in</Link>
                  <Link href={routes.signUp()}>Join free</Link>
                </>
              )
            )}
          </nav>
        </div>
      </dialog>
    </div>
  );
}
