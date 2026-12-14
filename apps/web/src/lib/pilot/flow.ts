import { isStaff, isSubmitRateLimited, type Actor } from "./access";
import {
  SHARE_MAX,
  auditPayload,
  blockingIssues,
  briefInputFromStructured,
  isMaterialChange,
  parseBrief,
  type BriefInput,
  type BriefIssue,
  type StructuredBrief,
} from "./brief";
import { canAcceptNewSubmit, canServiceExistingRequest } from "./offer";
import { canTransition, isTerminal, type PilotStatus } from "./status";

export type ShareApproval = "PENDING" | "APPROVED";

export type PilotRequestRecord = {
  id: string;
  marketSlug: string;
  buyerId: string | null;
  draftTokenHash: string | null;
  status: PilotStatus;
  version: number;
  brief: StructuredBrief;
  startUtc: string | null;
  endUtc: string | null;
  shareApproval: ShareApproval;
  shareApprovedAt: string | null;
  approvedVersion: number | null;
  idempotencyKey: string | null;
  ownerId: string | null;
  outcomeNote: string | null;
  createdAt: string;
  updatedAt: string;
  submittedAt: string | null;
  cancelledAt: string | null;
};

export type QuoteRecord = {
  id: string;
  requestId: string;
  version: number;
  totalMinor: number;
  currency: string;
  inclusions: string;
  travel: string;
  deliveryDate: string;
  usageTerms: string;
  expiresAt: string | null;
  recordedById: string | null;
  invalidatedAt: string | null;
  createdAt: string;
};

export type ReplyRecord = {
  id: string;
  requestId: string;
  version: number;
  responderLabel: string;
  provenance: string;
  responseStatus: "QUOTED" | "DECLINED" | "QUESTION";
  quoteId: string | null;
  recordedById: string | null;
  createdAt: string;
};

export type ShortlistRecord = {
  id: string;
  requestId: string;
  providerId: string | null;
  label: string;
  reason: string;
  selectedById: string;
  createdAt: string;
};

export type FlowFailure = { ok: false; error: string; issues?: BriefIssue[] };
export type FlowOk<T> = { ok: true } & T;

function fail(error: string, issues?: BriefIssue[]): FlowFailure {
  return { ok: false, error, issues };
}

export function blankBrief(): StructuredBrief {
  return parseBrief({}, new Date("2027-01-01T00:00:00Z")).brief;
}

export function createDraft(input: {
  id: string;
  marketSlug: string;
  tokenHash: string;
  brief: StructuredBrief;
  startUtc: string | null;
  endUtc: string | null;
  now: string;
}): PilotRequestRecord {
  return {
    id: input.id,
    marketSlug: input.marketSlug,
    buyerId: null,
    draftTokenHash: input.tokenHash,
    status: "DRAFT",
    version: 1,
    brief: input.brief,
    startUtc: input.startUtc,
    endUtc: input.endUtc,
    shareApproval: "PENDING",
    shareApprovedAt: null,
    approvedVersion: null,
    idempotencyKey: null,
    ownerId: null,
    outcomeNote: null,
    createdAt: input.now,
    updatedAt: input.now,
    submittedAt: null,
    cancelledAt: null,
  };
}

export function upsertDraft(
  requests: PilotRequestRecord[],
  input: {
    id: string;
    marketSlug: string;
    tokenHash: string;
    fields: BriefInput;
    now: Date;
  }
): { requests: PilotRequestRecord[]; request: PilotRequestRecord; issues: BriefIssue[] } {
  const parsed = parseBrief(input.fields, input.now);
  const nowIso = input.now.toISOString();
  const existing = requests.find((request) => request.draftTokenHash === input.tokenHash);
  if (!existing) {
    const created = createDraft({
      id: input.id,
      marketSlug: input.marketSlug,
      tokenHash: input.tokenHash,
      brief: parsed.brief,
      startUtc: parsed.startUtc,
      endUtc: parsed.endUtc,
      now: nowIso,
    });
    return { requests: [...requests, created], request: created, issues: parsed.issues };
  }
  const edited = applyBrief(existing, parsed.brief, parsed.startUtc, parsed.endUtc, nowIso);
  return {
    requests: requests.map((request) => (request.id === existing.id ? edited.request : request)),
    request: edited.request,
    issues: parsed.issues,
  };
}

export function applyBrief(
  request: PilotRequestRecord,
  brief: StructuredBrief,
  startUtc: string | null,
  endUtc: string | null,
  now: string
): { request: PilotRequestRecord; material: boolean; invalidated: boolean; rejected: boolean } {
  if (isTerminal(request.status) || request.status === "BOOKED") {
    return { request, material: false, invalidated: false, rejected: true };
  }
  const material = isMaterialChange(request.brief, brief);
  if (!material) {
    return {
      request: {
        ...request,
        brief,
        startUtc,
        endUtc,
        updatedAt: now,
      },
      material: false,
      invalidated: false,
      rejected: false,
    };
  }
  const nextStatus: PilotStatus =
    request.status === "DRAFT" || request.status === "NO_MATCH" ? request.status : "SUBMITTED";
  return {
    request: {
      ...request,
      brief,
      startUtc,
      endUtc,
      version: request.version + 1,
      status: canTransition(request.status, nextStatus) || request.status === nextStatus ? nextStatus : request.status,
      shareApproval: "PENDING",
      shareApprovedAt: null,
      updatedAt: now,
    },
    material: true,
    invalidated: true,
    rejected: false,
  };
}

