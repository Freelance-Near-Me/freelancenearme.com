import { formatMinorUnits, isIsoCurrency, parseMinorUnits } from "./money";
import { formatUtcStamp, isValidTimeZone, localDateIso, zonedTimeToUtc } from "./time";

export const PILOT_CATEGORY = "event-photography";
export const SHARE_MAX = 3;
export const SAMPLE_PLACEHOLDER =
  "We need photos of a 120-person product launch on 18 March 2027, from 18:00 to 21:00 local time. Budget up to 1,200 EUR, or send quotes. Ten edited photos the next morning.";

export type BriefIssue = {
  field: string;
  code: "missing" | "conflict" | "invalid";
  message: string;
  blocking: boolean;
};

export type BriefInput = {
  rawInput?: string | null;
  city?: string | null;
  countryCode?: string | null;
  approximateArea?: string | null;
  eventDate?: string | null;
  startLocal?: string | null;
  endLocal?: string | null;
  timezone?: string | null;
  eventType?: string | null;
  deliverables?: string | null;
  turnaround?: string | null;
  usage?: string | null;
  budget?: string | null;
  currency?: string | null;
  requestQuotes?: boolean | null;
  travelRadiusKm?: string | null;
  venuePrivate?: string | null;
  contactPrivate?: string | null;
};

export type StructuredBrief = {
  rawInput: string;
  city: string;
  countryCode: string | null;
  approximateArea: string;
  eventDate: string | null;
  startLocal: string | null;
  endLocal: string | null;
  timezone: string | null;
  eventType: string;
  deliverables: string;
  turnaround: string;
  usage: string;
  budgetMinor: number | null;
  currency: string | null;
  requestQuotes: boolean;
  travelRadiusKm: number | null;
  venuePrivate: string;
  contactPrivate: string;
};

export type ProviderBrief = Omit<StructuredBrief, "venuePrivate" | "contactPrivate"> & {
  rawInput: string;
  startUtc: string | null;
  endUtc: string | null;
};

const LIMITS: Record<string, number> = {
  rawInput: 4000,
  city: 120,
  approximateArea: 160,
  eventType: 160,
  deliverables: 2000,
  turnaround: 200,
  usage: 500,
  venuePrivate: 500,
  contactPrivate: 500,
};

