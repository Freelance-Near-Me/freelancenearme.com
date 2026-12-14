import { attachDraftAndContinue } from "@/actions/pilot";

export const dynamic = "force-dynamic";

export default async function ContinuePilotDraftPage() {
  await attachDraftAndContinue();
  return null;
}
