import Image from "next/image";
import Link from "next/link";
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
    <div className="account-entry">
      <header>
        <Image src={role === "client" ? "/planner/1.webp" : "/planner/2.webp"} fill sizes="(max-width: 760px) 100vw, 48vw" priority alt="" unoptimized />
        <div>
          <span>{role === "client" ? "For clients" : role === "talent" ? "For freelancers" : "Join Freelance Near Me"}</span>
          <h1>{role === "client" ? "Who do you need?" : role === "talent" ? "Show what you do." : "What brings you here?"}</h1>
          <nav aria-label="Choose your account type">
            <Link href="/sign-up?role=client" aria-current={role === "client" ? "page" : undefined}>Hire talent</Link>
            <Link href="/sign-up?role=talent" aria-current={role === "talent" ? "page" : undefined}>Find work</Link>
          </nav>
        </div>
      </header>
      <div className="account-form">
        <SignUp forceRedirectUrl={onboardingUrl} signInForceRedirectUrl="/dashboard" />
      </div>
    </div>
  );
}