function clean(value: string | null | undefined, max: number): string {
  return (value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

function cleanMultiline(value: string | null | undefined, max: number): string {
  return (value ?? "").replace(/\r\n/g, "\n").trim().slice(0, max);
}

export function redactContacts(text: string): string {
  const email = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
  const phone = /\+\d{1,3}(?:[\s()-]*\d{2,6}){1,4}/g;
  return text.replace(email, "[contact removed]").replace(phone, "[contact removed]");
}

export function emptyBriefInput(): BriefInput {
  return {
    rawInput: "",
    city: "",
    countryCode: "",
    approximateArea: "",
    eventDate: "",
    startLocal: "",
    endLocal: "",
    timezone: "",
    eventType: "",
    deliverables: "",
    turnaround: "",
    usage: "",
    budget: "",
    currency: "",
    requestQuotes: false,
    travelRadiusKm: "",
    venuePrivate: "",
    contactPrivate: "",
  };
}

export function briefInputFromStructured(brief: StructuredBrief): BriefInput {
  return {
    rawInput: brief.rawInput,
    city: brief.city,
    countryCode: brief.countryCode ?? "",
    approximateArea: brief.approximateArea,
    eventDate: brief.eventDate ?? "",
    startLocal: brief.startLocal ?? "",
    endLocal: brief.endLocal ?? "",
    timezone: brief.timezone ?? "",
    eventType: brief.eventType,
    deliverables: brief.deliverables,
    turnaround: brief.turnaround,
    usage: brief.usage,
    budget:
      brief.budgetMinor == null || !brief.currency
        ? ""
        : formatMinorPlain(brief.budgetMinor, brief.currency),
    currency: brief.currency ?? "",
    requestQuotes: brief.requestQuotes,
    travelRadiusKm: brief.travelRadiusKm == null ? "" : String(brief.travelRadiusKm),
    venuePrivate: brief.venuePrivate,
    contactPrivate: brief.contactPrivate,
  };
}

function formatMinorPlain(minor: number, currency: string): string {
  const formatted = formatMinorUnits(minor, currency);
  const digits = formatted.replace(/[^\d.,]/g, "");
  return digits || String(minor);
}

export function parseBrief(
  input: BriefInput,
  now: Date
): {
  brief: StructuredBrief;
  issues: BriefIssue[];
  startUtc: string | null;
  endUtc: string | null;
} {
  const issues: BriefIssue[] = [];
  const brief: StructuredBrief = {
    rawInput: cleanMultiline(input.rawInput, LIMITS.rawInput),
    city: clean(input.city, LIMITS.city),
    countryCode: null,
    approximateArea: clean(input.approximateArea, LIMITS.approximateArea),
    eventDate: null,
    startLocal: null,
    endLocal: null,
    timezone: null,
    eventType: clean(input.eventType, LIMITS.eventType),
    deliverables: cleanMultiline(input.deliverables, LIMITS.deliverables),
    turnaround: clean(input.turnaround, LIMITS.turnaround),
    usage: clean(input.usage, LIMITS.usage),
    budgetMinor: null,
    currency: null,
    requestQuotes: Boolean(input.requestQuotes),
    travelRadiusKm: null,
    venuePrivate: cleanMultiline(input.venuePrivate, LIMITS.venuePrivate),
    contactPrivate: cleanMultiline(input.contactPrivate, LIMITS.contactPrivate),
  };

  const country = clean(input.countryCode, 2).toUpperCase();
  if (country) {
    if (/^[A-Z]{2}$/.test(country)) brief.countryCode = country;
    else issues.push(issue("countryCode", "invalid", "Use a two-letter country code, such as GB or JP.", true));
  }

  const timezone = (input.timezone ?? "").trim();
  if (!timezone) {
    issues.push(issue("timezone", "missing", "Add the timezone of the event city.", true));
  } else if (!isValidTimeZone(timezone)) {
    issues.push(issue("timezone", "invalid", "That timezone is not a recognised IANA name, such as Europe/Paris.", true));
  } else {
    brief.timezone = timezone;
  }

  const eventDate = (input.eventDate ?? "").trim();
  if (!eventDate) {
    issues.push(issue("eventDate", "missing", "Add the event date.", true));
  } else if (!isRealDate(eventDate)) {
    issues.push(issue("eventDate", "invalid", "Use a real date.", true));
  } else {
    brief.eventDate = eventDate;
  }

  brief.startLocal = readTime(input.startLocal, "startLocal", "Add the local start time.", issues);
  brief.endLocal = readTime(input.endLocal, "endLocal", "Add the local end time.", issues);

  if (!brief.city) issues.push(issue("city", "missing", "Add the city where the event happens.", true));
  if (!brief.approximateArea) {
    issues.push(issue("approximateArea", "missing", "Add the area of the city, without the exact venue.", true));
  }
  if (!brief.eventType) issues.push(issue("eventType", "missing", "Add the type of event.", true));
  if (!brief.deliverables) issues.push(issue("deliverables", "missing", "Describe the photos you need.", true));
  if (!brief.turnaround) issues.push(issue("turnaround", "missing", "Say when you need the photos delivered.", true));
  if (!brief.usage) issues.push(issue("usage", "missing", "Say how the photos will be used.", true));

  const currency = clean(input.currency, 3).toUpperCase();
  const budgetRaw = (input.budget ?? "").trim();
  if (brief.requestQuotes && !budgetRaw) {
    brief.currency = currency && isIsoCurrency(currency) ? currency : null;
  } else if (!budgetRaw && !brief.requestQuotes) {
    issues.push(issue("budget", "missing", "Add a maximum budget or ask for quotes.", true));
  } else if (budgetRaw) {
    if (!currency || !isIsoCurrency(currency)) {
      issues.push(issue("currency", "missing", "Choose the currency for the budget. It is not assumed.", true));
    } else {
      const minor = parseMinorUnits(budgetRaw, currency);
      if (minor == null) {
        issues.push(issue("budget", "invalid", "Enter the budget as a number in that currency.", true));
      } else if (minor === 0) {
        issues.push(issue("budget", "invalid", "A budget of zero is not a maximum. Ask for quotes instead.", true));
      } else {
        brief.budgetMinor = minor;
        brief.currency = currency;
      }
    }
  }

  const radiusRaw = (input.travelRadiusKm ?? "").trim();
  if (radiusRaw) {
    if (!/^\d+$/.test(radiusRaw)) {
      issues.push(issue("travelRadiusKm", "invalid", "Enter the travel radius as whole kilometres.", true));
    } else {
      const radius = Number(radiusRaw);
      if (radius < 1 || radius > 500) {
        issues.push(issue("travelRadiusKm", "invalid", "Use a travel radius between 1 and 500 kilometres.", true));
      } else {
        brief.travelRadiusKm = radius;
      }
    }
  }

  let startUtc: string | null = null;
  let endUtc: string | null = null;
  if (brief.eventDate && brief.startLocal && brief.endLocal && brief.timezone) {
    const start = zonedTimeToUtc(brief.eventDate, brief.startLocal, brief.timezone);
    const end = zonedTimeToUtc(brief.eventDate, brief.endLocal, brief.timezone);
    if (!start || !end) {
      issues.push(
        issue(
          "startLocal",
          "conflict",
          "That local time does not exist in this timezone. Check the daylight-saving change.",
          true
        )
      );
    } else if (end.getTime() <= start.getTime()) {
      issues.push(
        issue(
          "endLocal",
          "conflict",
          "The end time is not after the start. If the event crosses midnight, split it or name an end time on the same local day.",
          true
        )
      );
    } else {
      startUtc = start.toISOString();
      endUtc = end.toISOString();
      if (start.getTime() < now.getTime()) {
        issues.push(issue("eventDate", "conflict", "That start time is already in the past in the event timezone.", true));
      }
    }
    const today = localDateIso(brief.timezone, now);
    if (today && brief.eventDate < today && !issues.some((item) => item.field === "eventDate" && item.code === "conflict")) {
      issues.push(issue("eventDate", "conflict", "That date is already in the past in the event timezone.", true));
    }
  }

  return { brief, issues, startUtc, endUtc };
}

function readTime(
  value: string | null | undefined,
  field: string,
  missing: string,
  issues: BriefIssue[]
): string | null {
  const time = (value ?? "").trim();
  if (!time) {
    issues.push(issue(field, "missing", missing, true));
    return null;
  }
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    issues.push(issue(field, "invalid", "Use 24-hour time, such as 18:00.", true));
    return null;
  }
  return time;
}

function isRealDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function issue(field: string, code: BriefIssue["code"], message: string, blocking: boolean): BriefIssue {
  return { field, code, message, blocking };
}

export function blockingIssues(issues: BriefIssue[]): BriefIssue[] {
  return issues.filter((item) => item.blocking);
}

export type MaterialSnapshot = {
  rawInput: string;
  city: string;
  countryCode: string | null;
  approximateArea: string;
  eventDate: string | null;
  startLocal: string | null;
  endLocal: string | null;
  timezone: string | null;
  eventType: string;
  deliverables: string;
  turnaround: string;
  usage: string;
  budgetMinor: number | null;
  currency: string | null;
  requestQuotes: boolean;
  travelRadiusKm: number | null;
};

export function materialSnapshot(brief: StructuredBrief): MaterialSnapshot {
  return {
    rawInput: redactContacts(brief.rawInput),
    city: brief.city,
    countryCode: brief.countryCode,
    approximateArea: brief.approximateArea,
    eventDate: brief.eventDate,
    startLocal: brief.startLocal,
    endLocal: brief.endLocal,
    timezone: brief.timezone,
    eventType: brief.eventType,
    deliverables: brief.deliverables,
    turnaround: brief.turnaround,
    usage: brief.usage,
    budgetMinor: brief.budgetMinor,
    currency: brief.currency,
    requestQuotes: brief.requestQuotes,
    travelRadiusKm: brief.travelRadiusKm,
  };
}

export function isMaterialChange(before: StructuredBrief, after: StructuredBrief): boolean {
  return JSON.stringify(materialSnapshot(before)) !== JSON.stringify(materialSnapshot(after));
}

export function providerBrief(brief: StructuredBrief, startUtc: string | null, endUtc: string | null): ProviderBrief {
  return {
    rawInput: redactContacts(brief.rawInput),
    city: brief.city,
    countryCode: brief.countryCode,
    approximateArea: brief.approximateArea,
    eventDate: brief.eventDate,
    startLocal: brief.startLocal,
    endLocal: brief.endLocal,
    timezone: brief.timezone,
    eventType: brief.eventType,
    deliverables: brief.deliverables,
    turnaround: brief.turnaround,
    usage: brief.usage,
    budgetMinor: brief.budgetMinor,
    currency: brief.currency,
    requestQuotes: brief.requestQuotes,
    travelRadiusKm: brief.travelRadiusKm,
    startUtc,
    endUtc,
  };
}

export function formatProviderBrief(visible: ProviderBrief): string {
  const lines = [
    "Event photography brief",
    `City: ${visible.city || "—"}`,
    `Area: ${visible.approximateArea || "—"}`,
    visible.countryCode ? `Country code: ${visible.countryCode}` : null,
    `Date: ${visible.eventDate || "—"}`,
    `Local time: ${visible.startLocal || "—"} to ${visible.endLocal || "—"} (${visible.timezone || "timezone not set"})`,
    visible.startUtc ? `Start (UTC): ${formatUtcStamp(new Date(visible.startUtc))}` : null,
    visible.endUtc ? `End (UTC): ${formatUtcStamp(new Date(visible.endUtc))}` : null,
    `Event: ${visible.eventType || "—"}`,
    `Deliverables: ${visible.deliverables || "—"}`,
    `Turnaround: ${visible.turnaround || "—"}`,
    `Usage: ${visible.usage || "—"}`,
    budgetLine(visible),
    visible.travelRadiusKm ? `Travel radius: ${visible.travelRadiusKm} km` : "Travel radius: not set",
    "",
    "Notes from the buyer:",
    visible.rawInput || "—",
    "",
    "Exact venue and personal contact details are not included.",
  ];
  return lines.filter((line) => line !== null).join("\n");
}

function budgetLine(visible: ProviderBrief): string {
  if (visible.budgetMinor != null && visible.currency) {
    const amount = formatMinorUnits(visible.budgetMinor, visible.currency);
    return visible.requestQuotes ? `Budget ceiling: ${amount}. Quotes also requested.` : `Budget ceiling: ${amount}.`;
  }
  if (visible.requestQuotes) return "Budget: quotes requested. No ceiling was set.";
  return "Budget: not set.";
}

export function invitationPreview(visible: ProviderBrief): string {
  return [
    "Invitation preview. This is not an email and nothing is sent.",
    "",
    `A buyer is looking for an event photographer in ${visible.city || "a city they still need to name"}.`,
    formatProviderBrief(visible),
    "",
    `At most ${SHARE_MAX} photographers can be invited, and only after the buyer approves this version.`,
  ].join("\n");
}

export const SAMPLE_BRIEF = [
  "Sample brief. This is not a real request, not a booking, and not a person on Freelance Near Me.",
  "",
  "City: The city where the event happens",
  "Area: A neighbourhood, not a street address",
  "Date: A future date",
  "Local time: 18:00 to 21:00 (the timezone of that city)",
  "Event: Product launch",
  "Deliverables: Edited photos the buyer will describe",
  "Turnaround: Named by the buyer",
  "Usage: Named by the buyer",
  "Budget: An amount in a currency the buyer chooses, or a request for quotes",
  "",
  "Use the form to write your own. We do not fill this in for you.",
].join("\n");

export function zeroSupplyNextStep(queueStaffed: boolean): { title: string; body: string } {
  if (!queueStaffed) {
    return {
      title: "Nobody is staffing photography requests right now.",
      body: "This brief will not be sent. Copy it and keep it. We will not invent a photographer, a price, or a wider search.",
    };
  }
  return {
    title: "No photographer has confirmed they can cover this date.",
    body: "Availability is unknown until someone replies. Your brief is ready to copy. If you submit it, a person will read this version only. We will not add cities, dates, or radius you did not set. You can change the date or the travel radius and send that new version.",
  };
}

export function auditPayload(brief: StructuredBrief, extra: Record<string, string | number | boolean | null>): Record<string, string | number | boolean | null> {
  return {
    city: brief.city || null,
    eventDate: brief.eventDate,
    timezone: brief.timezone,
    currency: brief.currency,
    requestQuotes: brief.requestQuotes,
    ...extra,
  };
}
