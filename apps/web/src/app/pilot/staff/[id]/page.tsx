import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma, UserRole } from "@fnm/database";
import {
  claimPilotRequestAction,
  markPilotNoMatchAction,
  recordPilotReplyAction,
  shortlistPilotAction,
} from "@/actions/pilot";
import { requireUser } from "@/lib/auth";
import { formatAge, requestAgeMs } from "@/lib/pilot/access";
import { SHARE_MAX, formatProviderBrief, invitationPreview, providerBrief } from "@/lib/pilot/brief";
import { formatMinorUnits } from "@/lib/pilot/money";
import { findRequestById, toPilotRecord, toQuoteRecord } from "@/lib/pilot/repository";
import { statusLabel } from "@/lib/pilot/status";
import { inputClassName } from "@/components/ui/input";

export const metadata = {
  title: "Review photography request",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function PilotStaffDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireUser();
  if (user.role !== UserRole.ADMIN) redirect("/dashboard");
  const { id } = await params;
  const query = await searchParams;
  const row = await findRequestById(id);
  if (!row) notFound();
  const record = toPilotRecord(row);
  const visible = providerBrief(record.brief, record.startUtc, record.endUtc);
  const [quotes, replies, shortlist] = await Promise.all([
    prisma.pilotQuote.findMany({ where: { requestId: id }, orderBy: { createdAt: "desc" } }),
    prisma.pilotReply.findMany({ where: { requestId: id }, orderBy: { createdAt: "desc" } }),
    prisma.pilotShortlistEntry.findMany({ where: { requestId: id }, orderBy: { createdAt: "asc" } }),
  ]);
  const age = formatAge(requestAgeMs(record.submittedAt, new Date()));

  return (
    <div className="container-elite py-12">
      <p className="text-sm">
        <Link href="/pilot/staff" className="font-semibold text-eucalyptus">
          Queue
        </Link>
      </p>
      <h1 className="mt-4 font-serif text-4xl text-ink-900">{record.brief.city || "Request"}</h1>
      <p className="mt-2 text-sm text-ink-700">
        {statusLabel(record.status)} · {age} · version {record.version} · owner {record.ownerId ? "assigned" : "unassigned"}
      </p>
      {query.error ? (
        <p role="alert" className="mt-4 rounded-xl bg-ochre-100 px-4 py-3 text-sm text-ochre-700">
          {query.error}
        </p>
      ) : null}

      <section className="mt-8 grid gap-6 lg:grid-cols-2">
        <article className="rounded-2xl border border-bone-200 bg-white p-4">
          <h2 className="font-serif text-2xl">Invitation preview</h2>
          <p className="mt-2 text-sm text-ink-700">Nothing is emailed. Live delivery is disabled.</p>
          <pre className="mt-3 text-sm whitespace-pre-wrap text-ink-700">{invitationPreview(visible)}</pre>
        </article>
        <article className="rounded-2xl border border-bone-200 bg-white p-4">
          <h2 className="font-serif text-2xl">Private details</h2>
          <p className="mt-3 text-sm text-ink-700">Venue: {record.brief.venuePrivate || "Not provided"}</p>
          <p className="mt-2 text-sm text-ink-700">Contact: {record.brief.contactPrivate || "Not provided"}</p>
          <pre className="mt-4 text-sm whitespace-pre-wrap text-ink-700">{formatProviderBrief(visible)}</pre>
        </article>
      </section>

      <form action={claimPilotRequestAction} className="mt-8">
        <input type="hidden" name="requestId" value={id} />
        <button type="submit" className="btn-elite">
          Take this request
        </button>
      </form>

      <section className="mt-10">
        <h2 className="font-serif text-2xl">Shortlist ({shortlist.length}/{SHARE_MAX})</h2>
        <ul className="mt-3 grid gap-2">
          {shortlist.map((entry) => (
            <li key={entry.id} className="rounded-xl border border-bone-200 bg-white px-4 py-3 text-sm">
              <span className="font-semibold">{entry.label}</span>
              <span className="mt-1 block text-ink-700">{entry.reason}</span>
            </li>
          ))}
        </ul>
        <form action={shortlistPilotAction} className="mt-4 grid max-w-xl gap-3">
          <input type="hidden" name="requestId" value={id} />
          <label className="grid gap-1 text-sm">
            <span className="font-semibold">Who</span>
            <input name="label" required className={inputClassName()} />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="font-semibold">Why this person</span>
            <textarea name="reason" required rows={3} className={inputClassName()} />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="font-semibold">Existing account id, if they have one</span>
            <input name="providerId" className={inputClassName()} />
          </label>
          <button type="submit" className="btn-quiet w-fit">
            Add to shortlist
          </button>
        </form>
      </section>

      <section className="mt-10">
        <h2 className="font-serif text-2xl">Replies</h2>
        <ul className="mt-3 grid gap-2">
          {replies.map((reply) => (
            <li key={reply.id} className="rounded-xl border border-bone-200 bg-white px-4 py-3 text-sm">
              <span className="font-semibold">{reply.responderLabel}</span> · {reply.responseStatus}
              <span className="mt-1 block text-ink-700">Provenance: {reply.provenance}</span>
            </li>
          ))}
        </ul>
        <ul className="mt-3 grid gap-2">
          {quotes.map((quote) => {
            const mapped = toQuoteRecord(quote);
            return (
              <li key={quote.id} className="text-sm text-ink-700">
                {formatMinorUnits(mapped.totalMinor, mapped.currency)}
                {mapped.invalidatedAt ? " · stale" : " · current"}
              </li>
            );
          })}
        </ul>
        <form action={recordPilotReplyAction} className="mt-4 grid max-w-xl gap-3">
          <input type="hidden" name="requestId" value={id} />
          <label className="grid gap-1 text-sm">
            <span className="font-semibold">Who replied</span>
            <input name="responderLabel" required className={inputClassName()} />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="font-semibold">How you heard it</span>
            <textarea name="provenance" required rows={2} className={inputClassName()} placeholder="Phone call on 14 Dec 2026" />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="font-semibold">Response</span>
            <select name="responseStatus" required className={inputClassName()} defaultValue="QUOTED">
              <option value="QUOTED">Quote</option>
              <option value="DECLINED">Declined</option>
              <option value="QUESTION">Question</option>
            </select>
          </label>
          <label className="grid gap-1 text-sm">
            <span className="font-semibold">Total</span>
            <input name="total" inputMode="decimal" className={inputClassName()} />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="font-semibold">Currency</span>
            <input name="currency" maxLength={3} className={inputClassName()} placeholder="EUR" />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="font-semibold">Inclusions</span>
            <textarea name="inclusions" rows={2} className={inputClassName()} />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="font-semibold">Travel</span>
            <input name="travel" className={inputClassName()} />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="font-semibold">Delivery date</span>
            <input name="deliveryDate" type="date" className={inputClassName()} />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="font-semibold">Usage terms</span>
            <textarea name="usageTerms" rows={2} className={inputClassName()} />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="font-semibold">Quote expiry</span>
            <input name="expiresAt" type="datetime-local" className={inputClassName()} />
          </label>
          <button type="submit" className="btn-quiet w-fit">
            Record reply
          </button>
        </form>
      </section>

      <form action={markPilotNoMatchAction} className="mt-10 grid max-w-xl gap-3">
        <h2 className="font-serif text-2xl">No match</h2>
        <p className="text-sm text-ink-700">This does not change the city, date, or radius.</p>
        <input type="hidden" name="requestId" value={id} />
        <label className="grid gap-1 text-sm">
          <span className="font-semibold">Why nobody fitted</span>
          <textarea name="note" required rows={3} className={inputClassName()} />
        </label>
        <button type="submit" className="btn-quiet w-fit">
          Tell the buyer there is no match
        </button>
      </form>
    </div>
  );
}
