import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@fnm/database";
import { cancelPilotRequestAction } from "@/actions/pilot";
import { initialPilotActionState } from "@/lib/pilot/action-state";
import { PilotBriefForm } from "@/components/pilot/brief-form";
import { CancelRequestForm } from "@/components/pilot/cancel-form";
import { getCurrentUser } from "@/lib/auth";
import { canReadRequest } from "@/lib/pilot/access";
import { briefInputFromStructured, formatProviderBrief, providerBrief, zeroSupplyNextStep } from "@/lib/pilot/brief";
import { formatMinorUnits } from "@/lib/pilot/money";
import { isPilotFlagEnabled, isPublicOfferOpen } from "@/lib/pilot/offer";
import { findRequestById, getWorldwideMarket, toPilotRecord, toQuoteRecord } from "@/lib/pilot/repository";
import { isTerminal, statusLabel } from "@/lib/pilot/status";
import { isCurrentEmailVerified, toActor } from "@/lib/pilot/verified";

export const metadata = {
  title: "Photography request",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function PilotRequestPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ submitted?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const user = await getCurrentUser();
  const emailVerified = user ? await isCurrentEmailVerified() : false;
  const actor = user ? toActor(user, emailVerified) : null;
  const row = await findRequestById(id);
  if (!row || !canReadRequest(actor, row) || user?.role === "ADMIN") notFound();

  const record = toPilotRecord(row);
  const quotes = (await prisma.pilotQuote.findMany({ where: { requestId: id, invalidatedAt: null }, orderBy: { createdAt: "asc" } })).map(toQuoteRecord);
  const market = await getWorldwideMarket();
  const offerOpen = Boolean(
    market &&
      isPublicOfferOpen({
        flagEnabled: isPilotFlagEnabled(),
        marketEnabled: market.enabled,
        queueStaffed: market.queueStaffed,
      })
  );
  const visible = providerBrief(record.brief, record.startUtc, record.endUtc);
  const closed = isTerminal(record.status);
  const unmatched = record.status === "NO_MATCH" ? zeroSupplyNextStep(Boolean(market?.queueStaffed)) : null;

  return (
    <div className="container-elite py-12">
      <p className="text-sm">
        <Link href="/pilot/requests" className="font-semibold text-eucalyptus">
          Your requests
        </Link>
      </p>
      <h1 className="mt-4 font-serif text-4xl text-ink-900">{record.brief.city || "Photography request"}</h1>
      <p className="mt-2 text-sm font-semibold text-ink-900">{statusLabel(record.status)}</p>
      {query.submitted === "1" ? (
        <p role="status" className="mt-4 rounded-xl border border-jade-500/30 bg-jade-100 px-4 py-3 text-sm text-ink-900">
          Submitted once. A retry of this version does not create another request. It is not a public post, and no payment was taken.
        </p>
      ) : null}
      {unmatched ? (
        <div className="mt-6 max-w-2xl rounded-2xl border border-bone-200 bg-white p-5">
          <h2 className="font-serif text-2xl text-ink-900">{unmatched.title}</h2>
          <p className="mt-2 text-sm text-ink-700">{unmatched.body}</p>
          {record.outcomeNote ? <p className="mt-3 text-sm text-ink-700">Staff note: {record.outcomeNote}</p> : null}
        </div>
      ) : null}

      <section className="mt-8 max-w-2xl">
        <h2 className="font-serif text-2xl text-ink-900">Shared version</h2>
        <pre className="mt-3 overflow-x-auto rounded-2xl border border-bone-200 bg-white p-4 text-sm whitespace-pre-wrap text-ink-700">
          {formatProviderBrief(visible)}
        </pre>
      </section>

      {quotes.length > 0 ? (
        <section className="mt-8 max-w-2xl">
          <h2 className="font-serif text-2xl text-ink-900">Quotes on this version</h2>
          <ul className="mt-3 grid gap-3">
            {quotes
              .filter((quote) => quote.version === record.approvedVersion)
              .map((quote) => (
                <li key={quote.id} className="rounded-2xl border border-bone-200 bg-white p-4 text-sm text-ink-900">
                  <p className="font-semibold">{formatMinorUnits(quote.totalMinor, quote.currency)}</p>
                  <p className="mt-2">{quote.inclusions}</p>
                  {quote.travel ? <p className="mt-1">Travel: {quote.travel}</p> : null}
                  <p className="mt-1">Delivery: {quote.deliveryDate}</p>
                  <p className="mt-1">Usage: {quote.usageTerms}</p>
                </li>
              ))}
          </ul>
        </section>
      ) : (
        <p className="mt-8 max-w-2xl text-sm text-ink-700">{zeroSupplyNextStep(Boolean(market?.queueStaffed)).body}</p>
      )}

      {!closed ? (
        <div className="mt-10 max-w-3xl">
          <h2 className="font-serif text-2xl text-ink-900">Edit</h2>
          <p className="mt-2 mb-6 text-sm text-ink-700">
            Changing the brief withdraws approval and marks quotes on the previous version as stale.
          </p>
          <PilotBriefForm
            initial={briefInputFromStructured(record.brief)}
            requestId={record.id}
            signedIn
            emailVerified={emailVerified}
            offerOpen={offerOpen}
          />
          <CancelRequestForm action={cancelPilotRequestAction} initialState={initialPilotActionState} requestId={record.id} />
        </div>
      ) : null}
    </div>
  );
}
