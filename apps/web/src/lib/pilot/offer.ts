/** Server kill switch. Absent or any value other than "true" keeps acquisition off. */
export function isPilotFlagEnabled(
  env: Record<string, string | undefined> = process.env
): boolean {
  return env.PILOT_ENABLED === "true";
}

export function isPublicOfferOpen(input: {
  flagEnabled: boolean;
  marketEnabled: boolean;
  queueStaffed: boolean;
}): boolean {
  return input.flagEnabled && input.marketEnabled && input.queueStaffed;
}

/** Rollback hides the offer. Requests already stored stay readable and editable. */
export function canServiceExistingRequest(): boolean {
  return true;
}

export function canAcceptNewSubmit(input: {
  flagEnabled: boolean;
  marketEnabled: boolean;
  queueStaffed: boolean;
}): boolean {
  return isPublicOfferOpen(input);
}
