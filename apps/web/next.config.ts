import type { NextConfig } from "next";
import path from "path";
import { fileURLToPath } from "url";

const rootDir = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(rootDir, "../.."),
  transpilePackages: ["@fnm/database"],
  experimental: {
    serverActions: {
      bodySizeLimit: "2mb",
    },
    turbopackFileSystemCacheForDev: true,
  },
  async redirects() {
    // Old PHP-era and retired URLs that Google still crawls. Sent to the closest live page.
    const legacy: [string, string][] = [
      ["/terms-conditions", "/terms"],
      ["/privacy-policy", "/privacy"],
      ["/dashboard/overview", "/dashboard"],
      ["/login", "/sign-in"],
      ["/auth", "/sign-in"],
      ["/register", "/sign-up"],
      ["/projects", "/jobs"],
      ["/projects/create", "/jobs/post"],
      ["/find-work", "/jobs"],
      ["/signin", "/sign-in"],
      ["/signup", "/sign-up"],
      ["/freelancers", "/talents"],
      ["/how-to-hire", "/how-it-works"],
      ["/faqs", "/how-it-works"],
      ["/help", "/contact"],
      ["/forum", "/community"],
      ["/careers", "/about"],
      ["/cookies", "/privacy"],
      ["/trust/sample-sow", "/trust"],
      ["/blog", "/"],
      ["/blog/:slug*", "/"],
      ["/blog-details/:slug*", "/jobs"],
    ];
    return [
      // One canonical host: the .co.uk mirror served duplicate pages.
      {
        source: "/:path*",
        has: [{ type: "host", value: "(www\\.)?freelancenearme\\.co\\.uk" }],
        destination: "https://www.freelancenearme.com/:path*",
        permanent: true,
      },
      ...legacy.map(([source, destination]) => ({ source, destination, permanent: true })),
      {
        source: "/jobs/:slug/chat/:participantId",
        destination: "/jobs/:slug/messages/:participantId",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
