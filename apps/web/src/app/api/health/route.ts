import { NextResponse } from "next/server";
import { isClerkConfigured, isDatabaseConfigured } from "@/lib/env";
import { isPilotFlagEnabled } from "@/lib/pilot/offer";
import { isBlobConfigured } from "@/lib/blob";

export const dynamic = "force-dynamic";

// A successful connection alone doesn't mean a marketplace can serve requests.
export async function GET() {
  let database = "not_configured";
  if (isDatabaseConfigured()) {
    try {
      const { prisma } = await import("@fnm/database");
      const [row] = await prisma.$queryRaw<{ ready: boolean }[]>`
        SELECT to_regclass('public."User"') IS NOT NULL
           AND to_regclass('public."Category"') IS NOT NULL
           AND to_regclass('public."Skill"') IS NOT NULL
           AND to_regclass('public."Job"') IS NOT NULL
           AND to_regclass('public."Contract"') IS NOT NULL AS ready`;
      database = row?.ready ? "ok" : "schema_missing";
    } catch {
      database = "error";
    }
  }
  const ok = database === "ok" && isClerkConfigured();
  return NextResponse.json(
    {
      ok,
      database,
      app: "freelancenearme-web",
      pilot: isPilotFlagEnabled() ? "enabled" : "off",
      clerk: isClerkConfigured() ? "configured" : "not_configured",
      configured: {
        payments: Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET),
        email: Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM),
        uploads: isBlobConfigured(),
        accountSync: Boolean(process.env.CLERK_WEBHOOK_SECRET),
      },
    },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
