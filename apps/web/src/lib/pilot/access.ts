import type { PilotStatus } from "./status";

export type Actor = {
  id: string;
  role: "CLIENT" | "TALENT" | "ADMIN";
  emailVerified: boolean;
};

export function isStaff(actor: Actor | null): boolean {
  return actor?.role === "ADMIN";
}

export function canReadRequest(
  actor: Actor | null,
  request: { buyerId: string | null }
): boolean {
  if (!actor) return false;
  if (isStaff(actor)) return true;
  return Boolean(request.buyerId) && actor.id === request.buyerId;
}

export function canMutateOwnRequest(actor: Actor | null, request: { buyerId: string | null }): boolean {
  if (!actor || isStaff(actor)) return false;
  return actor.id === request.buyerId;
}

export const SUBMIT_LIMIT = 5;
export const SUBMIT_WINDOW_MS = 60 * 60 * 1000;

export function isSubmitRateLimited(recentSubmitCount: number, limit = SUBMIT_LIMIT): boolean {
  return recentSubmitCount >= limit;
}

export function requestAgeMs(submittedAt: string | null, now: Date): number | null {
  if (!submittedAt) return null;
  const then = new Date(submittedAt).getTime();
  if (Number.isNaN(then)) return null;
  return Math.max(0, now.getTime() - then);
}

export function formatAge(ms: number | null): string {
  if (ms == null) return "Not submitted";
  const minutes = Math.floor(ms / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return `${hours} h`;
  const days = Math.floor(hours / 24);
  return `${days} d`;
}

export type QueueFilter = {
  status?: PilotStatus | "ALL" | "OPEN";
  city?: string;
  ownerId?: string;
};

export function filterQueue<T extends { status: PilotStatus; city: string; ownerId: string | null }>(
  requests: T[],
  filter: QueueFilter
): T[] {
  return requests.filter((request) => {
    if (!filter.status || filter.status === "OPEN") {
      if (request.status === "DRAFT") return false;
    } else if (filter.status !== "ALL" && request.status !== filter.status) {
      return false;
    }
    if (filter.city) {
      const needle = filter.city.trim().toLowerCase();
      if (needle && !request.city.toLowerCase().includes(needle)) return false;
    }
    if (filter.ownerId === "unassigned" && request.ownerId) return false;
    if (filter.ownerId && filter.ownerId !== "unassigned" && request.ownerId !== filter.ownerId) return false;
    return true;
  });
}
