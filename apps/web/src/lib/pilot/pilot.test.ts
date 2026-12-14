import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { canReadRequest, filterQueue, isSubmitRateLimited } from "./access";
import {
  SAMPLE_BRIEF,
  blockingIssues,
  formatProviderBrief,
  parseBrief,
  providerBrief,
  zeroSupplyNextStep,
  type BriefInput,
} from "./brief";
import {
  addShortlist,
  applyBrief,
  cancelRequest,
  invalidateActiveQuotes,
  markNoMatch,
  recordReply,
  submitRequest,
  upsertDraft,
  type QuoteRecord,
} from "./flow";
import { parseMinorUnits } from "./money";
import { canAcceptNewSubmit, canServiceExistingRequest, isPilotFlagEnabled, isPublicOfferOpen } from "./offer";
import { deliverOutbox } from "./outbox";
import { localDateIso, zonedTimeToUtc } from "./time";

const NOW = new Date("2026-12-14T12:00:00.000Z");
const NOW_ISO = NOW.toISOString();

const OPEN = { flagEnabled: true, marketEnabled: true, queueStaffed: true };
const CLOSED = { flagEnabled: false, marketEnabled: true, queueStaffed: true };

function fields(overrides: Partial<BriefInput> = {}): BriefInput {
  return {
    rawInput: "We need photos of a 120-person product launch downtown on 18 March 2027 from 18:00 to 21:00.",
    city: "Lisbon",
    countryCode: "PT",
    approximateArea: "downtown",
    eventDate: "2027-03-18",
    startLocal: "18:00",
    endLocal: "21:00",
    timezone: "Europe/Lisbon",
    eventType: "Product launch",
    deliverables: "Ten edited photos",
    turnaround: "Next morning",
    usage: "Website and social posts for one year",
    budget: "1200",
    currency: "EUR",
    requestQuotes: false,
    travelRadiusKm: "25",
    venuePrivate: "Warehouse 4, the dock",
    contactPrivate: "buyer@example.com, +351 210 000 000",
    ...overrides,
  };
}

const buyer = { id: "buyer_a", role: "CLIENT" as const, emailVerified: true };
const otherBuyer = { id: "buyer_b", role: "CLIENT" as const, emailVerified: true };
const staff = { id: "staff_1", role: "ADMIN" as const, emailVerified: true };

describe("pilot offer flag", () => {
  it("stays off unless the server flag is exactly true", () => {
    assert.equal(isPilotFlagEnabled({}), false);
    assert.equal(isPilotFlagEnabled({ PILOT_ENABLED: "false" }), false);
    assert.equal(isPilotFlagEnabled({ PILOT_ENABLED: "1" }), false);
    assert.equal(isPilotFlagEnabled({ PILOT_ENABLED: "true" }), true);
  });

  it("shows the public offer only when the flag, market, and staffed queue are all on", () => {
    assert.equal(isPublicOfferOpen(OPEN), true);
    assert.equal(isPublicOfferOpen({ ...OPEN, queueStaffed: false }), false);
    assert.equal(isPublicOfferOpen(CLOSED), false);
    assert.equal(canAcceptNewSubmit(CLOSED), false);
    assert.equal(canServiceExistingRequest(), true);
  });
});

