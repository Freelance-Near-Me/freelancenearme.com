export const PILOT_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "REVIEWING",
  "AWAITING_REPLIES",
  "QUOTED",
  "BOOKED",
  "COMPLETED",
  "CANCELLED",
  "EXPIRED",
  "NO_MATCH",
] as const;

export type PilotStatus = (typeof PILOT_STATUSES)[number];

export function isPilotStatus(value: string): value is PilotStatus {
  return (PILOT_STATUSES as readonly string[]).includes(value);
}

export function allowedTransitions(status: PilotStatus): PilotStatus[] {
  switch (status) {
    case "DRAFT":
      return ["SUBMITTED", "CANCELLED"];
    case "SUBMITTED":
      return ["REVIEWING", "QUOTED", "NO_MATCH", "CANCELLED", "SUBMITTED"];
    case "REVIEWING":
      return ["AWAITING_REPLIES", "QUOTED", "NO_MATCH", "SUBMITTED", "CANCELLED"];
    case "AWAITING_REPLIES":
      return ["QUOTED", "NO_MATCH", "SUBMITTED", "CANCELLED"];
    case "QUOTED":
      return ["SUBMITTED", "BOOKED", "NO_MATCH", "CANCELLED"];
    case "BOOKED":
      return ["COMPLETED", "CANCELLED"];
    case "NO_MATCH":
      return ["SUBMITTED", "CANCELLED"];
    case "COMPLETED":
    case "CANCELLED":
    case "EXPIRED":
      return [];
    default: {
      const exhaustive: never = status;
      return exhaustive;
    }
  }
}

export function canTransition(from: PilotStatus, to: PilotStatus): boolean {
  return allowedTransitions(from).includes(to);
}

export function isTerminal(status: PilotStatus): boolean {
  return status === "COMPLETED" || status === "CANCELLED" || status === "EXPIRED";
}

export function statusLabel(status: PilotStatus): string {
  switch (status) {
    case "DRAFT":
      return "Draft";
    case "SUBMITTED":
      return "Submitted";
    case "REVIEWING":
      return "Being reviewed";
    case "AWAITING_REPLIES":
      return "Waiting for replies";
    case "QUOTED":
      return "Quote recorded";
    case "BOOKED":
      return "Booked";
    case "COMPLETED":
      return "Completed";
    case "CANCELLED":
      return "Cancelled";
    case "EXPIRED":
      return "Expired";
    case "NO_MATCH":
      return "No match";
    default: {
      const exhaustive: never = status;
      return exhaustive;
    }
  }
}
