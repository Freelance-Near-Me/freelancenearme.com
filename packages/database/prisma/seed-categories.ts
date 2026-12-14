/**
 * Categories and skills taxonomy for Freelance Near Me.
 *
 * isLocal flags categories that are inherently delivered in person. Use it to prioritise local
 * categories in the UI and to drive location landing pages (E8-S6).
 */

import { prisma } from "../src/index.js";

import { categoryTaxonomy } from "../src/taxonomy.js";
export { categoryTaxonomy };

export async function seedCategories() {
  for (const [index, category] of categoryTaxonomy.entries()) {
    const record = await prisma.category.upsert({
      where: { slug: category.slug },
      update: {
        name: category.name,
        description: category.description,
        isLocal: category.isLocal,
        sortOrder: index,
      },
      create: {
        slug: category.slug,
        name: category.name,
        description: category.description,
        isLocal: category.isLocal,
        sortOrder: index,
      },
    });

    for (const [skillIndex, skill] of category.skills.entries()) {
      await prisma.skill.upsert({
        where: { slug: skill.slug },
        update: {
          name: skill.name,
          categoryId: record.id,
          sortOrder: skillIndex,
        },
        create: {
          slug: skill.slug,
          name: skill.name,
          categoryId: record.id,
          sortOrder: skillIndex,
        },
      });
    }
  }

  const skillCount = categoryTaxonomy.reduce((total, c) => total + c.skills.length, 0);
  console.log(`Seeded ${categoryTaxonomy.length} categories and ${skillCount} skills.`);
}

/** Run only the taxonomy: npm run db:seed:categories -w @fnm/database */
const isDirectRun = process.argv[1]?.endsWith("seed-categories.ts");
if (isDirectRun) {
  seedCategories()
    .catch((error) => {
      console.error(error);
      process.exit(1);
    })
    .finally(() => prisma.$disconnect());
}