describe("worldwide brief", () => {
  it("keeps the currency the buyer chose and stores minor units", () => {
    const eur = parseBrief(fields(), NOW);
    assert.equal(eur.brief.budgetMinor, 120000);
    assert.equal(eur.brief.currency, "EUR");
    assert.equal(blockingIssues(eur.issues).length, 0);
    assert.equal(parseMinorUnits("1200", "JPY"), 1200);
    const yen = parseBrief(fields({ budget: "1200", currency: "JPY" }), NOW);
    assert.equal(yen.brief.budgetMinor, 1200);
    assert.equal(yen.brief.currency, "JPY");
  });

  it("does not assume a currency when the buyer asks for quotes", () => {
    const parsed = parseBrief(fields({ budget: "", currency: "", requestQuotes: true }), NOW);
    assert.equal(parsed.brief.requestQuotes, true);
    assert.equal(parsed.brief.budgetMinor, null);
    assert.equal(parsed.brief.currency, null);
    assert.equal(blockingIssues(parsed.issues).length, 0);
  });

  it("flags a missing city, a time conflict, and a date that is already past in that timezone", () => {
    const missing = parseBrief(fields({ city: "" }), NOW);
    assert.ok(missing.issues.some((issue) => issue.field === "city" && issue.blocking));

    const conflict = parseBrief(fields({ startLocal: "22:00", endLocal: "01:00" }), NOW);
    assert.ok(conflict.issues.some((issue) => issue.field === "endLocal" && issue.code === "conflict"));

    const past = parseBrief(fields({ eventDate: "2026-12-01" }), NOW);
    assert.ok(past.issues.some((issue) => issue.field === "eventDate" && issue.code === "conflict"));
  });

  it("resolves the same civil time to different UTC instants", () => {
    const lisbon = zonedTimeToUtc("2027-03-18", "18:00", "Europe/Lisbon");
    const auckland = zonedTimeToUtc("2026-12-14", "18:00", "Pacific/Auckland");
    assert.equal(lisbon?.toISOString(), "2027-03-18T18:00:00.000Z");
    assert.equal(auckland?.toISOString(), "2026-12-14T05:00:00.000Z");

    const boundary = new Date("2026-12-14T20:00:00.000Z");
    assert.equal(localDateIso("Pacific/Auckland", boundary), "2026-12-15");
    assert.equal(localDateIso("America/Los_Angeles", boundary), "2026-12-14");
  });

  it("removes contact details from the version photographers would see", () => {
    const parsed = parseBrief(
      fields({
        rawInput: "Email me at buyer@example.com or call +44 7700 900123. 120-person launch, budget 1,200.",
      }),
      NOW
    );
    const visible = providerBrief(parsed.brief, parsed.startUtc, parsed.endUtc);
    const text = formatProviderBrief(visible);
    assert.equal(text.includes("buyer@example.com"), false);
    assert.equal(text.includes("+44 7700 900123"), false);
    assert.equal(text.includes("Warehouse 4"), false);
    assert.equal(text.includes("120-person"), true);
    assert.equal(JSON.stringify(visible).includes("contactPrivate"), false);
  });

  it("uses a labelled sample instead of invented people when no permitted work exists", () => {
    assert.match(SAMPLE_BRIEF, /not a real request/i);
    assert.equal(/@/.test(SAMPLE_BRIEF), false);
    const step = zeroSupplyNextStep(true);
    assert.match(step.body, /will not add cities/i);
    assert.equal(/24 hours/i.test(step.body), false);
    const closed = zeroSupplyNextStep(false);
    assert.match(closed.body, /will not be sent/i);
  });
});

