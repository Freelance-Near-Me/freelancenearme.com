import BriefPlanner from "./brief-planner";
import { getPilotHomepageOffer } from "@/lib/pilot/public-offer";
import "./planner.css";

export const metadata = {
  title: { absolute: "Freelance Near Me · Local freelancers for your next project" },
  description: "Plan local creative, technical and event work. Build a free project brief and share it with freelancers for quotes.",
};

export default async function HomePage() {
  return <BriefPlanner pilot={await getPilotHomepageOffer()} />;
}
