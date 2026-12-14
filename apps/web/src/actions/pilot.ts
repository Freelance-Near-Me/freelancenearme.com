"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { prisma, UserRole } from "@fnm/database";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/env";
import { isStaff } from "@/lib/pilot/access";
import { blockingIssues, parseBrief, type BriefInput, type BriefIssue } from "@/lib/pilot/brief";
import { PILOT_DRAFT_COOKIE, hashDraftToken, newDraftToken } from "@/lib/pilot/draft-token";
import {
  addShortlist,
  applyBrief,
  cancelRequest,
  claimRequest,
  markNoMatch,
  recordReply,
  submitAudit,
  submitRequest,
} from "@/lib/pilot/flow";
import { parseMinorUnits } from "@/lib/pilot/money";
import { isPilotFlagEnabled } from "@/lib/pilot/offer";
import {
  briefColumns,
  countRecentSubmits,
  findRequestById,
  findRequestByToken,
  getWorldwideMarket,
  toPilotRecord,
  toQuoteRecord,
  writePilotEvent,
} from "@/lib/pilot/repository";
import { isCurrentEmailVerified, toActor } from "@/lib/pilot/verified";

export type PilotActionState = {
  message: string | null;
  issues: { field: string; message: string }[];
};

export const initialPilotActionState: PilotActionState = { message: null, issues: [] };

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 30,
};

function readBrief(formData: FormData): BriefInput {
  return {
    rawInput: String(formData.get("rawInput") ?? ""),
    city: String(formData.get("city") ?? ""),
    countryCode: String(formData.get("countryCode") ?? ""),
    approximateArea: String(formData.get("approximateArea") ?? ""),
    eventDate: String(formData.get("eventDate") ?? ""),
    startLocal: String(formData.get("startLocal") ?? ""),
    endLocal: String(formData.get("endLocal") ?? ""),
    timezone: String(formData.get("timezone") ?? ""),
    eventType: String(formData.get("eventType") ?? ""),
    deliverables: String(formData.get("deliverables") ?? ""),
    turnaround: String(formData.get("turnaround") ?? ""),
    usage: String(formData.get("usage") ?? ""),
    budget: String(formData.get("budget") ?? ""),
    currency: String(formData.get("currency") ?? ""),
    requestQuotes: formData.get("requestQuotes") === "on",
    travelRadiusKm: String(formData.get("travelRadiusKm") ?? ""),
    venuePrivate: String(formData.get("venuePrivate") ?? ""),
    contactPrivate: String(formData.get("contactPrivate") ?? ""),
  };
}

function issueState(issues: BriefIssue[]): PilotActionState["issues"] {
  return issues.map((issue) => ({ field: issue.field, message: issue.message }));
}

function isControlFlow(error: unknown): boolean {
  return typeof (error as { digest?: unknown } | null)?.digest === "string";
}