describe("buyer request flow", () => {
  it("creates, edits, refreshes, and submits one request even when submit is retried", () => {
    const created = upsertDraft([], {
      id: "req_1",
      marketSlug: "worldwide",
      tokenHash: "token-hash",
      fields: fields(),
      now: NOW,
    });
    const edited = upsertDraft(created.requests, {
      id: "req_should_not_be_used",
      marketSlug: "worldwide",
      tokenHash: "token-hash",
      fields: fields({ approximateArea: "riverside" }),
      now: NOW,
    });
    assert.equal(edited.requests.length, 1);
    assert.equal(edited.request.id, "req_1");
    assert.equal(edited.request.brief.approximateArea, "riverside");

    const refreshed = upsertDraft(edited.requests, {
      id: "req_other",
      marketSlug: "worldwide",
      tokenHash: "token-hash",
      fields: fields({ approximateArea: "riverside" }),
      now: NOW,
    });
    assert.equal(refreshed.requests.length, 1);
    assert.equal(refreshed.request.version, edited.request.version);

    const first = submitRequest({
      request: { ...refreshed.request, buyerId: buyer.id },
      actor: buyer,
      idempotencyKey: "submit-1",
      shareApproved: true,
      offer: OPEN,
      recentSubmitCount: 0,
      now: NOW_ISO,
    });
    assert.equal(first.ok, true);
    if (!first.ok) return;
    assert.equal(first.duplicate, false);
    assert.equal(first.request.status, "SUBMITTED");

    const retry = submitRequest({
      request: first.request,
      actor: buyer,
      idempotencyKey: "submit-1",
      shareApproved: true,
      offer: OPEN,
      recentSubmitCount: 1,
      now: NOW_ISO,
    });
    assert.equal(retry.ok, true);
    if (!retry.ok) return;
    assert.equal(retry.duplicate, true);
    assert.equal(retry.request.id, first.request.id);

    const queue = filterQueue(
      [{ status: first.request.status, city: first.request.brief.city, ownerId: first.request.ownerId }],
      {}
    );
    assert.equal(queue.length, 1);
    assert.equal(canReadRequest(staff, first.request), true);
    assert.equal(canReadRequest(buyer, first.request), true);
    assert.equal(canReadRequest(otherBuyer, first.request), false);
    assert.equal(canReadRequest(null, first.request), false);
  });

  it("blocks a new submit when the flag is off and still lets the buyer cancel", () => {
    const drafted = upsertDraft([], {
      id: "req_2",
      marketSlug: "worldwide",
      tokenHash: "hash-2",
      fields: fields(),
      now: NOW,
    });
    const blocked = submitRequest({
      request: { ...drafted.request, buyerId: buyer.id },
      actor: buyer,
      idempotencyKey: "submit-2",
      shareApproved: true,
      offer: CLOSED,
      recentSubmitCount: 0,
      now: NOW_ISO,
    });
    assert.equal(blocked.ok, false);
    if (blocked.ok) return;
    assert.match(blocked.error, /not open/i);

    const submitted = submitRequest({
      request: { ...drafted.request, buyerId: buyer.id },
      actor: buyer,
      idempotencyKey: "submit-2",
      shareApproved: true,
      offer: OPEN,
      recentSubmitCount: 0,
      now: NOW_ISO,
    });
    assert.equal(submitted.ok, true);
    if (!submitted.ok) return;
    const cancelled = cancelRequest(submitted.request, buyer, NOW_ISO);
    assert.equal(cancelled.ok, true);
    if (!cancelled.ok) return;
    assert.equal(cancelled.request.status, "CANCELLED");
    assert.equal(canReadRequest(buyer, cancelled.request), true);
  });

  it("requires a fresh approval after a material edit and invalidates quotes", () => {
    const drafted = upsertDraft([], {
      id: "req_3",
      marketSlug: "worldwide",
      tokenHash: "hash-3",
      fields: fields(),
      now: NOW,
    });
    const submitted = submitRequest({
      request: { ...drafted.request, buyerId: buyer.id },
      actor: buyer,
      idempotencyKey: "submit-3",
      shareApproved: true,
      offer: OPEN,
      recentSubmitCount: 0,
      now: NOW_ISO,
    });
    assert.equal(submitted.ok, true);
    if (!submitted.ok) return;

    const quoted = recordReply({
      request: submitted.request,
      quotes: [],
      actor: staff,
      replyId: "reply_1",
      quoteId: "quote_1",
      responderLabel: "Local photographer",
      provenance: "Phone call with the photographer on 14 Dec 2026",
      responseStatus: "QUOTED",
      totalMinor: 90000,
      currency: "EUR",
      inclusions: "Four hours and 20 edited photos",
      travel: "Included inside 25 km",
      deliveryDate: "2027-03-19",
      usageTerms: "Website for one year",
      expiresAt: "2027-03-01T00:00:00.000Z",
      now: NOW_ISO,
    });
    assert.equal(quoted.ok, true);
    if (!quoted.ok || !quoted.quote) return;

    const changed = parseBrief(fields({ city: "Porto", travelRadiusKm: "40" }), NOW);
    const edited = applyBrief(quoted.request, changed.brief, changed.startUtc, changed.endUtc, NOW_ISO);
    assert.equal(edited.material, true);
    assert.equal(edited.request.shareApproval, "PENDING");
    assert.equal(edited.request.brief.travelRadiusKm, 40);
    const quotes = invalidateActiveQuotes([quoted.quote], edited.request.id, NOW_ISO);
    assert.ok(quotes[0]?.invalidatedAt);

    const resubmit = submitRequest({
      request: { ...edited.request, buyerId: buyer.id },
      actor: buyer,
      idempotencyKey: "submit-3",
      shareApproved: true,
      offer: OPEN,
      recentSubmitCount: 1,
      now: NOW_ISO,
    });
    assert.equal(resubmit.ok, true);
    if (!resubmit.ok) return;
    assert.equal(resubmit.duplicate, false);
    assert.equal(resubmit.request.approvedVersion, edited.request.version);
  });

  it("refuses an unverified buyer, a missing share approval, and a rate limit", () => {
    const drafted = upsertDraft([], {
      id: "req_4",
      marketSlug: "worldwide",
      tokenHash: "hash-4",
      fields: fields(),
      now: NOW,
    }).request;
    const owned = { ...drafted, buyerId: buyer.id };
    const unverified = submitRequest({
      request: owned,
      actor: { ...buyer, emailVerified: false },
      idempotencyKey: "k",
      shareApproved: true,
      offer: OPEN,
      recentSubmitCount: 0,
      now: NOW_ISO,
    });
    assert.equal(unverified.ok, false);

    const unshared = submitRequest({
      request: owned,
      actor: buyer,
      idempotencyKey: "k",
      shareApproved: false,
      offer: OPEN,
      recentSubmitCount: 0,
      now: NOW_ISO,
    });
    assert.equal(unshared.ok, false);

    assert.equal(isSubmitRateLimited(5), true);
    const limited = submitRequest({
      request: owned,
      actor: buyer,
      idempotencyKey: "k",
      shareApproved: true,
      offer: OPEN,
      recentSubmitCount: 5,
      now: NOW_ISO,
    });
    assert.equal(limited.ok, false);
  });
});

