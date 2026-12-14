import Link from "next/link";
import { prisma } from "@fnm/database";
import { requireUser } from "@/lib/auth";
import { statusLabel } from "@/lib/pilot/status";

export const metadata = {
  title: "Your photography requests",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function PilotRequestsPage() {
  const user = await requireUser();
  const requests = await prisma.pilotRequest.findMany({
    where: { buyerId: user.id },
    orderBy: { updatedAt: "desc" },
    take: 50,
  });

  return (
    <div className="container-elite py-12">
      <h1 className="font-serif text-4xl text-ink-900">Your requests</h1>
      <p className="mt-3 max-w-xl text-ink-700">Only you can see these. They are not public job posts.</p>
      {requests.length === 0 ? (
        <p className="mt-8 text-ink-700">You have no photography requests yet.</p>
      ) : (
        <ul className="mt-8 divide-y divide-bone-200 rounded-2xl border border-bone-200 bg-white">
          {requests.map((request) => (
            <li key={request.id}>
              <Link href={`/pilot/requests/${request.id}`} className="flex items-center justify-between gap-4 px-4 py-4 hover:bg-bone-50">
                <span>
                  <span className="block font-semibold text-ink-900">{request.city || "City not set"}</span>
                  <span className="text-sm text-ink-700">{request.eventDate || "Date not set"}</span>
                </span>
                <span className="text-sm font-semibold text-ink-900">{statusLabel(request.status)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