export async function savePilotBriefAction(
  _prev: PilotActionState,
  formData: FormData
): Promise<PilotActionState> {
  if (!isPilotFlagEnabled() && !String(formData.get("requestId") ?? "")) {
    return { message: "New photography briefs are turned off.", issues: [] };
  }
  if (!isDatabaseConfigured()) {
    return {
      message: "The database is not connected, so this brief was not stored. You can still copy the text on this page.",
      issues: [],
    };
  }

  try {
    const market = await getWorldwideMarket();
    if (!market) {
      return { message: "The pilot is not set up in this database yet. Nothing was sent.", issues: [] };
    }

    const fields = readBrief(formData);
    const now = new Date();
    const parsed = parseBrief(fields, now);
    const intent = String(formData.get("intent") ?? "save");
    const requestId = String(formData.get("requestId") ?? "");
    const jar = await cookies();
    let token = jar.get(PILOT_DRAFT_COOKIE)?.value ?? "";
    const user = await getCurrentUser();
    if (user?.role === UserRole.ADMIN) {
      return { message: "Staff review briefs in the queue. This form is for the buyer.", issues: [] };
    }

    let row = requestId ? await findRequestById(requestId) : null;
    if (!row && token) row = await findRequestByToken(hashDraftToken(token));
    if (row && user && row.buyerId && row.buyerId !== user.id) {
      return { message: "That brief belongs to another account.", issues: [] };
    }
    if (row && !user && row.buyerId) {
      return { message: "Sign in with the same email to open this brief.", issues: [] };
    }

    if (!row) {
      if (!isPilotFlagEnabled()) {
        return { message: "New photography briefs are turned off.", issues: [] };
      }
      if (!token) token = newDraftToken();
      row = await prisma.pilotRequest.create({
        data: {
          marketId: market.id,
          buyerId: user?.id ?? null,
          draftTokenHash: hashDraftToken(token),
          ...briefColumns(parsed.brief, parsed.startUtc, parsed.endUtc),
        },
        include: { market: true },
      });
      jar.set(PILOT_DRAFT_COOKIE, token, cookieOptions);
    } else {
      const applied = applyBrief(
        toPilotRecord(row),
        parsed.brief,
        parsed.startUtc,
        parsed.endUtc,
        now.toISOString()
      );
      if (applied.rejected) {
        return { message: "This request is closed and cannot be edited.", issues: [] };
      }
      const buyerId = row.buyerId ?? user?.id ?? null;
      row = await prisma.pilotRequest.update({
        where: { id: row.id },
        data: {
          ...briefColumns(applied.request.brief, applied.request.startUtc, applied.request.endUtc),
          buyerId,
          version: applied.request.version,
          status: applied.request.status,
          shareApproval: applied.request.shareApproval,
          shareApprovedAt: applied.material ? null : undefined,
          outcomeNote: applied.request.status === "NO_MATCH" ? row.outcomeNote : applied.request.outcomeNote,
        },
        include: { market: true },
      });
      if (applied.invalidated) {
        await prisma.pilotQuote.updateMany({
          where: { requestId: row.id, invalidatedAt: null },
          data: { invalidatedAt: now },
        });
      }
      if (!token && row.draftTokenHash) {
        // The browser lost the cookie. Leave the hash in place; the signed-in buyer still has the id.
      } else if (token) {
        jar.set(PILOT_DRAFT_COOKIE, token, cookieOptions);
      }
    }

    if (intent === "auth" && !user) {
      redirect(`/sign-in?redirect_url=${encodeURIComponent("/pilot/requests/continue")}`);
    }

    if (intent === "submit") {
      if (!user) {
        return { message: "Sign in and confirm your email before submitting. The brief is saved.", issues: [] };
      }
      const blocked = blockingIssues(parsed.issues);
      if (blocked.length > 0) {
        return { message: "Add the missing details before submitting. We do not guess them.", issues: issueState(blocked) };
      }
      const actor = toActor(user, await isCurrentEmailVerified());
      const recentSubmitCount = await countRecentSubmits(user.id, now);
      const idempotencyKey = String(formData.get("idempotencyKey") ?? "").trim();
      if (!idempotencyKey) {
        return { message: "Refresh the page, then submit once. The brief is saved.", issues: [] };
      }
      const decision = submitRequest({
        request: { ...toPilotRecord(row), buyerId: user.id },
        actor,
        idempotencyKey,
        shareApproved: formData.get("shareApproved") === "on",
        offer: {
          flagEnabled: isPilotFlagEnabled(),
          marketEnabled: market.enabled,
          queueStaffed: market.queueStaffed,
        },
        recentSubmitCount,
        now: now.toISOString(),
      });
      if (!decision.ok) {
        return { message: decision.error, issues: issueState(decision.issues ?? []) };
      }
      if (!decision.duplicate) {
        await prisma.pilotRequest.update({
          where: { id: row.id },
          data: {
            buyerId: user.id,
            status: decision.request.status,
            shareApproval: decision.request.shareApproval,
            shareApprovedAt: decision.request.shareApprovedAt ? new Date(decision.request.shareApprovedAt) : null,
            approvedVersion: decision.request.approvedVersion,
            idempotencyKey: decision.request.idempotencyKey,
            submittedAt: decision.request.submittedAt ? new Date(decision.request.submittedAt) : null,
            outcomeNote: decision.request.outcomeNote,
          },
        });
        await writePilotEvent({
          requestId: row.id,
          actorId: user.id,
          type: "REQUEST_SUBMITTED",
          payload: submitAudit(decision.request),
        });
      }
      revalidatePath("/pilot/staff");
      redirect(`/pilot/requests/${row.id}?submitted=1`);
    }

    revalidatePath(`/pilot/requests/${row.id}`);
    return {
      message: intent === "auth" ? "Brief saved. Continue to confirm your email." : "Brief saved on this account. Nothing was sent.",
      issues: issueState(parsed.issues.filter((issue) => issue.blocking)),
    };
  } catch (error) {
    if (isControlFlow(error)) throw error;
    console.error("[pilot] save failed", error instanceof Error ? error.name : "error");
    return { message: "The brief could not be saved. Nothing was sent.", issues: [] };
  }
}