describe("staff queue", () => {
  it("records a reply with provenance and does not widen a no-match", () => {
    const drafted = upsertDraft([], {
      id: "req_5",
      marketSlug: "worldwide",
      tokenHash: "hash-5",
      fields: fields(),
      now: NOW,
    });
    const submitted = submitRequest({
      request: { ...drafted.request, buyerId: buyer.id },
      actor: buyer,
      idempotencyKey: "submit-5",
      shareApproved: true,
      offer: OPEN,
      recentSubmitCount: 0,
      now: NOW_ISO,
    });
    assert.equal(submitted.ok, true);
    if (!submitted.ok) return;

    const missingProvenance = recordReply({
      request: submitted.request,
      quotes: [],
      actor: staff,
      replyId: "reply_x",
      quoteId: "quote_x",
      responderLabel: "Someone",
      provenance: " ",
      responseStatus: "DECLINED",
      totalMinor: null,
      currency: null,
      inclusions: "",
      travel: "",
      deliveryDate: "",
      usageTerms: "",
      expiresAt: null,
      now: NOW_ISO,
    });
    assert.equal(missingProvenance.ok, false);

    const closed = markNoMatch(submitted.request, staff, "No one covers this date.", NOW_ISO);
    assert.equal(closed.ok, true);
    if (!closed.ok) return;
    assert.equal(closed.request.status, "NO_MATCH");
    assert.equal(closed.request.brief.city, "Lisbon");
    assert.equal(closed.request.brief.travelRadiusKm, 25);
    assert.equal(closed.request.brief.eventDate, "2027-03-18");

    let entries: ReturnType<typeof addShortlist> = { ok: true, entries: [] };
    for (let index = 0; index < 4; index += 1) {
      if (!entries.ok) break;
      entries = addShortlist(entries.entries, {
        id: `short_${index}`,
        request: closed.request,
        actor: staff,
        label: `Photographer ${index}`,
        reason: "Portfolio includes a launch of a similar size.",
        providerId: null,
        now: NOW_ISO,
      });
    }
    assert.equal(entries.ok, false);
  });
});

describe("outbox", () => {
  it("records a sandbox intent and refuses live delivery", () => {
    const sandbox = deliverOutbox(
      { idempotencyKey: "invite-1", kind: "invitation", payload: { requestId: "req_1" } },
      "sandbox"
    );
    assert.equal(sandbox.ok, true);
    if (!sandbox.ok) return;
    assert.equal(sandbox.sent, false);
    assert.equal(sandbox.status, "SANDBOX_RECORDED");

    const live = deliverOutbox(
      { idempotencyKey: "invite-1", kind: "invitation", payload: { requestId: "req_1" } },
      "live"
    );
    assert.equal(live.ok, false);
    if (live.ok) return;
    assert.equal(live.sent, false);
  });
});

describe("quote shape", () => {
  it("builds an empty quote list type for a request with no replies", () => {
    const quotes: QuoteRecord[] = [];
    assert.equal(invalidateActiveQuotes(quotes, "req_1", NOW_ISO).length, 0);
  });
});
