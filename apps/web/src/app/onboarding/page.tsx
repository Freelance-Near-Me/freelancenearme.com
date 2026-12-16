import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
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
  if (!user) {
    if (!(await auth()).userId)
      redirect(routes.signIn + "?redirect_url=" + encodeURIComponent(onboardingPath(intent, role)));
    return (
      <SetupNotice title="We couldn’t connect your account">
        <p>Your sign-in succeeded, but your marketplace account could not be linked safely. Your existing data has not been changed.</p>
        <p>Make sure your primary email is verified. If you already had a profile, contact support to reconnect it rather than creating another account.</p>
        <p><Link className="underline font-semibold" href="/contact">Contact support</Link></p>
        <p><Link className="underline" href={onboardingPath(intent, role)}>Try again</Link></p>
      </SetupNotice>
    );
  }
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
