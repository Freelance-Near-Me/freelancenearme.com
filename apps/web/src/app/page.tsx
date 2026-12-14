import { SITE_NAME, SITE_URL } from "@/lib/site";
import { brandSocialLinks } from "@/lib/brand-socials";
import { getCurrentUser } from "@/lib/auth";
import { isClerkConfigured, isDatabaseConfigured } from "@/lib/env";
import { needsOnboarding } from "@/lib/onboarding";
import BriefPlanner from "./brief-planner";
import { getPilotHomepageOffer } from "@/lib/pilot/public-offer";
import "./planner.css";

export const metadata = {
  alternates: {canonical:SITE_URL},
  openGraph: {type:"website",url:SITE_URL,title:SITE_NAME,siteName:SITE_NAME},
  twitter: {card:"summary_large_image",title:SITE_NAME},
  title: { absolute: "Freelance Near Me · Local freelancers for your next project" },
  description:
    "Plan local creative, technical and event work. Build a free project brief and share it with freelancers for quotes.",
};

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string }>;
}) {
  const [pilot, user, params] = await Promise.all([
    getPilotHomepageOffer(),
    getCurrentUser(),
    searchParams,
  ]);
  return (
    <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({
      "@context":"https://schema.org","@type":"Organization",name:SITE_NAME,url:SITE_URL,
      sameAs:brandSocialLinks().map(link=>link.href),
    }).replace(/</g,"\\u003c")}} />
    <BriefPlanner
      key={params.service ?? "home"}
      pilot={pilot}
      service={params.service}
      posting={
        isClerkConfigured() &&
        isDatabaseConfigured() &&
        (!user || user.role === "CLIENT" || needsOnboarding(user))
      }
    />
    </>
  );
}