export function invalidateActiveQuotes(quotes: QuoteRecord[], requestId: string, now: string): QuoteRecord[] {
  return quotes.map((quote) =>
    quote.requestId === requestId && quote.invalidatedAt == null ? { ...quote, invalidatedAt: now } : quote
  );
}

export function attachBuyer(request: PilotRequestRecord, buyerId: string, now: string): PilotRequestRecord {
  if (request.buyerId && request.buyerId !== buyerId) return request;
  return { ...request, buyerId, updatedAt: now };
}

export function submitRequest(input: {
  request: PilotRequestRecord;
  actor: Actor;
  idempotencyKey: string;
  shareApproved: boolean;
  offer: { flagEnabled: boolean; marketEnabled: boolean; queueStaffed: boolean };
  recentSubmitCount: number;
  now: string;
}): FlowOk<{ request: PilotRequestRecord; duplicate: boolean }> | FlowFailure {
  const { request, actor } = input;
  if (!canServiceExistingRequest()) return fail("This request can no longer be updated.");
  if (request.buyerId && request.buyerId !== actor.id) return fail("You cannot submit someone else's request.");
  if (isStaff(actor)) return fail("Staff cannot submit a buyer request.");
  const sameApprovedVersion =
    request.status === "SUBMITTED" &&
    request.shareApproval === "APPROVED" &&
    request.approvedVersion === request.version;
  if (sameApprovedVersion && (request.idempotencyKey === input.idempotencyKey || request.idempotencyKey != null)) {
    return { ok: true, request, duplicate: true };
  }
  if (!canAcceptNewSubmit(input.offer)) {
    return fail("This queue is not open. Your brief is saved and you can copy it. Nothing was sent.");
  }
  if (!actor.emailVerified) {
    return fail("Confirm your email before submitting. Your brief is saved.");
  }
  if (!input.shareApproved) {
    return fail(`Approve sharing with up to ${SHARE_MAX} photographers before submitting. Nothing is posted publicly.`);
  }
  const parsed = parseBrief(briefInputFromStructured(request.brief), new Date(input.now));
  const blocked = blockingIssues(parsed.issues);
  if (blocked.length > 0) {
    return fail("Add the missing details before submitting. We do not guess them.", blocked);
  }
  if (isSubmitRateLimited(input.recentSubmitCount)) {
    return fail("Too many submissions in the last hour. The brief is saved. Try again later.");
  }
  if (request.status !== "SUBMITTED" && request.status !== "DRAFT" && request.status !== "NO_MATCH") {
    if (!canTransition(request.status, "SUBMITTED")) return fail("This request cannot be submitted again.");
  }
  if (request.status !== "DRAFT" && request.status !== "NO_MATCH" && request.status !== "SUBMITTED") {
    return fail("This request cannot be submitted from its current status.");
  }
  return {
    ok: true,
    duplicate: false,
    request: {
      ...request,
      buyerId: actor.id,
      status: "SUBMITTED",
      shareApproval: "APPROVED",
      approvedVersion: request.version,
      shareApprovedAt: input.now,
      idempotencyKey: input.idempotencyKey,
      submittedAt: request.submittedAt ?? input.now,
      outcomeNote: request.status === "NO_MATCH" ? null : request.outcomeNote,
      updatedAt: input.now,
    },
  };
}

export function cancelRequest(
  request: PilotRequestRecord,
  actor: Actor,
  now: string
): FlowOk<{ request: PilotRequestRecord }> | FlowFailure {
  if (!canServiceExistingRequest()) return fail("This request can no longer be updated.");
  if (!actor.emailVerified && actor.role !== "ADMIN") {
    return fail("Confirm your email before cancelling.");
  }
  const allowed = actor.role === "ADMIN" || actor.id === request.buyerId;
  if (!allowed) return fail("You cannot cancel this request.");
  if (isTerminal(request.status)) return fail("This request is already closed.");
  if (!canTransition(request.status, "CANCELLED")) return fail("This request cannot be cancelled.");
  return {
    ok: true,
    request: { ...request, status: "CANCELLED", cancelledAt: now, updatedAt: now },
  };
}

