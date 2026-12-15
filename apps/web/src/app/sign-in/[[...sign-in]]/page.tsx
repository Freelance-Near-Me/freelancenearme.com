import { SignIn } from "@clerk/nextjs";
import Link from "next/link";
import { AccountFrame, clerkAppearance } from "@/components/onboarding/account-frame";
import { isClerkConfigured } from "@/lib/env";
import { onboardingPath } from "@/lib/onboarding";

export const metadata = { title: "Sign in", robots: { index: false } };

export default async function SignInPage({
  searchParams, params,
}: {
  params: Promise<{ "sign-in"?: string[] }>;
  searchParams: Promise<{ redirect_url?: string }>;
}) {
  const { redirect_url: destination } = await searchParams;
  const continuing = Boolean((await params)["sign-in"]?.length);
  const posting = destination === "/jobs/post" || destination === onboardingPath("post", "client");
  return (
    <AccountFrame
      authStep={continuing ? "follow-up" : "entry"}
      title={posting ? "Pick up your project." : "Sign in"}
      lead={
        posting
          ? "Sign in to review your project. A brief you started in this tab will be ready to import."
          : "Pick up your projects, quotes and messages."
      }
      image={0}
    >
      {isClerkConfigured() ? (
        <SignIn
          appearance={clerkAppearance}
          signUpUrl={posting ? "/sign-up?role=client&intent=post" : "/sign-up"}
          fallbackRedirectUrl={posting ? "/jobs/post" : "/dashboard"}
          signUpFallbackRedirectUrl={onboardingPath(
            posting ? "post" : undefined,
            posting ? "client" : undefined,
          )}
        />
      ) : (
        <p>
          Sign-in is unavailable here.{" "}
          <Link href="/#brief" className="underline">
            Build a brief
          </Link>{" "}
          in the meantime.
        </p>
      )}
    </AccountFrame>
  );
}
