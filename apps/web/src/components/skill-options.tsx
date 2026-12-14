import { categoryTaxonomy } from "@fnm/database/taxonomy";

// Filter values use canonical slugs. Unlike edit forms, browsing needs no database IDs.
export function SkillOptions({ skills }: { skills: { slug: string; name: string }[] }) {
  const catalogue = new Set(categoryTaxonomy.flatMap((c) => c.skills.map((s) => s.slug)));
  return (
    <>
      {categoryTaxonomy.map((group) => (
        <optgroup key={group.slug} label={group.name}>
          {group.skills.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.name}
            </option>
          ))}
        </optgroup>
      ))}
      {skills
        .filter((s) => !catalogue.has(s.slug))
        .map((s) => (
          <option key={s.slug} value={s.slug}>
            {s.name}
          </option>
        ))}
    </>
  );
}
