import { categoryTaxonomy } from "@fnm/database/taxonomy";
import Link from "next/link";
import Image from "next/image";
import { listCategories } from "@/actions/categories";
import { PageShell } from "@/components/layout/page-shell";
import { routes } from "@/lib/routes";
import { data } from "@/app/services";

export const metadata = {
  alternates: { canonical: '/categories' },
  title: "Services",
  description: "Browse freelance services by category, from design and video to events and admin. Plan a task or find open local projects.",
};

export default async function ServicesPage() {
  const live = (await listCategories()).filter((c) => c._count.jobs > 0);
  return (
    <PageShell
      title="Services"
      description="Choose a starting point. Change the example to fit your task."
      width="full"
    >
      <a className="btn-ink mb-6" href="#skills">
        Browse all {categoryTaxonomy.reduce((n, c) => n + c.skills.length, 0)} skills ↓
      </a>
      <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
        {data.map(([name, , example], i) => (
          <Link
            key={name}
            href={i === data.length - 1 ? "/#brief" : "/?service=" + encodeURIComponent(name) + "#brief"}
            className="group border-t border-black pt-3 hover:bg-ochre-100"
          >
            {i < 13 && (
              <Image
                src={`/planner/${i}.webp`}
                width={620}
                height={620}
                alt=""
                loading={i < 4 ? "eager" : "lazy"}
                unoptimized
                className="mb-4 aspect-[4/3] w-full object-cover"
              />
            )}
            <h2 className="text-2xl font-bold">{name} →</h2>
            <p className="mt-3 text-sm text-ink-600">
              {example || "Describe a task in your own words."}
            </p>
          </Link>
        ))}
      </div>
      <section id="skills" className="mt-14">
        <h2 className="mb-6 text-4xl">Find a skill</h2>
        {categoryTaxonomy.map((group) => (
          <details className="border-t border-black py-4" key={group.slug}>
            <summary className="text-xl">
              {group.name} <span className="float-right text-sm">{group.skills.length} skills</span>
            </summary>
            <p className="my-3 text-ink-600">{group.description}</p>
            <ul>
              {group.skills.map((skill) => (
                <li
                  className="flex flex-wrap justify-between gap-2 border-t border-bone-200 py-3"
                  key={skill.slug}
                >
                  {skill.name}
                  <div className="flex gap-5 font-semibold underline">
                    <Link href={routes.talents + "?skill=" + skill.slug}>Find talent</Link>
                    <Link href={routes.jobs + "?skill=" + skill.slug}>Find work</Link>
                  </div>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </section>
      {live.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-6 text-3xl">Open projects</h2>
          {live.map((c) => (
            <Link
              key={c.id}
              className="flex justify-between border-t py-4"
              href={routes.category(c.slug)}
            >
              {c.name}
              <span>{c._count.jobs} →</span>
            </Link>
          ))}
        </section>
      )}
    </PageShell>
  );
}
