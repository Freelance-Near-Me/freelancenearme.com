import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { PilotBriefForm } from "@/components/pilot/brief-form";
import { isDatabaseConfigured } from "@/lib/env";
import { canReadRequest } from "@/lib/pilot/access";
import {
  SAMPLE_BRIEF,
  briefInputFromStructured,
  emptyBriefInput,
  zeroSupplyNextStep,
} from "@/lib/pilot/brief";
import { PILOT_DRAFT_COOKIE, hashDraftToken } from "@/lib/pilot/draft-token";
import { isPilotFlagEnabled, isPublicOfferOpen } from "@/lib/pilot/offer";
import {
  findRequestByToken,
  getWorldwideMarket,
  listPermittedPhotography,
  toPilotRecord,
} from "@/lib/pilot/repository";
import { isCurrentEmailVerified, toActor } from "@/lib/pilot/verified";
import { routes } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Event photography",
  description: "Describe an event and keep a photography brief you can copy. Requests are private.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function EventPhotographyPage() {
  if (!isPilotFlagEnabled()) notFound();

  const market = isDatabaseConfigured() ? await getWorldwideMarket().catch(() => null) : null;
  const offerOpen = Boolean(
    market &&
      isPublicOfferOpen({
        flagEnabled: true,
        marketEnabled: market.enabled,
        queueStaffed: market.queueStaffed,
      })
  );
  const queueStaffed = Boolean(market?.queueStaffed);
  const user = await getCurrentUser();
  const emailVerified = user ? await isCurrentEmailVerified() : false;
  const token = (await cookies()).get(PILOT_DRAFT_COOKIE)?.value;
  let initial = emptyBriefInput();
  let requestId: string | null = null;

  if (token && isDatabaseConfigured()) {
    const row = await findRequestByToken(hashDraftToken(token)).catch(() => null);
    if (row) {
      const actor = user ? toActor(user, emailVerified) : null;
      const readable = !row.buyerId || (actor ? canReadRequest(actor, row) : false);
      if (readable && user?.role !== "ADMIN") {
        initial = briefInputFromStructured(toPilotRecord(row).brief);
        requestId = row.id;
      }
    }
  }

  const work = isDatabaseConfigured() ? await listPermittedPhotography().catch(() => []) : [];
  const nextStep = zeroSupplyNextStep(queueStaffed);
  const city = market?.cityName?.trim();
  const headline = offerOpen
    ? city
      ? `Who can photograph your next event in ${city}?`
      : "Who can photograph your next event?"
    : "Prepare an event photography brief";

  return (
    <div className="border-b border-bone-200">
      <section className="gradient-hero-mesh border-b border-bone-200 py-12 md:py-16">
        <div className="container-elite grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="eyebrow mb-4">{offerOpen ? "Event photography" : "Queue not staffed"}</p>
            <h1 className="font-serif text-balance text-[40px] leading-[1.05] font-medium text-ink-900 md:text-[56px]">
              {headline}
            </h1>
            <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-ink-700">
              {offerOpen
                ? "Tell us the date, location and shots you need. We'll check with local photographers and bring you their availability and quotes."
                : "Nobody is staffing this queue, so we are not asking photographers for quotes. You can still write the brief and copy it."}
            </p>
            <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
              <a href="#event-brief" className="btn-elite">
                Describe your event
              </a>
              <Link href={routes.signUp("talent")} className="text-sm font-semibold text-ink-700 underline-offset-4 hover:underline">
                I&apos;m a photographer
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5">
            {work.length > 0 ? (
              <ul className="grid gap-4">
                {work.map((item) => (
                  <li key={item.id} className="rounded-2xl border border-bone-200 bg-white p-4">
                    <p className="text-sm font-semibold text-ink-900">{item.title}</p>
                    <p className="mt-1 text-sm text-ink-700">
                      {item.talentProfile.user.firstName} {item.talentProfile.user.lastName}
                      {item.talentProfile.user.city ? ` · ${item.talentProfile.user.city}` : ""}
                    </p>
                    {item.description ? <p className="mt-2 text-sm text-ink-700">{item.description}</p> : null}
                  </li>
                ))}
              </ul>
            ) : (
              <pre className="overflow-x-auto rounded-2xl border border-bone-200 bg-white p-4 text-sm whitespace-pre-wrap text-ink-700">
                {SAMPLE_BRIEF}
              </pre>
            )}
          </div>
        </div>
      </section>

      <section id="event-brief" className="container-elite py-12 md:py-16">
        <div className="mb-8 max-w-2xl">
          <h2 className="font-serif text-3xl text-ink-900">Your brief</h2>
          <p className="mt-3 text-ink-700">{nextStep.body}</p>
          <p className="mt-3 text-sm text-ink-700">
            Sending a brief does not book a photographer and does not take payment.{" "}
            <Link href={routes.talents} className="font-semibold text-eucalyptus">
              Browse freelancers
            </Link>{" "}
            stays available.
          </p>
          {user ? (
            <p className="mt-3 text-sm">
              <Link href="/pilot/requests" className="font-semibold text-eucalyptus">
                Your requests
              </Link>
            </p>
          ) : null}
        </div>
        <PilotBriefForm
          initial={initial}
          requestId={requestId}
          signedIn={Boolean(user) && user?.role !== "ADMIN"}
          emailVerified={emailVerified}
          offerOpen={offerOpen}
        />
      </section>
    </div>
  );
}