export async function attachDraftAndContinue(): Promise<void> {
  const user = await requireUser();
  if (user.role === UserRole.ADMIN) redirect("/pilot/staff");
  const token = (await cookies()).get(PILOT_DRAFT_COOKIE)?.value;
  if (!token || !isDatabaseConfigured()) redirect("/pilot/event-photography");
  const row = await findRequestByToken(hashDraftToken(token));
  if (!row) redirect("/pilot/event-photography");
  if (row.buyerId && row.buyerId !== user.id) redirect("/pilot/event-photography");
  if (!row.buyerId) {
    await prisma.pilotRequest.update({ where: { id: row.id }, data: { buyerId: user.id } });
  }
  redirect(`/pilot/requests/${row.id}`);
}

export async function cancelPilotRequestAction(
  _prev: PilotActionState,
  formData: FormData
): Promise<PilotActionState> {
  const user = await requireUser();
  if (formData.get("confirmCancel") !== "on") {
    return { message: "Tick the confirmation box to cancel.", issues: [] };
  }
  const row = await findRequestById(String(formData.get("requestId") ?? ""));
  if (!row) return { message: "That request was not found.", issues: [] };
  const actor = toActor(user, await isCurrentEmailVerified());
  if (!isStaff(actor) && row.buyerId !== user.id) {
    return { message: "You cannot cancel this request.", issues: [] };
  }
  const decision = cancelRequest(toPilotRecord(row), actor, new Date().toISOString());
  if (!decision.ok) return { message: decision.error, issues: [] };
  await prisma.pilotRequest.update({
    where: { id: row.id },
    data: { status: "CANCELLED", cancelledAt: new Date() },
  });
  await writePilotEvent({
    requestId: row.id,
    actorId: user.id,
    type: "REQUEST_CANCELLED",
    payload: { status: "CANCELLED", version: row.version },
  });
  revalidatePath(`/pilot/requests/${row.id}`);
  revalidatePath("/pilot/staff");
  return { message: "Request cancelled. Nothing further will be sent.", issues: [] };
}

async function requireStaffUser() {
  const user = await requireUser();
  if (user.role !== UserRole.ADMIN) redirect("/dashboard");
  return user;
}

export async function updatePilotMarketAction(formData: FormData): Promise<void> {
  await requireStaffUser();
  const market = await getWorldwideMarket();
  if (!market) redirect("/pilot/staff?error=Pilot+market+is+missing");
  await prisma.pilotMarket.update({
    where: { id: market.id },
    data: {
      enabled: formData.get("enabled") === "on",
      queueStaffed: formData.get("queueStaffed") === "on",
    },
  });
  revalidatePath("/");
  revalidatePath("/pilot/event-photography");
  revalidatePath("/pilot/staff");
  redirect("/pilot/staff");
}

