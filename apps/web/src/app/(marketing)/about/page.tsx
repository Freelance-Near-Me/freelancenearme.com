import Image from "next/image";
import type { Metadata } from "next";
import { MarketingHero } from "@/components/layout/marketing-hero";
import { ButtonLink } from "@/components/ui/button";
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from "@/lib/site";
import { routes } from "@/lib/routes";

export const metadata: Metadata = {
  alternates: { canonical: '/about' },
  title: "About",
  description:
    "Freelance Near Me is a marketplace for hiring freelancers by city or postcode, with milestone payments held until you approve the work.",
};

export default function AboutPage() {
  return (
    <>
      <MarketingHero
        accent={
          <Image
            src="/planner/4.webp"
            alt=""
            width={420}
            height={420}
            unoptimized
            className="aspect-[4/3] w-full object-cover"
          />
        }
        eyebrow="About"
        title="Small tasks."
        italicTail="Local expertise."
        lead="Get a first draft ready, find someone to finish it or hire a local professional to be there in person."
      />
      <div className="container-elite py-16">
        <div className="prose-ink mx-auto max-w-3xl">
          <p>
            A café might need a morning shoot, a set of captions or a website fix. Start with the result
            you want. A short task gives you a shareable request. A full project adds questions about
            scope and handover.
          </p>
          <p>
            The planner works in your browser. It uses templates to prepare a brief or a prompt to copy
            into an AI tool. You choose who sees it.
          </p>
          <p>
            Contact the team at{" "}
            <a href={SUPPORT_MAILTO} className="font-semibold text-ochre-700">
              {SUPPORT_EMAIL}
            </a>
            .
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href={routes.home} variant="ink">
              Plan a task
            </ButtonLink>
            <ButtonLink href="/contact" variant="secondary">
              Contact
            </ButtonLink>
          </div>
        </div>
      </div>
    </>
  );
}
