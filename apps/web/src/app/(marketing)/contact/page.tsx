import Image from "next/image";
import type { Metadata } from "next";
import { MarketingHero } from "@/components/layout/marketing-hero";
import { ContactForm } from "@/components/contact-form";
import { SITE_NAME, SUPPORT_EMAIL, SUPPORT_MAILTO } from "@/lib/site";

export const metadata: Metadata = {
  alternates: { canonical: '/contact' },
  title: "Contact",
  description: `Contact ${SITE_NAME} about hiring a local freelancer, getting paid for your work, payouts or your account. We reply by email.`,
};

export default function ContactPage() {
  return (
    <>
      <MarketingHero
        accent={
          <Image
            src="/planner/9.webp"
            alt=""
            width={420}
            height={420}
            unoptimized
            className="aspect-[4/3] w-full object-cover"
          />
        }
        eyebrow="Contact"
        title="Get in touch"
        lead="Questions about hiring, payouts, or your account? Include the project name so we can find the right conversation."
      />
      <div className="container-elite py-16">
        <div className="mx-auto grid max-w-5xl gap-12 md:grid-cols-2">
          <div className="prose-ink">
            <h2>Freelance Near Me</h2>
            <p>
              {SITE_NAME} is the business name on this website. Write to{" "}
              <a href={SUPPORT_MAILTO} className="font-semibold text-ochre-700">
                {SUPPORT_EMAIL}
              </a>
              .
            </p>
            <p>
              A street address is not published here. If you need it for a notice or a payment question,
              ask by email and include the contract ID and milestone title.
            </p>
          </div>
          {process.env.RESEND_API_KEY && process.env.EMAIL_FROM ? (
            <ContactForm />
          ) : (
            <a className="btn-ink self-start" href={SUPPORT_MAILTO}>
              Email support →
            </a>
          )}
        </div>
      </div>
    </>
  );
}