export async function claimPilotRequestAction(formData: FormData): Promise<void> {
  const user = await requireStaffUser();
  const id = String(formData.get("requestId") ?? "");
  const row = await findRequestById(id);
  if (!row) redirect("/pilot/staff?error=Request+not+found");
  const decision = claimRequest(toPilotRecord(row), toActor(user, true), new Date().toISOString());
  if (!decision.ok) redirect(`/pilot/staff/${id}?error=${encodeURIComponent(decision.error)}`);
  await prisma.pilotRequest.update({
    where: { id },
    data: { ownerId: decision.request.ownerId, status: decision.request.status },
  });
  await writePilotEvent({
    requestId: id,
    actorId: user.id,
    type: "REQUEST_CLAIMED",
    payload: { status: decision.request.status, version: row.version },
  });
  revalidatePath(`/pilot/staff/${id}`);
  redirect(`/pilot/staff/${id}`);
}

export async function shortlistPilotAction(formData: FormData): Promise<void> {
  const user = await requireStaffUser();
  const id = String(formData.get("requestId") ?? "");
  const row = await findRequestById(id);
  if (!row) redirect("/pilot/staff?error=Request+not+found");
  const providerId = String(formData.get("providerId") ?? "").trim();
  if (providerId) {
    const provider = await prisma.user.findFirst({ where: { id: providerId, role: UserRole.TALENT } });
    if (!provider) {
      redirect(`/pilot/staff/${id}?error=${encodeURIComponent("That account is not a photographer on this site.")}`);
    }
  }
  const existing = await prisma.pilotShortlistEntry.findMany({ where: { requestId: id } });
  const decision = addShortlist(
    existing.map((entry) => ({
      id: entry.id,
      requestId: entry.requestId,
      providerId: entry.providerId,
      label: entry.label,
      reason: entry.reason,
      selectedById: entry.selectedById,
      createdAt: entry.createdAt.toISOString(),
    })),
    {
      id: randomUUID(),
      request: toPilotRecord(row),
      actor: toActor(user, true),
      label: String(formData.get("label") ?? ""),
      reason: String(formData.get("reason") ?? ""),
      providerId: providerId || null,
      now: new Date().toISOString(),
    }
  );
  if (!decision.ok) redirect(`/pilot/staff/${id}?error=${encodeURIComponent(decision.error)}`);
  const added = decision.entries[decision.entries.length - 1];
  if (!added) redirect(`/pilot/staff/${id}`);
  await prisma.pilotShortlistEntry.create({
    data: {
      requestId: id,
      providerId: added.providerId,
      label: added.label,
      reason: added.reason,
      selectedById: user.id,
    },
  });
  await writePilotEvent({
    requestId: id,
    actorId: user.id,
    type: "SHORTLISTED",
    payload: { version: row.version, count: decision.entries.length },
  });
  revalidatePath(`/pilot/staff/${id}`);
  redirect(`/pilot/staff/${id}`);
}

