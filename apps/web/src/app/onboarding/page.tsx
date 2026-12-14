import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { needsOnboarding, onboardingPath } from "@/lib/onboarding";
import { routes } from "@/lib/routes";
import { AccountFrame } from "@/components/onboarding/account-frame";
import { SetupForm } from "@/components/onboarding/setup-form";
import { listSkills } from "@/actions/skills";
import { isClerkConfigured, isDatabaseConfigured } from "@/lib/env";
import { SetupNotice } from "@/components/setup-notice";

export const dynamic = "force-dynamic";

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; intent?: string }>;
}) {
  const { role, intent } = await searchParams;
  if (!isClerkConfigured() || !isDatabaseConfigured())
    return (
      <SetupNotice title="Account setup is unavailable">
        <p>You can still create and download a brief.</p>
      </SetupNotice>
    );
  const user = await getCurrentUser();
  if (!user)
    redirect(routes.signIn + "?redirect_url=" + encodeURIComponent(onboardingPath(intent, role)));
  if (!needsOnboarding(user))
    redirect(intent === "post" && user.role === "CLIENT" ? routes.postJob : routes.dashboard);
  const skills = await listSkills();
  const initialRole = role === "talent" ? "talent" : "client";
  return (
    <AccountFrame
      title={intent === "post" ? "Your project is next." : "Make it yours."}
      lead={
        intent === "post"
          ? "Set up your client workspace, then pick up your brief in the posting form."
          : "Start with the workspace you need today. Add the rest of your profile as you go."
      }
      image={initialRole === "client" ? 4 : 11}
    >
      <SetupForm
        initialRole={initialRole}
        startAtDetails={intent === "post" || role === "client" || role === "talent"}
        intent={intent === "post" ? "post" : ""}
        name={{
          first: user.firstName === "User" ? "" : user.firstName,
          last: user.lastName,
          username: user.username,
        }}
        skills={skills.map(({ id, name }) => ({ id, name }))}
      />
    </AccountFrame>
  );
}
