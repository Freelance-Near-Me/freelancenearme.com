import { SignUp } from "@clerk/nextjs";
import { SetupNotice } from "@/components/setup-notice";
import { isClerkConfigured } from "@/lib/env";

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const { role } = await searchParams;
  const onboardingUrl =
    role === "client" || role === "talent" ? `/onboarding?role=${role}` : "/onboarding";
  if (!isClerkConfigured()) {
    return (
      <SetupNotice title="Accounts are unavailable here">
        <p>You can still plan a task, save a brief on this device or explore services.</p>
      </SetupNotice>
    );
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-12">
      <SignUp forceRedirectUrl={onboardingUrl} signInForceRedirectUrl="/dashboard" />
    </div>
  );
}
