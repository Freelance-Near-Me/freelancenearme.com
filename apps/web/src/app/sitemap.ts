import type { MetadataRoute } from "next";
import { prisma } from "@fnm/database";
import { safeDbQuery } from "@/lib/db-safe";
import { publicOpenJobWhere } from "@/lib/listing-visibility";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

const STATIC_PATHS: { path: string; priority: number }[] = [
  { path: "/", priority: 1 },
  { path: "/jobs", priority: 0.9 },
  { path: "/talents", priority: 0.9 },
  { path: "/categories", priority: 0.8 },
  { path: "/how-it-works", priority: 0.7 },
  { path: "/trust", priority: 0.6 },
  { path: "/about", priority: 0.5 },
  { path: "/contact", priority: 0.5 },
  { path: "/terms", priority: 0.2 },
  { path: "/privacy", priority: 0.2 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const [categories, skills, jobs] = await Promise.all([
    safeDbQuery(() => prisma.category.findMany({ select: { slug: true } }), []),
    safeDbQuery(() => prisma.skill.findMany({ select: { slug: true } }), []),
    safeDbQuery(
      () =>
        prisma.job.findMany({
          where: publicOpenJobWhere(),
          select: { slug: true, updatedAt: true },
          orderBy: { updatedAt: "desc" },
          take: 5000,
        }),
      []
    ),
  ]);

  return [
    ...STATIC_PATHS.map(({ path, priority }) => ({
      url: `${SITE_URL}${path === "/" ? "" : path}`,
      lastModified: now,
      priority,
    })),
    ...categories.map((c) => ({ url: `${SITE_URL}/categories/${c.slug}`, lastModified: now, priority: 0.7 })),
    ...skills.map((s) => ({ url: `${SITE_URL}/hire/${s.slug}`, lastModified: now, priority: 0.7 })),
    ...jobs.map((j) => ({ url: `${SITE_URL}/jobs/${j.slug}`, lastModified: j.updatedAt, priority: 0.6 })),
  ];
}