export function claimRequest(
  request: PilotRequestRecord,
  actor: Actor,
  now: string
): FlowOk<{ request: PilotRequestRecord }> | FlowFailure {
  if (!isStaff(actor)) return fail("Only staff can take a request.");
  if (request.status !== "SUBMITTED" && request.status !== "REVIEWING") {
    return fail("Only a submitted request can be claimed.");
  }
  return {
    ok: true,
    request: {
      ...request,
      ownerId: actor.id,
      status: request.status === "SUBMITTED" ? "REVIEWING" : request.status,
      updatedAt: now,
    },
  };
}

export function addShortlist(
  existing: ShortlistRecord[],
  input: {
    id: string;
    request: PilotRequestRecord;
    actor: Actor;
    label: string;
    reason: string;
    providerId: string | null;
    now: string;
  }
): FlowOk<{ entries: ShortlistRecord[] }> | FlowFailure {
  if (!isStaff(input.actor)) return fail("Only staff can shortlist.");
  const label = input.label.trim();
  const reason = input.reason.trim();
  if (!label || !reason) return fail("A shortlist entry needs a name and a reason.");
  const mine = existing.filter((entry) => entry.requestId === input.request.id);
  if (mine.length >= SHARE_MAX) {
    return fail(`You can shortlist up to ${SHARE_MAX} photographers for this request.`);
  }
  return {
    ok: true,
    entries: [
      ...existing,
      {
        id: input.id,
        requestId: input.request.id,
        providerId: input.providerId,
        label,
        reason,
        selectedById: input.actor.id,
        createdAt: input.now,
      },
    ],
  };
}

export function recordReply(input: {
  request: PilotRequestRecord;
  quotes: QuoteRecord[];
  actor: Actor;
  replyId: string;
  quoteId: string;
  responderLabel: string;
  provenance: string;
  responseStatus: ReplyRecord["responseStatus"];
  totalMinor: number | null;
  currency: string | null;
  inclusions: string;
  travel: string;
  deliveryDate: string;
  usageTerms: string;
  expiresAt: string | null;
  now: string;
}): FlowOk<{ request: PilotRequestRecord; reply: ReplyRecord; quote: QuoteRecord | null }> | FlowFailure {
  if (!isStaff(input.actor)) return fail("Only staff can record a reply.");
  if (input.request.shareApproval !== "APPROVED" || input.request.approvedVersion !== input.request.version) {
    return fail("The buyer has not approved this version. Do not record a quote against it.");
  }
  const label = input.responderLabel.trim();
  const provenance = input.provenance.trim();
  if (!label || !provenance) {
    return fail("Record who replied and how you heard it. Do not invent a reply.");
  }
  let quote: QuoteRecord | null = null;
  let next = input.request;
  if (input.responseStatus === "QUOTED") {
    if (input.totalMinor == null || input.totalMinor < 1 || !input.currency) {
      return fail("A quote needs a total and a currency.");
    }
    if (!input.inclusions.trim() || !input.usageTerms.trim() || !input.deliveryDate.trim()) {
      return fail("A quote needs inclusions, a delivery date, and usage terms.");
    }
    if (!canTransition(input.request.status, "QUOTED") && input.request.status !== "QUOTED") {
      return fail("This request is not ready for a quote.");
    }
    quote = {
      id: input.quoteId,
      requestId: input.request.id,
      version: input.request.version,
      totalMinor: input.totalMinor,
      currency: input.currency,
      inclusions: input.inclusions.trim(),
      travel: input.travel.trim(),
      deliveryDate: input.deliveryDate.trim(),
      usageTerms: input.usageTerms.trim(),
      expiresAt: input.expiresAt,
      recordedById: input.actor.id,
      invalidatedAt: null,
      createdAt: input.now,
    };
    next = { ...input.request, status: "QUOTED", updatedAt: input.now };
  }
  const reply: ReplyRecord = {
    id: input.replyId,
    requestId: input.request.id,
    version: input.request.version,
    responderLabel: label,
    provenance,
    responseStatus: input.responseStatus,
    quoteId: quote?.id ?? null,
    recordedById: input.actor.id,
    createdAt: input.now,
  };
  return { ok: true, request: next, reply, quote };
}

export function markNoMatch(
  request: PilotRequestRecord,
  actor: Actor,
  note: string,
  now: string
): FlowOk<{ request: PilotRequestRecord }> | FlowFailure {
  if (!isStaff(actor)) return fail("Only staff can close a request as no match.");
  const reason = note.trim();
  if (!reason) return fail("Say why nobody fitted. The buyer will see the next step, not a wider search.");
  if (!canTransition(request.status, "NO_MATCH")) return fail("This request cannot be closed as no match.");
  return {
    ok: true,
    request: {
      ...request,
      status: "NO_MATCH",
      outcomeNote: reason,
      brief: request.brief,
      updatedAt: now,
    },
  };
}

export function submitAudit(request: PilotRequestRecord): Record<string, string | number | boolean | null> {
  return auditPayload(request.brief, {
    status: request.status,
    version: request.version,
    shareApproval: request.shareApproval,
  });
}
