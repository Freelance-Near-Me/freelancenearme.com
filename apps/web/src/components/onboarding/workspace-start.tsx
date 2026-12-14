import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { routes } from "@/lib/routes";

export function WorkspaceStart({
  client,
  skill,
  hasProfile,
}: {
  client: boolean;
  skill?: { name: string; slug: string };
  hasProfile: boolean;
}) {
  const actions = client
    ? [
        {
          title: "Post a project",
          href: routes.postJob,
          body: "Use a finished brief or write a project from scratch.",
        },
        {
          title: "Browse talent",
          href: routes.talents,
          body: "Explore profiles, skills and examples of past work.",
        },
      ]
    : [
        {
          title: hasProfile ? "Edit your profile" : "Build your profile",
          href: routes.profile,
          body: "Show your strongest skills, availability and examples.",
        },
        {
          title: "Open your inbox",
          href: routes.inbox,
          body: "Pick up conversations and discuss the work.",
        },
      ];
  const search = skill ? `/jobs?skill=${encodeURIComponent(skill.slug)}` : routes.jobs;
  return (
    <section aria-label="Start here" className="mb-10">
      <div className="grid overflow-hidden bg-ink-900 text-white lg:grid-cols-[1fr_.58fr]">
        <div className="p-6 sm:p-9">
          <h2 className="max-w-[16ch] text-4xl sm:text-5xl">
            {client
              ? "What needs doing?"
              : skill
                ? `Find ${skill.name.toLowerCase()} work.`
                : "Find work that fits."}
          </h2>
          <p className="mt-3 max-w-md leading-relaxed text-white/80">
            {client
              ? "Describe the outcome you want. Turn it into a brief before you post it or share it with someone."
              : "See projects you can apply for and decide which ones are worth a conversation."}
          </p>
          <ButtonLink href={client ? "/#brief" : search} variant="ochre" className="mt-6 gap-3">
            {client ? "Start a brief" : skill ? "Browse projects by skill" : "Browse open projects"}{" "}
            <ArrowUpRight size={17} aria-hidden />
          </ButtonLink>
        </div>
        <div className="relative min-h-40 max-lg:hidden">
          <Image
            src={client ? "/planner/4.webp" : "/planner/11.webp"}
            alt=""
            fill
            sizes="360px"
            className="object-cover"
            unoptimized
          />
        </div>
      </div>
      <div className="grid border border-t-0 border-bone-200 bg-white sm:grid-cols-2">
        {actions.map((a) => (
          <Link
            key={a.href}
            href={a.href}
            className="border-b border-bone-200 p-5 hover:bg-ochre-100 sm:border-r sm:border-b-0"
          >
            <span className="flex items-center justify-between gap-2 text-lg font-bold">
              {a.title}
              <ArrowUpRight size={18} aria-hidden />
            </span>
            <span className="mt-1 block text-sm text-ink-600">{a.body}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
