import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma, UserRole } from "@fnm/database";
import { updatePilotMarketAction } from "@/actions/pilot";
import { requireUser } from "@/lib/auth";
import { formatAge, requestAgeMs } from "@/lib/pilot/access";
import { isPilotFlagEnabled } from "@/lib/pilot/offer";
import { getWorldwideMarket, queueWhere } from "@/lib/pilot/repository";
import { isPilotStatus, statusLabel, type PilotStatus } from "@/lib/pilot/status";

export const metadata = {
  title: "Photography queue",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function PilotStaffPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; city?: string; ownerId?: string; error?: string }>;
}) {
  const user = await requireUser();
  if (user.role !== UserRole.ADMIN) redirect("/dashboard");
  const filter = await searchParams;
  const status = filter.status && (filter.status === "ALL" || filter.status === "OPEN" || isPilotStatus(filter.status)) ? filter.status : "OPEN";
  const market = await getWorldwideMarket();
  const requests = await prisma.pilotRequest.findMany({
    where: queueWhere({ status, city: filter.city, ownerId: filter.ownerId }),
    include: { owner: { select: { firstName: true, lastName: true } } },
    orderBy: { submittedAt: "asc" },
    take: 100,
  });
  const now = new Date();

  return (
    <div className="container-elite py-12">
      <h1 className="font-serif text-4xl text-ink-900">Photography queue</h1>
      <p className="mt-3 max-w-2xl text-ink-700">
        Server flag PILOT_ENABLED is {isPilotFlagEnabled() ? "on" : "off"}. Turning it off hides the public offer. Requests already here stay open.
      </p>
      {filter.error ? (
        <p role="alert" className="mt-4 rounded-xl bg-ochre-100 px-4 py-3 text-sm text-ochre-700">
          {filter.error}
        </p>
      ) : null}

      {market ? (
        <form action={updatePilotMarketAction} className="mt-8 grid max-w-xl gap-3 rounded-2xl border border-bone-200 bg-white p-4">
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" name="enabled" defaultChecked={market.enabled} />
            <span>Accept new event-photography briefs worldwide</span>
          </label>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" name="queueStaffed" defaultChecked={market.queueStaffed} />
            <span>Someone is staffing the queue</span>
          </label>
          <button type="submit" className="btn-elite w-fit">
            Save queue settings
          </button>
        </form>
      ) : (
        <p className="mt-6 text-sm text-ink-700">The worldwide market row is missing. Apply the pilot migration.</p>
      )}

      <form method="get" className="mt-8 flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm">
          <span className="font-semibold">Status</span>
          <select name="status" defaultValue={status} className="rounded-lg border border-bone-200 bg-white px-3 py-2">
            <option value="OPEN">Open</option>
            <option value="ALL">All</option>
            {(["SUBMITTED", "REVIEWING", "AWAITING_REPLIES", "QUOTED", "NO_MATCH", "CANCELLED"] as PilotStatus[]).map((value) => (
              <option key={value} value={value}>
                {statusLabel(value)}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-semibold">City</span>
          <input name="city" defaultValue={filter.city ?? ""} className="rounded-lg border border-bone-200 bg-white px-3 py-2" />
        </label>
        <button type="submit" className="btn-quiet">
          Filter
        </button>
      </form>

      <ul className="mt-6 divide-y divide-bone-200 rounded-2xl border border-bone-200 bg-white">
        {requests.length === 0 ? <li className="px-4 py-6 text-sm text-ink-700">No requests in this filter.</li> : null}
        {requests.map((request) => (
          <li key={request.id}>
            <Link href={`/pilot/staff/${request.id}`} className="grid gap-1 px-4 py-4 hover:bg-bone-50 sm:grid-cols-4">
              <span className="font-semibold text-ink-900">{request.city || "City not set"}</span>
              <span className="text-sm text-ink-700">{statusLabel(request.status)}</span>
              <span className="text-sm text-ink-700">{formatAge(requestAgeMs(request.submittedAt?.toISOString() ?? null, now))}</span>
              <span className="text-sm text-ink-700">
                {request.owner ? `${request.owner.firstName} ${request.owner.lastName}` : "Unassigned"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
