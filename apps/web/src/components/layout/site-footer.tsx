import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { brandSocialLinks } from "@/lib/brand-socials";
import { routes } from "@/lib/routes";
import { SITE_NAME, SITE_URL, SUPPORT_MAILTO } from "@/lib/site";

const groups = [
  { title: "Hire", links: [
    ["Find talent", routes.talents], ["Browse services", routes.categories], ["Post a project", routes.postJob],
  ] },
  { title: "Find work", links: [
    ["Browse projects", routes.jobs], ["Join as a freelancer", routes.signUp("talent")], ["Saved searches", routes.savedSearches],
  ] },
  { title: "Support", links: [
    ["How it works", "/how-it-works"], ["Trust and verification", "/trust"], ["Contact", "/contact"],
  ] },
];

function SocialIcon({ icon }: { icon: string }) {
  return <Image src={`/social/${icon}.svg`} width={19} height={19} alt="" unoptimized className="invert transition group-hover:invert-0 group-focus-visible:invert-0" />;
}

const iconLink = "group inline-flex size-11 items-center justify-center border border-white/25 text-white transition hover:border-[#efff00] hover:bg-[#efff00] hover:text-black focus-visible:border-[#efff00] focus-visible:bg-[#efff00] focus-visible:text-black";

export function SiteFooter() {
  const socials = brandSocialLinks();
  return <footer className="mt-auto bg-[#101010] text-white">
    <div className="container-elite">
      <div className="flex flex-col justify-between gap-6 border-b border-white/20 py-9 sm:flex-row sm:items-end sm:py-12">
        <div>
          <p className="mb-2 text-sm font-semibold text-[#efff00]">Start with an idea</p>
          <p className="text-4xl leading-[.97] font-bold tracking-tighter sm:text-5xl">What needs doing?</p>
        </div>
        <Link href="/#brief" className="inline-flex min-h-12 w-fit items-center gap-4 bg-[#efff00] px-5 font-bold text-[#101010] hover:bg-white">
          Build a brief <ArrowUpRight size={18} aria-hidden />
        </Link>
      </div>
      <div className="grid gap-10 py-10 lg:grid-cols-[1fr_1.5fr]">
        <div className="space-y-4">
          <Link href={routes.home} className="inline-flex items-center gap-2 text-xl font-bold tracking-tight">
            <Image src="/brand/logo-dark.png" alt={SITE_NAME} width={1516} height={294} className="h-auto w-[242px] max-w-full" unoptimized />
          </Link>
          <nav aria-label="Follow Freelance Near Me">
            <p className="mb-2 text-xs font-semibold tracking-widest text-white/70 uppercase">Follow us</p>
            <ul className="flex flex-wrap gap-2">
              {socials.map(({label,icon,href})=><li key={label}><a className={iconLink} aria-label={label} title={label} href={href} rel="me"><SocialIcon icon={icon} /></a></li>)}
            </ul>
          </nav>
          <details className="text-sm text-white/80">
            <summary className="w-fit cursor-pointer py-2 font-medium hover:text-white">Share this site</summary>
            <div className="mt-2 flex gap-2">
              {[
                ["Facebook","facebook","https://www.facebook.com/sharer/sharer.php?u="],
                ["LinkedIn","linkedin","https://www.linkedin.com/sharing/share-offsite/?url="],
                ["WhatsApp","whatsapp","https://wa.me/?text="],
              ].map(([label,icon,url])=><a key={label} aria-label={`Share on ${label}`} title={label} href={url+encodeURIComponent(SITE_URL)} className={iconLink} target="_blank" rel="noopener noreferrer"><SocialIcon icon={icon} /></a>)}
            </div>
          </details>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-6 sm:grid-cols-3">
          {groups.map(({title,links})=><div key={title}><p className="mb-3 text-sm font-bold">{title}</p>
            <ul>{links.map(([label,href])=><li key={href}><Link className="inline-block py-2 text-sm text-white/75 hover:text-white hover:underline" href={href}>{label}</Link></li>)}</ul>
          </div>)}
        </nav>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-5 border-t border-white/20 py-4 text-sm text-white/75">
        <p>© {new Date().getFullYear()} {SITE_NAME}</p>
        <div className="flex flex-wrap gap-x-5">
          <Link className="py-2 hover:underline" href="/about">About</Link>
          <a className="py-2 hover:underline" href={SUPPORT_MAILTO}>Email support</a>
          <Link className="py-2 hover:underline" href="/terms">Terms</Link>
          <Link className="py-2 hover:underline" href="/privacy">Privacy</Link>
        </div>
      </div>
    </div>
  </footer>;
}
