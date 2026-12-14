"use client";

import { useActionState, useMemo, useState } from "react";
import { savePilotBriefAction } from "@/actions/pilot";
import { initialPilotActionState } from "@/lib/pilot/action-state";
import { inputClassName } from "@/components/ui/input";
import {
  SAMPLE_PLACEHOLDER,
  SHARE_MAX,
  blockingIssues,
  emptyBriefInput,
  formatProviderBrief,
  parseBrief,
  providerBrief,
  type BriefInput,
} from "@/lib/pilot/brief";

const TIMEZONES = [
  "Africa/Johannesburg",
  "Africa/Lagos",
  "America/Chicago",
  "America/Los_Angeles",
  "America/New_York",
  "America/Sao_Paulo",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Shanghai",
  "Asia/Tokyo",
  "Australia/Sydney",
  "Europe/Lisbon",
  "Europe/London",
  "Europe/Paris",
  "Pacific/Auckland",
  "UTC",
];

const CURRENCIES = ["EUR", "GBP", "USD", "CAD", "AUD", "NZD", "JPY", "INR", "BRL", "ZAR", "AED", "SGD", "CHF", "SEK", "MXN", "KRW"];

export function PilotBriefForm({
  initial,
  requestId,
  signedIn,
  emailVerified,
  offerOpen,
}: {
  initial?: BriefInput;
  requestId: string | null;
  signedIn: boolean;
  emailVerified: boolean;
  offerOpen: boolean;
}) {
  const [state, action, pending] = useActionState(savePilotBriefAction, initialPilotActionState);
  const [fields, setFields] = useState<BriefInput>(initial ?? emptyBriefInput());
  const [mode, setMode] = useState<"free" | "guided">("free");
  const [attempted, setAttempted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [idempotencyKey] = useState(() => {
    const key = `fnm-pilot-${requestId ?? "draft"}`;
    if (typeof window === "undefined") return key;
    const existing = window.sessionStorage.getItem(key);
    if (existing) return existing;
    const created = window.crypto.randomUUID();
    window.sessionStorage.setItem(key, created);
    return created;
  });

  const parsed = useMemo(() => parseBrief(fields, new Date()), [fields]);
  const visible = providerBrief(parsed.brief, parsed.startUtc, parsed.endUtc);
  const briefText = formatProviderBrief(visible);
  const blocked = blockingIssues(parsed.issues);
  const serverIssues = state?.issues ?? [];
  const showIssues = attempted || serverIssues.length > 0;

  function update<K extends keyof BriefInput>(key: K, value: BriefInput[K]) {
    setFields((current) => ({ ...current, [key]: value }));
    setCopied(false);
  }

  const intent = !signedIn ? "auth" : offerOpen && emailVerified ? "submit" : "save";
  const primaryLabel = !signedIn
    ? "Save and continue with email"
    : !offerOpen
      ? "Save brief"
      : !emailVerified
        ? "Save brief"
        : "Submit to the queue";

  async function copyBrief() {
    try {
      await navigator.clipboard.writeText(briefText);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const freeText = (
    <Field
      label="Describe the event in your own words"
      hint="This stays editable. We do not turn it into facts you did not write."
      error={errorFor(parsed.issues, "rawInput", showIssues)}
    >
      <textarea
        name="rawInput"
        value={fields.rawInput ?? ""}
        onChange={(event) => update("rawInput", event.target.value)}
        rows={5}
        placeholder={SAMPLE_PLACEHOLDER}
        className={inputClassName("min-h-32")}
      />
    </Field>
  );

  const guided = (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="City" name="city" value={fields.city ?? ""} onChange={(value) => update("city", value)} error={errorFor(parsed.issues, "city", showIssues)} autoComplete="address-level2" />
        <TextField label="Country code (optional)" name="countryCode" value={fields.countryCode ?? ""} onChange={(value) => update("countryCode", value)} error={errorFor(parsed.issues, "countryCode", showIssues)} placeholder="PT" maxLength={2} />
      </div>
      <TextField label="Area of the city" name="approximateArea" value={fields.approximateArea ?? ""} onChange={(value) => update("approximateArea", value)} error={errorFor(parsed.issues, "approximateArea", showIssues)} hint="A neighbourhood is enough. Leave the street address in the private section." />
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField label="Event date" name="eventDate" type="date" value={fields.eventDate ?? ""} onChange={(value) => update("eventDate", value)} error={errorFor(parsed.issues, "eventDate", showIssues)} />
        <TextField label="Local start" name="startLocal" type="time" value={fields.startLocal ?? ""} onChange={(value) => update("startLocal", value)} error={errorFor(parsed.issues, "startLocal", showIssues)} />
        <TextField label="Local end" name="endLocal" type="time" value={fields.endLocal ?? ""} onChange={(value) => update("endLocal", value)} error={errorFor(parsed.issues, "endLocal", showIssues)} />
      </div>
      <Field label="Timezone of the event" error={errorFor(parsed.issues, "timezone", showIssues)} hint="Use the IANA name for the city, such as Europe/Lisbon or Asia/Tokyo.">
        <input
          name="timezone"
          list="pilot-timezones"
          value={fields.timezone ?? ""}
          onChange={(event) => update("timezone", event.target.value)}
          className={inputClassName()}
          placeholder="Europe/London"
        />
        <datalist id="pilot-timezones">
          {TIMEZONES.map((zone) => (
            <option key={zone} value={zone} />
          ))}
        </datalist>
      </Field>
      <TextField label="Event type" name="eventType" value={fields.eventType ?? ""} onChange={(value) => update("eventType", value)} error={errorFor(parsed.issues, "eventType", showIssues)} />
      <Field label="Deliverables" error={errorFor(parsed.issues, "deliverables", showIssues)}>
        <textarea name="deliverables" value={fields.deliverables ?? ""} onChange={(event) => update("deliverables", event.target.value)} rows={3} className={inputClassName()} />
      </Field>
      <TextField label="Turnaround" name="turnaround" value={fields.turnaround ?? ""} onChange={(value) => update("turnaround", value)} error={errorFor(parsed.issues, "turnaround", showIssues)} placeholder="Next morning" />
      <TextField label="How the photos will be used" name="usage" value={fields.usage ?? ""} onChange={(value) => update("usage", value)} error={errorFor(parsed.issues, "usage", showIssues)} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Maximum budget" name="budget" inputMode="decimal" value={fields.budget ?? ""} onChange={(value) => update("budget", value)} error={errorFor(parsed.issues, "budget", showIssues)} hint="Leave blank if you only want quotes." />
        <Field label="Currency" error={errorFor(parsed.issues, "currency", showIssues)} hint="Required when you set a budget. Not assumed.">
          <input
            name="currency"
            list="pilot-currencies"
            value={fields.currency ?? ""}
            onChange={(event) => update("currency", event.target.value.toUpperCase())}
            className={inputClassName()}
            maxLength={3}
            placeholder="EUR"
          />
          <datalist id="pilot-currencies">
            {CURRENCIES.map((code) => (
              <option key={code} value={code} />
            ))}
          </datalist>
        </Field>
      </div>
      <label className="flex items-start gap-3 text-sm text-ink-900">
        <input
          type="checkbox"
          name="requestQuotes"
          checked={Boolean(fields.requestQuotes)}
          onChange={(event) => update("requestQuotes", event.target.checked)}
          className="mt-1"
        />
        <span>Ask photographers to quote. You can still set a ceiling above.</span>
      </label>
      <TextField label="Travel radius in kilometres (optional)" name="travelRadiusKm" inputMode="numeric" value={fields.travelRadiusKm ?? ""} onChange={(value) => update("travelRadiusKm", value)} error={errorFor(parsed.issues, "travelRadiusKm", showIssues)} hint="Whole kilometres, up to 500. We will not increase this for you." />
    </div>
  );

  return (
    <form
      action={action}
      onSubmit={() => setAttempted(true)}
      className="grid gap-8"
    >
      <input type="hidden" name="requestId" value={requestId ?? ""} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <input type="hidden" name="intent" value={intent} />

      <fieldset className="grid gap-3">
        <legend className="text-sm font-semibold text-ink-900">How do you want to start?</legend>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name="briefMode" value="free" checked={mode === "free"} onChange={() => setMode("free")} />
          Start with free text
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name="briefMode" value="guided" checked={mode === "guided"} onChange={() => setMode("guided")} />
          Start with guided fields
        </label>
      </fieldset>

      {mode === "free" ? (
        <>
          {freeText}
          <div className="grid gap-4">
            <h3 className="font-serif text-2xl text-ink-900">Details we will not guess</h3>
            {guided}
          </div>
        </>
      ) : (
        <>
          {guided}
          {freeText}
        </>
      )}

      <fieldset className="grid gap-4 rounded-2xl border border-bone-200 bg-bone-50 p-4">
        <legend className="px-1 text-sm font-semibold text-ink-900">Private. Photographers do not see this.</legend>
        <Field label="Exact venue" hint="Kept for you and staff.">
          <textarea name="venuePrivate" value={fields.venuePrivate ?? ""} onChange={(event) => update("venuePrivate", event.target.value)} rows={2} className={inputClassName()} />
        </Field>
        <Field label="Your contact details" hint="Email addresses and phone numbers in the free text are removed from the shared brief.">
          <textarea name="contactPrivate" value={fields.contactPrivate ?? ""} onChange={(event) => update("contactPrivate", event.target.value)} rows={2} className={inputClassName()} />
        </Field>
      </fieldset>

      <section aria-labelledby="provider-preview-title" className="grid gap-3">
        <h3 id="provider-preview-title" className="font-serif text-2xl text-ink-900">What photographers would see</h3>
        <textarea readOnly value={briefText} rows={14} className={inputClassName("font-mono text-[13px]")} aria-label="Brief you can copy" />
        <button type="button" onClick={copyBrief} className="btn-quiet w-fit">
          {copied ? "Copied" : "Copy brief"}
        </button>
      </section>

      {showIssues && blocked.length > 0 && (
        <div role="alert" className="rounded-xl border border-ochre-500/40 bg-ochre-100 px-4 py-3 text-sm text-ochre-700">
          <p className="font-semibold">Still needed before this can be sent</p>
          <ul className="mt-2 list-disc pl-5">
            {blocked.map((issue) => (
              <li key={`${issue.field}-${issue.message}`}>{issue.message}</li>
            ))}
          </ul>
        </div>
      )}

      {state?.message ? (
        <p role="status" className="rounded-xl border border-bone-200 bg-white px-4 py-3 text-sm text-ink-900">
          {state.message}
        </p>
      ) : null}

      {signedIn && offerOpen && (
        <label className="flex items-start gap-3 text-sm text-ink-900">
          <input type="checkbox" name="shareApproved" className="mt-1" />
          <span>Share this version with up to {SHARE_MAX} photographers. It is not posted publicly. A later edit needs a new approval.</span>
        </label>
      )}

      {!emailVerified && signedIn && (
        <p className="text-sm text-ink-700">Confirm your email before submitting. The brief stays here.</p>
      )}

      <div className="sticky bottom-0 -mx-5 border-t border-bone-200 bg-bone/95 px-5 py-4 backdrop-blur md:static md:mx-0 md:border-0 md:bg-transparent md:px-0 md:py-0">
        <button type="submit" className="btn-elite w-full md:w-auto" disabled={pending}>
          {pending ? "Saving" : primaryLabel}
        </button>
      </div>
    </form>
  );
}

function errorFor(issues: { field: string; message: string; blocking: boolean }[], field: string, show: boolean) {
  if (!show) return null;
  return issues.find((issue) => issue.field === field && issue.blocking)?.message ?? null;
}

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string | null;
  children: React.ReactNode;
}) {
  const hintId = hint ? `${label}-hint` : undefined;
  const errorId = error ? `${label}-error` : undefined;
  return (
    <label className="grid gap-1.5 text-sm">
      <span className="font-semibold text-ink-900">{label}</span>
      {children}
      {hint ? (
        <span id={hintId} className="text-ink-700">
          {hint}
        </span>
      ) : null}
      {error ? (
        <span id={errorId} className="font-medium text-ochre-700">
          {error}
        </span>
      ) : null}
    </label>
  );
}

function TextField({
  label,
  name,
  value,
  onChange,
  error,
  hint,
  type = "text",
  placeholder,
  autoComplete,
  inputMode,
  maxLength,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  hint?: string;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  inputMode?: "decimal" | "numeric";
  maxLength?: number;
}) {
  return (
    <Field label={label} hint={hint} error={error}>
      <input
        name={name}
        type={type}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        inputMode={inputMode}
        maxLength={maxLength}
        aria-invalid={error ? true : undefined}
        onChange={(event) => onChange(event.target.value)}
        className={inputClassName()}
      />
    </Field>
  );
}
