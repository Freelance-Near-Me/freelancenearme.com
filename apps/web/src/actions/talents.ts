"use server";
import { searchTerms } from "@/lib/search-terms";

import { prisma, UserRole } from "@fnm/database";
import { safeDbQuery } from "@/lib/db-safe";
import { DEMO_EMAIL_SUFFIX, hideDemoListings } from "@/lib/listing-visibility";
import { applyNearFilter } from "@/lib/near-filter";

export type TalentFilters = {
  q?: string;
  skill?: string;
  availability?: string;
  minRate?: number;
  maxRate?: number;
  nearPostcode?: string;
  radiusMiles?: number;
};

export async function listTalents(filters: TalentFilters = {}) {
  const { q, skill, availability, minRate, maxRate } = filters;

  const talents = await safeDbQuery(
    () =>
      prisma.user.findMany({
        where: {
          role: UserRole.TALENT,
          ...(hideDemoListings() ? { NOT: { email: { endsWith: DEMO_EMAIL_SUFFIX } } } : {}),
          talentProfile: {
            is: {
              verified: true,
              ...(availability ? { availability } : {}),
              ...(minRate != null || maxRate != null
                ? {
                    hourlyRate: {
                      ...(minRate != null ? { gte: minRate } : {}),
                      ...(maxRate != null ? { lte: maxRate } : {}),
                    },
                  }
                : {}),
              ...(skill
                ? {
                    skills: {
                      some: { skill: { slug: skill } },
                    },
                  }
                : {}),
            },
          },
          AND: searchTerms(q).map(contains => {
            const match = { contains, mode: "insensitive" as const };
            return { OR: [
              { city: match }, { country: match }, { postcode: match },
              { firstName: match }, { lastName: match }, { username: match },
              { talentProfile: { headline: match } },
              { talentProfile: { skills: { some: { skill: { name: match } } } } },
            ] };
          }),
        },
        include: {
          talentProfile: {
            include: {
              skills: { include: { skill: true } },
              portfolioItems: { take: 1, orderBy: { sortOrder: "asc" } },
            },
          },
          reviewsReceived: { select: { rating: true } },
        },
        take: 100,
        orderBy: { createdAt: "desc" },
      }),
    []
  );

  return applyNearFilter(talents, filters.nearPostcode, filters.radiusMiles);
}

export async function getTalentsBySkillSlug(skillSlug: string) {
  return listTalents({ skill: skillSlug });
}
