import { headers } from "next/headers";
import { isDatabaseConfigured } from "@/lib/env";
import { isPilotFlagEnabled, isPublicOfferOpen } from "./offer";
import { getWorldwideMarket } from "./repository";

export async function getPilotHomepageOffer(): Promise<{ href: string; cityName: string | null } | null> {
  await headers();
  if (!isPilotFlagEnabled() || !isDatabaseConfigured()) return null;
  try {
    const market = await getWorldwideMarket();
    if (
      !market ||
      !isPublicOfferOpen({
        flagEnabled: true,
        marketEnabled: market.enabled,
        queueStaffed: market.queueStaffed,
      })
    ) {
      return null;
    }
    return { href: "/pilot/event-photography", cityName: market.cityName };
  } catch (error) {
    console.error("[pilot] offer lookup failed", error instanceof Error ? error.name : "error");
    return null;
  }
}
