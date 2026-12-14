import { createHash, randomBytes } from "node:crypto";

export const PILOT_DRAFT_COOKIE = "fnm_pilot_draft";

export function newDraftToken(): string {
  return randomBytes(32).toString("hex");
}

export function hashDraftToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
