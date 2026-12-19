import { prisma } from "@fnm/database";
import { safeDbQuery } from "@/lib/db-safe";
import { SITE_URL } from "@/lib/site";

// A plain-text guide to the site for AI assistants and answer engines (llmstxt.org).
// Categories and hiring guides come from the same tables as the sitemap.
export const revalidate = 3600;

export async function GET() {
  const [categories, skills] = await Promise.all([
    safeDbQuery(
      () => prisma.category.findMany({ select: { slug: true, name: true }, orderBy: { name: "asc" } }),
      [] as { slug: string; name: string }[]
    ),
    safeDbQuery(
      () => prisma.skill.findMany({ select: { slug: true, name: true }, orderBy: { name: "asc" } }),
      [] as { slug: string; name: string }[]
    ),
  ]);

  const lines = [
    "# Freelance Near Me",
    "",
    "> A UK marketplace for hiring freelancers by city or postcode. Clients post a job or build a free project brief; freelancers have confirmed their email and payout details before they can be hired; milestone payments are held until the client approves the work.",
    "",
    "## Start here",
    `- [How it works](${SITE_URL}/how-it-works): Post a job, check the freelancer, fund a milestone, release payment when you approve the work.`,
    `- [Find talent](${SITE_URL}/talents): Search freelancers by city, postcode, skill and rate.`,
    `- [Find work](${SITE_URL}/jobs): Open jobs by skill, budget or location, priced as a fixed total or an hourly rate.`,
    `- [Search](${SITE_URL}/search): Search local freelancers, services and jobs.`,
    `- [Trust](${SITE_URL}/trust): How freelancers are checked, how milestone payments are held, and how completed work is scored.`,
    "",
    "## Categories",
    `- [All categories](${SITE_URL}/categories)`,
    ...categories.map((c) => `- [${c.name}](${SITE_URL}/categories/${c.slug})`),
    "",
    "## Hiring guides and example briefs",
    ...skills.map((s) => `- [Hire ${s.name.toLowerCase()} freelancers](${SITE_URL}/hire/${s.slug})`),
    "",
    "## About",
    `- [About](${SITE_URL}/about)`,
    `- [Contact](${SITE_URL}/contact)`,
    `- [Terms](${SITE_URL}/terms)`,
    `- [Privacy](${SITE_URL}/privacy)`,
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
