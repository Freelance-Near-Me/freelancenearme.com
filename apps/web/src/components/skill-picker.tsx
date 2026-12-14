"use client";
import { useState } from "react";

type Skill = { id: string; name: string; slug: string };

export function SkillPicker({ skills, selectedIds = [] }: { skills: Skill[]; selectedIds?: string[] }) {
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState(selectedIds);
  const matches = skills.filter((s) => s.name.toLowerCase().includes(query.trim().toLowerCase()));
  if (!skills.length) return <p>Skills are unavailable. You can describe them in your brief.</p>;
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 font-bold">Skills · {chosen.length} selected</legend>
      <input
        type="search"
        className="mb-3 w-full border p-3"
        aria-label="Filter skills"
        placeholder="Find a skill"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.preventDefault();
        }}
      />
      {chosen.map((id) => (
        <input key={id} type="hidden" name="skillIds" value={id} />
      ))}
      <div className="flex max-h-64 flex-wrap gap-2 overflow-auto p-1">
        {skills
          .filter((s) => chosen.includes(s.id) || matches.includes(s))
          .sort((a, b) => Number(chosen.includes(b.id)) - Number(chosen.includes(a.id)))
          .map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={chosen.includes(s.id)}
              className="border px-3 py-2 text-sm aria-pressed:bg-black aria-pressed:text-white"
              onClick={() =>
                setChosen((ids) =>
                  ids.includes(s.id) ? ids.filter((id) => id !== s.id) : [...ids, s.id],
                )
              }
            >
              {s.name} {chosen.includes(s.id) ? "×" : "+"}
            </button>
          ))}
      </div>
      {!matches.length && <p role="status">No matching skills. Try another term.</p>}
    </fieldset>
  );
}
