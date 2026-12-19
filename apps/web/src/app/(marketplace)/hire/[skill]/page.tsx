import { cache } from "react";
import { SITE_URL } from "@/lib/site";
import { briefExamples } from "@/lib/brief-examples";
import Link from "next/link";
import { notFound } from "next/navigation";
import { listOpenJobs } from "@/actions/jobs";
import { prisma } from "@fnm/database";
import { getTalentsBySkillSlug } from "@/actions/talents";
import { JobCard } from "@/components/job-card";
import { TalentCard } from "@/components/talent-card";
import { PageShell } from "@/components/layout/page-shell";
import { routes } from "@/lib/routes";


const lookup = cache((slug: string) => prisma.skill.findUnique({
  where: { slug },
  include: { category: { include: { skills: { select: { name:true, slug:true }, orderBy:{sortOrder:"asc"} } } } },
}));

export async function generateMetadata({params}: {params:Promise<{skill:string}>}) {
  const {skill:slug} = await params;
  const skill = await lookup(slug);
  if (!skill) return {};
  return {
    title: "Hire " + skill.name.toLowerCase() + " freelancers near you",
    description: "Plan a " + skill.name.toLowerCase() + " project, edit an example brief and find freelancers. " + (briefExamples[slug] || "").split(". ")[0],
    alternates: { canonical: SITE_URL + routes.hire(slug) },
  };
}

export default async function HireBySkillPage({ params }: { params: Promise<{ skill: string }> }) {
  const { skill: skillSlug } = await params;

  const skill = await lookup(skillSlug);
  if (!skill) notFound();

  const [talents, jobs] = await Promise.all([
    getTalentsBySkillSlug(skillSlug),
    listOpenJobs({ skill: skillSlug }),
  ]);

  return (
    <PageShell
      title={`Hire ${skill.name} freelancers`}
      description={
        skill.category
          ? `${skill.name} · ${skill.category.name}`
          : `Find talent and projects for ${skill.name}`
      }
      width="full"
    >
      {briefExamples[skillSlug] && (
        <section className="mb-10 grid items-center gap-7 rounded-xl bg-[#efeee7] p-6 md:grid-cols-[1fr_auto] md:p-9">
          <div>
            <h2 className="mb-3 text-sm font-bold uppercase tracking-widest">Example project brief</h2>
            <p className="max-w-2xl text-xl leading-snug tracking-tight">{briefExamples[skillSlug]}</p>
            <p className="mt-4 text-sm text-slate-600">Add your budget and deadline. Ask each freelancer to separate the core quote from optional extras.</p>
          </div>
          <Link className="w-fit rounded-lg bg-ochre-500 px-5 py-4 font-bold hover:bg-black hover:text-white"
            href={"/?skill=" + encodeURIComponent(skillSlug) + "#brief"}>Edit this brief →</Link>
        </section>
      )}
      <section>
        <div className="flex items-end justify-between">
          <h2 className="font-serif text-2xl text-slate-900">Talent</h2>
          <Link href={routes.talents} className="text-sm font-medium text-blue-600 hover:underline">
            View all →
          </Link>
        </div>
        {talents.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">No verified freelancers with this skill yet.</p>
        ) : (
          <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {talents.map((t) => {
              const reviewCount = t.reviewsReceived.length;
              const averageRating =
                reviewCount > 0
                  ? t.reviewsReceived.reduce((sum, r) => sum + r.rating, 0) / reviewCount
                  : 0;
              return (
                <TalentCard
                  key={t.id}
                  username={t.username}
                  firstName={t.firstName}
                  lastName={t.lastName}
                  headline={t.talentProfile?.headline}
                  hourlyRate={t.talentProfile?.hourlyRate}
                  availability={t.talentProfile?.availability}
                  verified={t.talentProfile?.verified}
                  verificationTier={t.talentProfile?.verificationTier}
                  jobSuccessScore={t.talentProfile?.jobSuccessScore}
                  skills={t.talentProfile?.skills}
                  averageRating={averageRating}
                  reviewCount={reviewCount}
                />
              );
            })}
          </div>
        )}
      </section>

      <section className="mt-14">
        <div className="flex items-end justify-between">
          <h2 className="font-serif text-2xl text-slate-900">Open jobs</h2>
          <Link href={routes.jobs} className="text-sm font-medium text-blue-600 hover:underline">
            View all →
          </Link>
        </div>
        {jobs.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">No open jobs tagged with this skill.</p>
        ) : (
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {jobs.map((job) => (
              <JobCard
                key={job.id}
                slug={job.slug}
                title={job.title}
                description={job.description}
                budgetMin={job.budgetMin}
                budgetMax={job.budgetMax}
                billingMode={job.billingMode}
                environment={job.environment}
                featured={job.featured}
                urgent={job.urgent}
                category={job.category}
                poster={job.poster}
                proposalCount={job._count.proposals}
              />
            ))}
          </div>
        )}
      </section>
      {skill.category && <nav aria-label="Related services" className="mt-12 border-t pt-6">
        <h2 className="text-xl font-bold"><Link href={routes.category(skill.category.slug)}>{skill.category.name} ↗</Link></h2>
        <div className="mt-4 flex flex-wrap gap-3">
          {skill.category.skills.filter(other => other.slug !== skillSlug).map(other =>
            <Link key={other.slug} prefetch={false} className="rounded-full border px-4 py-2 hover:bg-black hover:text-white"
              href={routes.hire(other.slug)}>{other.name}</Link>)}
        </div>
      </nav>}
    </PageShell>
  );
}
