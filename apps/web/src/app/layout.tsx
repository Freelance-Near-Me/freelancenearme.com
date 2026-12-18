import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { SiteHeader } from "@/components/site-header";
import { SiteAnalytics } from "@/components/site-analytics";
import { SiteFooter } from "@/components/layout/site-footer";
import { getClerkPublishableKey, isClerkConfigured } from "@/lib/env-clerk";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  openGraph: { siteName: "Freelance Near Me", images: ["/brand/share.png"] },
  twitter: { card: "summary_large_image", images: ["/brand/share.png"] },
  title: {
    default: "Freelance Near Me",
    template: "%s · Freelance Near Me",
  },
  description:
    "Hire freelancers by city or postcode, anywhere. Email and payout checks before hire. Milestone payments stay held until you approve the work.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const publishableKey = getClerkPublishableKey();
  const hasClerk = isClerkConfigured();

  const inner = (
    <>
      <a className="skip" href="#content">
        Skip to content
      </a>
      <SiteHeader />
      <main id="content" tabIndex={-1} className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </>
  );

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col font-sans">
        {hasClerk && publishableKey ? (
          <ClerkProvider
            publishableKey={publishableKey}
            signInUrl="/sign-in"
            signUpUrl="/sign-up"
            appearance={{
              variables: { colorPrimary: "#121212", borderRadius: "6px", fontFamily: "Arial, Helvetica, sans-serif" },
              elements: {
                cardBox: { boxShadow: "0 8px 36px #1010100d", border: "1px solid #deded8" },
                headerTitle: { letterSpacing: "-0.04em", fontWeight: 700 },
                formButtonPrimary: { background: "#121212", color: "white", minHeight: "44px" },
              },
            }}
          >
            {inner}
          </ClerkProvider>
        ) : (
          inner
        )}
        <SiteAnalytics siteName="Freelance Near Me" measurementId="G-ME14TSVKLP" />
        <SpeedInsights />
        {process.env.VERCEL_ENV === "production" && <Analytics />}
      </body>
    </html>
  );
}