export async function recordPilotReplyAction(formData: FormData): Promise<void> {
  const user = await requireStaffUser();
  const id = String(formData.get("requestId") ?? "");
  const row = await findRequestById(id);
  if (!row) redirect("/pilot/staff?error=Request+not+found");
  const responseStatus = String(formData.get("responseStatus") ?? "");
  if (responseStatus !== "QUOTED" && responseStatus !== "DECLINED" && responseStatus !== "QUESTION") {
    redirect(`/pilot/staff/${id}?error=${encodeURIComponent("Choose a response status.")}`);
  }
  const currency = String(formData.get("currency") ?? "").trim().toUpperCase();
  const totalRaw = String(formData.get("total") ?? "");
  const totalMinor = responseStatus === "QUOTED" ? parseMinorUnits(totalRaw, currency) : null;
  const quotes = (await prisma.pilotQuote.findMany({ where: { requestId: id } })).map(toQuoteRecord);
  const decision = recordReply({
    request: toPilotRecord(row),
    quotes,
    actor: toActor(user, true),
    replyId: randomUUID(),
    quoteId: randomUUID(),
    responderLabel: String(formData.get("responderLabel") ?? ""),
    provenance: String(formData.get("provenance") ?? ""),
    responseStatus,
    totalMinor,
    currency: currency || null,
    inclusions: String(formData.get("inclusions") ?? ""),
    travel: String(formData.get("travel") ?? ""),
    deliveryDate: String(formData.get("deliveryDate") ?? ""),
    usageTerms: String(formData.get("usageTerms") ?? ""),
    expiresAt: readExpiry(String(formData.get("expiresAt") ?? "")),
    now: new Date().toISOString(),
  });
  if (!decision.ok) redirect(`/pilot/staff/${id}?error=${encodeURIComponent(decision.error)}`);
  await prisma.$transaction(async (tx) => {
    let quoteId: string | null = null;
    if (decision.quote) {
      const quote = await tx.pilotQuote.create({
        data: {
          requestId: id,
          version: decision.quote.version,
          totalMinor: decision.quote.totalMinor,
          currency: decision.quote.currency,
          inclusions: decision.quote.inclusions,
          travel: decision.quote.travel || null,
          deliveryDate: decision.quote.deliveryDate || null,
          usageTerms: decision.quote.usageTerms,
          expiresAt: decision.quote.expiresAt ? new Date(decision.quote.expiresAt) : null,
          recordedById: user.id,
        },
      });
      quoteId = quote.id;
    }
    await tx.pilotReply.create({
      data: {
        requestId: id,
        version: decision.reply.version,
        responderLabel: decision.reply.responderLabel,
        provenance: decision.reply.provenance,
        responseStatus: decision.reply.responseStatus,
        quoteId,
        recordedById: user.id,
      },
    });
    await tx.pilotRequest.update({
      where: { id },
      data: { status: decision.request.status },
    });
    await tx.pilotEvent.create({
      data: {
        requestId: id,
        actorId: user.id,
        type: "REPLY_RECORDED",
        payload: { status: decision.reply.responseStatus, version: decision.reply.version },
      },
    });
  });
  revalidatePath(`/pilot/staff/${id}`);
  revalidatePath(`/pilot/requests/${id}`);
  redirect(`/pilot/staff/${id}`);
}

export async function markPilotNoMatchAction(formData: FormData): Promise<void> {
  const user = await requireStaffUser();
  const id = String(formData.get("requestId") ?? "");
  const row = await findRequestById(id);
  if (!row) redirect("/pilot/staff?error=Request+not+found");
  const before = toPilotRecord(row);
  const decision = markNoMatch(before, toActor(user, true), String(formData.get("note") ?? ""), new Date().toISOString());
  if (!decision.ok) redirect(`/pilot/staff/${id}?error=${encodeURIComponent(decision.error)}`);
  if (
    decision.request.brief.city !== before.brief.city ||
    decision.request.brief.eventDate !== before.brief.eventDate ||
    decision.request.brief.travelRadiusKm !== before.brief.travelRadiusKm
  ) {
    redirect(`/pilot/staff/${id}?error=${encodeURIComponent("The city, date, and radius were left unchanged.")}`);
  }
  await prisma.pilotRequest.update({
    where: { id },
    data: { status: "NO_MATCH", outcomeNote: decision.request.outcomeNote },
  });
  await writePilotEvent({
    requestId: id,
    actorId: user.id,
    type: "NO_MATCH",
    payload: { status: "NO_MATCH", version: row.version, city: before.brief.city || null },
  });
  revalidatePath(`/pilot/staff/${id}`);
  revalidatePath(`/pilot/requests/${id}`);
  redirect(`/pilot/staff/${id}`);
}

function readExpiry(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}
