import { routes } from "./routes";

export const explore = [
  { label: "Start a task", href: routes.home },
  { label: "Find talent", href: routes.talents },
  { label: "Find work", href: routes.jobs },
  { label: "Services", href: routes.categories },
  { label: "How it works", href: "/how-it-works" },
];

export function workspace(role?: string) {
  return [
    { label: "Overview", href: routes.dashboard },
    { label: "Inbox", href: routes.inbox },
    { label: "Notifications", href: routes.notifications },
    { label: "Saved searches", href: routes.savedSearches },
    { label: "Transactions", href: routes.transactions },
    ...(role === "TALENT" ? [{ label: "Payouts", href: routes.payouts }] : []),
    { label: "My profile", href: routes.profile },
  ];
}

export function current(path: string, href: string) {
  if (path === routes.postJob) return href === routes.postJob;
  if (path.startsWith("/contracts/")) return href === routes.dashboard;
  if (path.startsWith("/freelancers/") || path.startsWith("/hire/")) return href === routes.talents;
  if (path.includes("/messages/")) return href === routes.inbox;
  return path === href || path.startsWith(href + "/");
}
