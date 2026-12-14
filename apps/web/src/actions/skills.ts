"use server";

import { prisma } from "@fnm/database";
import { safeDbQuery } from "@/lib/db-safe";

export async function listSkills() {
  return safeDbQuery(
    () => prisma.skill.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    [],
  );
}
