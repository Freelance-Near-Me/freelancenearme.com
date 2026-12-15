import { briefExamples } from "@/lib/brief-examples";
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
  openGraph: {type:"website",url:SITE_URL,title:SITE_NAME,siteName:SITE_NAME,images:["/brand/share.png"]},
  twitter: {card:"summary_large_image",title:SITE_NAME,images:["/brand/share.png"]},
  title: { absolute: "Freelance Near Me · Local freelancers for your next project" },
  description:
    "Plan local creative, technical and event work. Build a free project brief and share it with freelancers for quotes.",
};

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string; skill?: string }>;
}) {
  const [pilot, user, params] = await Promise.all([
    getPilotHomepageOffer(),
    getCurrentUser(),
    searchParams,
  ]);
  const example = typeof params.skill === "string" && Object.hasOwn(briefExamples, params.skill) ? briefExamples[params.skill] : undefined;
  return (
    <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({
      "@context":"https://schema.org","@type":"Organization",name:SITE_NAME,url:SITE_URL,logo:SITE_URL+"/brand/avatar.png",
      sameAs:brandSocialLinks().map(link=>link.href),
    }).replace(/</g,"\\u003c")}} />
    <BriefPlanner
      example={example}
      key={example ?? params.service ?? "home"}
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
