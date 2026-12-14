import { getCurrentUser } from "@/lib/auth";
import { isClerkConfigured, isDatabaseConfigured } from "@/lib/env";
import { needsOnboarding } from "@/lib/onboarding";
import BriefPlanner from "./brief-planner";
import { getPilotHomepageOffer } from "@/lib/pilot/public-offer";
import "./planner.css";

export const metadata = {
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
  );
}
