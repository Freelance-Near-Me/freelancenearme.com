import { SignUp } from "@clerk/nextjs";
import Link from "next/link";
import { AccountFrame, clerkAppearance } from "@/components/onboarding/account-frame";
import { isClerkConfigured } from "@/lib/env";
import { onboardingPath } from "@/lib/onboarding";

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
    "/sign-up?role=" + value + (intent === "post" ? "&intent=post" : "");
  return (
    <AccountFrame
      title={
        asClient ? "Get good work done." : chosen ? "Do work worth showing." : "What’s next for you?"
      }
      lead={
        asClient
          ? "Turn a rough idea into a project someone can quote for."
          : chosen
            ? "Choose the skills you want to be known for, then find projects that fit."
            : "Choose a workspace to get started."
      }
      image={asClient ? 4 : 11}
    >
      {isClerkConfigured() ? (
        <>
          <nav className="intent-options" aria-label="Choose a workspace">
            <Link href={joinHref("client")} aria-current={asClient ? "page" : undefined}>
              <strong>Hire someone</strong>
              <small>Start from an outcome or a brief.</small>
            </Link>
            <Link href={joinHref("talent")} aria-current={chosen === "talent" ? "page" : undefined}>
              <strong>Find work</strong>
              <small>Build a profile around your skills.</small>
            </Link>
          </nav>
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
