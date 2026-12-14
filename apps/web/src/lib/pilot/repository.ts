import { prisma, type PilotMarket, type PilotQuote, type PilotRequest } from "@fnm/database";
import { PILOT_CATEGORY } from "./brief";
import { SUBMIT_WINDOW_MS } from "./access";
import type { StructuredBrief } from "./brief";
import type { PilotRequestRecord, QuoteRecord } from "./flow";
import type { PilotStatus } from "./status";

const requestInclude = { market: true } as const;

export type PilotRequestRow = PilotRequest & { market: PilotMarket };

export function toPilotRecord(row: PilotRequestRow): PilotRequestRecord {
  return {
    id: row.id,
    marketSlug: row.market.slug,
    buyerId: row.buyerId,
    draftTokenHash: row.draftTokenHash,
    status: row.status,
    version: row.version,
    brief: {
      rawInput: row.rawInput ?? "",
      city: row.city ?? "",
      countryCode: row.countryCode,
      approximateArea: row.approximateArea ?? "",
      eventDate: row.eventDate,
      startLocal: row.startLocal,
      endLocal: row.endLocal,
      timezone: row.timezone,
      eventType: row.eventType ?? "",
      deliverables: row.deliverables ?? "",
      turnaround: row.turnaround ?? "",
      usage: row.usage ?? "",
      budgetMinor: row.budgetMinor,
      currency: row.currency,
      requestQuotes: row.requestQuotes,
      travelRadiusKm: row.travelRadiusKm,
      venuePrivate: row.venuePrivate ?? "",
      contactPrivate: row.contactPrivate ?? "",
    },
    startUtc: row.startUtc?.toISOString() ?? null,
    endUtc: row.endUtc?.toISOString() ?? null,
    shareApproval: row.shareApproval,
    shareApprovedAt: row.shareApprovedAt?.toISOString() ?? null,
    approvedVersion: row.approvedVersion,
    idempotencyKey: row.idempotencyKey,
    ownerId: row.ownerId,
    outcomeNote: row.outcomeNote,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    submittedAt: row.submittedAt?.toISOString() ?? null,
    cancelledAt: row.cancelledAt?.toISOString() ?? null,
  };
}

export function briefColumns(brief: StructuredBrief, startUtc: string | null, endUtc: string | null) {
  return {
    rawInput: brief.rawInput || null,
    city: brief.city || null,
    countryCode: brief.countryCode,
    approximateArea: brief.approximateArea || null,
    eventDate: brief.eventDate,
    startLocal: brief.startLocal,
    endLocal: brief.endLocal,
    timezone: brief.timezone,
    startUtc: startUtc ? new Date(startUtc) : null,
    endUtc: endUtc ? new Date(endUtc) : null,
    eventType: brief.eventType || null,
    deliverables: brief.deliverables || null,
    turnaround: brief.turnaround || null,
    usage: brief.usage || null,
    budgetMinor: brief.budgetMinor,
    currency: brief.currency,
    requestQuotes: brief.requestQuotes,
    travelRadiusKm: brief.travelRadiusKm,
    venuePrivate: brief.venuePrivate || null,
    contactPrivate: brief.contactPrivate || null,
  };
}

export function toQuoteRecord(row: PilotQuote): QuoteRecord {
  return {
    id: row.id,
    requestId: row.requestId,
    version: row.version,
    totalMinor: row.totalMinor,
    currency: row.currency,
    inclusions: row.inclusions,
    travel: row.travel ?? "",
    deliveryDate: row.deliveryDate ?? "",
    usageTerms: row.usageTerms,
    expiresAt: row.expiresAt?.toISOString() ?? null,
    recordedById: row.recordedById,
    invalidatedAt: row.invalidatedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function listPermittedPhotography() {
  return prisma.portfolioItem.findMany({
    where: {
      creditPermitted: true,
      talentProfile: {
        skills: { some: { skill: { slug: PILOT_CATEGORY } } },
        user: { NOT: { email: { endsWith: "@demo.freelancenearme.com" } } },
      },
    },
    include: {
      talentProfile: {
        include: {
          user: {
            select: { firstName: true, lastName: true, city: true, country: true, username: true },
          },
        },
      },
    },
    orderBy: { sortOrder: "asc" },
    take: 6,
  });
}

export async function getWorldwideMarket() {
  return prisma.pilotMarket.findUnique({ where: { slug: "worldwide" } });
}

export async function findRequestByToken(tokenHash: string) {
  const row = await prisma.pilotRequest.findUnique({
    where: { draftTokenHash: tokenHash },
    include: requestInclude,
  });
  return row;
}

export async function findRequestById(id: string) {
  return prisma.pilotRequest.findUnique({ where: { id }, include: requestInclude });
}

export async function countRecentSubmits(actorId: string, now: Date) {
  return prisma.pilotEvent.count({
    where: {
      actorId,
      type: "REQUEST_SUBMITTED",
      createdAt: { gte: new Date(now.getTime() - SUBMIT_WINDOW_MS) },
    },
  });
}

export async function writePilotEvent(input: {
  requestId: string;
  actorId: string | null;
  type: string;
  payload: Record<string, string | number | boolean | null>;
}) {
  await prisma.pilotEvent.create({
    data: {
      requestId: input.requestId,
      actorId: input.actorId,
      type: input.type,
      payload: input.payload,
    },
  });
}

export function queueWhere(filter: { status?: string; city?: string; ownerId?: string }) {
  const status = filter.status;
  const where: {
    status?: PilotStatus | { not: PilotStatus };
    city?: { contains: string; mode: "insensitive" };
    ownerId?: string | null;
  } = {};
  if (!status || status === "OPEN") where.status = { not: "DRAFT" };
  else if (status !== "ALL") where.status = status as PilotStatus;
  if (filter.city?.trim()) where.city = { contains: filter.city.trim(), mode: "insensitive" };
  if (filter.ownerId === "unassigned") where.ownerId = null;
  else if (filter.ownerId) where.ownerId = filter.ownerId;
  return where;
}
