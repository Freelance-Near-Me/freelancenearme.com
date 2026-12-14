import { SITE_NAME, SITE_URL, socialProfiles } from "@/lib/site";
import { getCurrentUser } from "@/lib/auth";
import { isClerkConfigured, isDatabaseConfigured } from "@/lib/env";
import BriefPlanner from "./brief-planner";
import { getPilotHomepageOffer } from "@/lib/pilot/public-offer";
import "./planner.css";

const description = "Plan local creative, technical and event work. Build a free project brief and share it with freelancers for quotes.";

export const metadata = {
  alternates: { canonical: SITE_URL },
  openGraph: { type: "website", url: SITE_URL, title: SITE_NAME, siteName: SITE_NAME, description },
  twitter: { card: "summary_large_image", title: SITE_NAME, description },
  title: { absolute: "Freelance Near Me · Local freelancers for your next project" },
  description,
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org", "@type": "Organization", name: SITE_NAME,
        url: SITE_URL, sameAs: socialProfiles.map(({ href }) => href),
      }) }} />
      <BriefPlanner
        key={params.service ?? "home"}
        pilot={pilot}
        service={params.service}
        posting={isClerkConfigured() && isDatabaseConfigured() && (!user || user.role === "CLIENT")}
      />
    </>
  );
}
