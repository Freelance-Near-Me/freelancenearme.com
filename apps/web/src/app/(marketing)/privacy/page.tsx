import type { Metadata } from "next";
import { MarketingHero } from "@/components/layout/marketing-hero";
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from "@/lib/site";

export const metadata: Metadata = {
  alternates: { canonical: '/privacy' },
  title: "Privacy Policy",
  description: "How Freelance Near Me collects, uses, and protects account and payment data.",
};

export default function PrivacyPage() {
  return (
    <>
      <MarketingHero
        eyebrow="Legal"
        title="Privacy Policy"
        lead="Last updated: September 2026. How we collect, use, and protect your data."
      />
      <div className="container-elite py-16">
        <div className="prose-ink mx-auto max-w-3xl">
          <h2>1. Who to contact</h2>
          <p>
            Freelance Near Me at freelancenearme.com is the service these practices describe.
            Privacy requests go to <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>.
          </p>

          <h2>2. Information we collect</h2>
          <p>
            We collect account information (name, email, profile details), usage data,
            and payment-related metadata processed through Stripe. Authentication is handled
            by Clerk.
          </p>

          <h2>3. How we use information</h2>
          <ul>
            <li>Operate the marketplace (jobs, proposals, contracts, messaging)</li>
            <li>Process payments and prevent fraud</li>
            <li>Send transactional emails (proposals, offers, payments)</li>
            <li>Improve the product and comply with legal obligations</li>
          </ul>

          <h2>4. Sharing</h2>
          <p>
            We share data with service providers who help us run the platform: Clerk (auth),
            Stripe (payments), Resend (email), Vercel (hosting), Neon (database), and, if you accept analytics cookies, Google Analytics.
            We do not sell your personal information.
          </p>

          <h2>5. Retention</h2>
          <p>
            We retain account and transaction records as long as needed to provide the service
            and meet legal requirements. You may request account deletion by contacting support.
          </p>

          <h2>6. Your rights</h2>
          <p>
            Depending on your location, you may have rights to access, correct, or delete your
            data. Contact us to exercise these rights.
          </p>

          <h2>7. Cookies and analytics</h2>
          <p>
            We use essential cookies for sign-in and security. With your permission, we also use
            Google Analytics cookies to see which pages are used. Nothing from Google loads unless
            you accept the cookie banner, and you can decline.
          </p>

          <h2>8. Security</h2>
          <p>
            We use industry-standard practices including encrypted connections, secure payment
            processing, and access controls. No system is perfectly secure; report concerns
            promptly.
          </p>
        </div>
      </div>
    </>
  );
}
