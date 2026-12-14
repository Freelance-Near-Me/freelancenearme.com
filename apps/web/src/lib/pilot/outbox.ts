export type OutboxIntent = {
  idempotencyKey: string;
  kind: "invitation";
  payload: Record<string, string | number | null>;
};

export type OutboxResult =
  | { ok: true; status: "SANDBOX_RECORDED"; sent: false; idempotencyKey: string }
  | { ok: false; status: "refused"; sent: false; reason: string };

/**
 * Sandbox is the only transport. A live setting is refused so this process
 * cannot email photographers or buyers.
 */
export function deliverOutbox(
  intent: OutboxIntent,
  transport: string | undefined = process.env.PILOT_EMAIL_TRANSPORT
): OutboxResult {
  if (transport === "live") {
    return {
      ok: false,
      status: "refused",
      sent: false,
      reason: "Live email is disabled. Nothing was sent.",
    };
  }
  if (!intent.idempotencyKey.trim()) {
    return { ok: false, status: "refused", sent: false, reason: "An idempotency key is required." };
  }
  return { ok: true, status: "SANDBOX_RECORDED", sent: false, idempotencyKey: intent.idempotencyKey };
}
