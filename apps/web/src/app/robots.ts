import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/dashboard",
          "/inbox",
          "/notifications",
          "/profile",
          "/saved-searches",
          "/settings",
          "/contracts",
          "/onboarding",
          "/pilot/",
          "/jobs/*/edit",
          "/jobs/*/messages",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
