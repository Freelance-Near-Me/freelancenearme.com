import { paymentsReady } from "@/lib/stripe";
import Link from "next/link";
import { platformFeePercent } from "@/lib/fees";
import { routes } from "@/lib/routes";
import { socialProfiles, SITE_URL, SUPPORT_EMAIL, SUPPORT_MAILTO } from "@/lib/site";

const footerLinks = {
  hire: [
    { label: "Find talent", href: routes.talents },
    { label: "Post a project", href: routes.postJob },
    { label: "Plan a task", href: "/#brief" },
    { label: "Services", href: routes.categories },
  ],
  work: [
    { label: "Browse jobs", href: routes.jobs },
    { label: "Join as a freelancer", href: routes.signUp("talent") },
    { label: "Saved searches", href: routes.savedSearches },
  ],
  trust: [
    { label: "Trust & verification", href: "/trust" },
    { label: "How it works", href: "/how-it-works" },
  ],
  company: [
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
  ],
  legal: [
    { label: "Terms", href: "/terms" },
    { label: "Privacy", href: "/privacy" },
  ],
};

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="surface-paper mt-auto border-t border-bone-200">
      <div className="container-elite py-10">
        <div className="mb-12 grid grid-cols-2 gap-10 md:grid-cols-6">
          <div className="col-span-2">
            <Link
              href={routes.home}
              className="font-serif text-xl font-medium tracking-tight text-ink-900"
            >
              Freelance Near Me
            </Link>
            <p className="mt-5 max-w-xs text-[14px] leading-relaxed text-ink-500">
              {paymentsReady()
                ? `The platform fee is ${platformFeePercent()}% when a milestone is released.`
                : "Plan tasks and share briefs. Online payments are currently unavailable."}
            </p>
            <nav aria-label="Follow Freelance Near Me" className="mt-5 flex flex-wrap gap-2">
              {socialProfiles.map(({ name, href }) => (
                <a key={name} href={href} target="_blank" rel="me noopener noreferrer"
                  className="rounded-full border border-ink-200 px-4 py-3 text-sm font-semibold transition hover:bg-ink-900 hover:text-white">
                  {name} <span aria-hidden="true">↗</span>
                </a>
              ))}
            </nav>
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer py-2 font-medium">Share Freelance Near Me</summary>
              <div className="flex flex-wrap gap-x-4">
                {[
                  ["Facebook", "https://www.facebook.com/sharer/sharer.php?u="],
                  ["LinkedIn", "https://www.linkedin.com/sharing/share-offsite/?url="],
                  ["WhatsApp", "https://wa.me/?text="],
                ].map(([label, endpoint]) => (
                  <a key={label} href={endpoint + encodeURIComponent(SITE_URL)}
                    target="_blank" rel="noopener noreferrer" className="py-3 underline underline-offset-4">
                    {label}
                  </a>
                ))}
              </div>
            </details>
          </div>

          {[
            { title: "Hire", items: footerLinks.hire },
            { title: "Work", items: footerLinks.work },
            { title: "Trust", items: footerLinks.trust },
            { title: "Company", items: footerLinks.company },
          ].map((col) => (
            <div key={col.title}>
              <p className="eyebrow mb-4">{col.title}</p>
              <ul className="space-y-2.5">
                {col.items.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="text-sm text-ink-700 transition hover:text-ink-900"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex flex-col items-start justify-between gap-4 border-t border-bone-200 pt-8 sm:flex-row sm:items-center">
          <p className="text-xs text-ink-500">
            © {year} Freelance Near Me.{" "}
            <a href={SUPPORT_MAILTO} className="hover:text-ink-900">
              {SUPPORT_EMAIL}
            </a>
          </p>
          <div className="flex gap-6">
            {footerLinks.legal.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-xs text-ink-500 transition hover:text-ink-900"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
