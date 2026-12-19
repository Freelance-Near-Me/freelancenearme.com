import { SignUp } from "@clerk/nextjs";
import Link from "next/link";
import { AccountFrame, clerkAppearance } from "@/components/onboarding/account-frame";
import { isClerkConfigured } from "@/lib/env";
import { onboardingPath } from "@/lib/onboarding";

export const metadata = {
  title: "Join Freelance Near Me as a client or freelancer",
  description:
    "Create a free Freelance Near Me account to hire local freelancers by city or postcode, or to find work and get paid through held milestone payments.",
  alternates: { canonical: "/sign-up" },
  robots: { index: false },
};

export default async function SignUpPage({
  searchParams,
  params,
}: {
  params: Promise<{ "sign-up"?: string[] }>;
  searchParams: Promise<{ role?: string; intent?: string }>;
}) {
  const [{ role, intent }, segments] = await Promise.all([searchParams, params]);
  const continuing = Boolean(segments["sign-up"]?.length);
  const chosen = role === "client" || role === "talent" ? role : undefined;
  const onboarding = onboardingPath(intent, chosen);
  const asClient = chosen === "client";
  const joinHref = (value: string) =>
    "/sign-up?role=" + value + (value === "client" && intent === "post" ? "&intent=post" : "");
  return (
    <AccountFrame
      authStep={continuing ? "follow-up" : "entry"}
      title={
        chosen ? "Create your account" : "How will you use Freelance Near Me?"
      }
      lead={
        asClient
          ? "Turn a rough idea into a project someone can quote for."
          : chosen
            ? "Choose the skills you want to be known for, then find projects that fit."
            : "Choose how you want to start. You’ll create your account next."
      }
      image={asClient ? 4 : 11}
    >
      {isClerkConfigured() ? (
        <>
          {!continuing && <nav className="intent-options" aria-label="Choose a workspace">
            <Link href={joinHref("client")} aria-current={asClient ? "page" : undefined}>
              <strong>Hire someone</strong>
              <small>Post a project and compare quotes.</small>
            </Link>
            <Link href={joinHref("talent")} aria-current={chosen === "talent" ? "page" : undefined}>
              <strong>Find work</strong>
              <small>Show your skills and pitch for projects.</small>
            </Link>
          </nav>}
          {(chosen || continuing) && (
            <SignUp
              appearance={clerkAppearance}
              forceRedirectUrl={onboarding}
              signInUrl={intent === "post" ? "/sign-in?redirect_url=%2Fjobs%2Fpost" : "/sign-in"}
              signInFallbackRedirectUrl={intent === "post" ? "/jobs/post" : "/dashboard"}
            />
          )}
          {!chosen && !continuing && (
            <Link href="/sign-in" className="text-sm font-bold underline">
              Already have an account? Sign in
            </Link>
          )}
        </>
      ) : (
        <p>
          Account creation is unavailable here.{" "}
          <Link href="/#brief" className="underline">
            Build a brief
          </Link>{" "}
          to get started.
        </p>
      )}
    </AccountFrame>
  );
}
