import Link from "next/link";
import { Search } from "lucide-react";
import { categoryTaxonomy } from "@fnm/database/taxonomy";
import { listTalents } from "@/actions/talents";
import { listOpenJobs } from "@/actions/jobs";
import { routes } from "@/lib/routes";
import { SITE_URL } from "@/lib/site";

type Params = { searchParams: Promise<{ q?: string }> };
export async function generateMetadata({ searchParams }: Params) {
  return { title: "Search local freelancers, services and jobs", alternates: { canonical: SITE_URL + "/search" },
    robots: { index: !(await searchParams).q } };
}
const services = categoryTaxonomy.flatMap(group => [
  { name: group.name, href: routes.category(group.slug) },
  ...group.skills.map(skill => ({ name: skill.name, href: routes.hire(skill.slug) }))
]);

type Item = { name: string; href: string; detail?: string };
function Results({ title, items, href }: { title: string; items: Item[]; href: string }) {
  return <section className="min-w-0">
    <h2 className="border-b-2 pb-3 text-xl font-bold">{title} · {items.length}{items.length === 100 ? "+" : ""}</h2>
    {items.slice(0,6).map(item => <Link key={item.href} prefetch={false} href={item.href}
      className="block border-b border-black/20 py-4 font-bold hover:underline [overflow-wrap:anywhere]">
      {item.name} ↗{item.detail && <span className="block text-sm font-normal text-slate-600">{item.detail}</span>}
    </Link>)}
    {!items.length && <p className="py-4 text-slate-600">No matches. Try a broader term.</p>}
    <Link href={href} className="mt-4 inline-block text-sm font-bold underline underline-offset-4">
      {items.length && title !== "Services" ? "See results and filters" : "Browse all " + title.toLowerCase()} →
    </Link>
  </section>
}

export default async function SearchPage({ searchParams }: Params) {
  const raw = (await searchParams).q;
  const q = typeof raw === "string" ? raw.trim().slice(0,100) : "";
  const [people, jobs] = q ? await Promise.all([listTalents({ q }), listOpenJobs({ q })]) : [[], []] as const;
  const words = q.toLowerCase().split(/\s+/).filter(w => !/^(in|near|for|the)$/.test(w));
  const matches = services.filter(s => words.every(w => s.name.toLowerCase().includes(w)));
  const suffix = "?q=" + encodeURIComponent(q);
  return <div className="mx-auto max-w-6xl px-5 py-12 md:py-20">
    <p className="eyebrow">Marketplace search</p>
    <h1 className="my-5 text-4xl font-bold tracking-tighter md:text-6xl">What are you looking for?</h1>
    <form role="search" action="/search" className="flex gap-2 rounded-xl border bg-white p-2">
      <input aria-label="Skill, name, city or project" type="search" defaultValue={q} name="q" list="services"
        maxLength={100} placeholder="Try photography in Leeds" className="min-w-0 flex-1 px-3 text-lg"/>
      <datalist id="services">{services.map(s => <option key={s.href} value={s.name}/>)}</datalist>
      <button aria-label="Search" className="flex cursor-pointer items-center gap-2 rounded-lg bg-ochre-500 px-5 py-4 font-bold">
        <Search size={20}/><span className="hidden sm:inline">Search</span>
      </button>
    </form>
    <div className="mt-4 flex flex-wrap gap-2">
      {["Photography","Website","Design","Video"].map(term => <Link key={term} href={"/search?q="+term}
        className="rounded-full border px-4 py-2 text-sm hover:bg-black hover:text-white">{term}</Link>)}
      {q && <Link className="p-2 underline" href="/search">Clear search</Link>}
    </div>
    {q ? <div className="mt-12 grid gap-9 md:grid-cols-3">
      <Results title="Services" items={matches} href="/categories"/>
      <Results title="Freelancers" href={"/talents"+(people.length?suffix:"")} items={people.map(t => ({
        name: t.firstName+" "+t.lastName, detail: [t.talentProfile?.headline,t.city].filter(Boolean).join(" · "), href: routes.freelancer(t.username)
      }))}/>
      <Results title="Projects" href={"/jobs"+(jobs.length?suffix:"")} items={jobs.map(j => ({
        name:j.title, detail:j.city || j.environment, href:routes.job(j.slug)
      }))}/>
    </div> : <div className="mt-12 grid gap-5 md:grid-cols-3">
      {categoryTaxonomy.map(group => <section key={group.slug} className="border-t pt-5">
        <h2 className="mb-3 text-xl font-bold"><Link href={routes.category(group.slug)}>{group.name} ↗</Link></h2>
        {group.skills.map(skill => <Link key={skill.slug} prefetch={false} className="block py-1 hover:underline" href={routes.hire(skill.slug)}>{skill.name}</Link>)}
      </section>)}
    </div>}
  </div>
}
