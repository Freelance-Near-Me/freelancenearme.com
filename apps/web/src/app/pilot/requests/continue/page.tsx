import { attachDraftAndContinue } from "@/actions/pilot";

export default async function ContinuePilotDraftPage() {
  await attachDraftAndContinue();
  return null;
}
