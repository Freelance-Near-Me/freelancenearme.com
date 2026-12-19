import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { isClerkConfigured, isDevAuthBypass } from "@/lib/env-clerk";

const isPublicRoute = createRouteMatcher([
  "/",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/search",
  "/community",
  "/jobs(.*)",
  "/talents(.*)",
  "/freelancers(.*)",
  "/categories(.*)",
  "/hire(.*)",
  "/pilot/event-photography",
  "/about",
  "/how-it-works",
  "/trust",
  "/contact",
  "/terms",
  "/privacy",
  "/robots.txt",
  "/sitemap.xml",
  "/llms.txt",
  "/opengraph-image",
  "/556ea5ad214f20e652a4bc71d6e26469.txt", // IndexNow key
  "/api/health",
  "/api/webhooks(.*)",
]);

export default isClerkConfigured()
  ? clerkMiddleware(async (auth, req) => {
      if (isDevAuthBypass()) return;
      if (!isPublicRoute(req)) await auth.protect();
    })
  : function middleware() {
      return NextResponse.next();
    };

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
