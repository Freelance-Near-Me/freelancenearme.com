import { redirect } from "next/navigation";
import { isClerkConfigured, isDatabaseConfigured } from "@/lib/env";
import type { Metadata } from "next";
import { UserRole } from "@fnm/database";

export const metadata: Metadata = {
  title: "Post a project",
  description:
    "Post a freelance job with a budget, a city or postcode, and whether the work is local or remote.",
};
import { listCategories } from "@/actions/categories";
import { createJob } from "@/actions/jobs";
import { listSkills } from "@/actions/skills";
import { PageShell } from "@/components/layout/page-shell";
import { JobForm } from "@/components/job-form";
import { getCurrentUser } from "@/lib/auth";
import { needsOnboarding, onboardingPath } from "@/lib/onboarding";
import { routes } from "@/lib/routes";

export const dynamic = "force-dynamic";

export default async function PostJobPage() {
  if (!isClerkConfigured() || !isDatabaseConfigured()) redirect("/#brief");
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in?redirect_url=%2Fjobs%2Fpost");
  if (needsOnboarding(user)) redirect(onboardingPath("post", "client"));
  if (user.role !== UserRole.CLIENT) redirect(routes.dashboard);
  const [skills, categories] = await Promise.all([listSkills(), listCategories()]);

  return (
    <PageShell
      title="Post a project"
      description="Specify the outcome, deadline and price. Save privately or publish when ready."
      back={{ href: routes.dashboard, label: "Dashboard" }}
      width="lg"
    >
      <JobForm skills={skills} categories={categories} action={createJob} />
    </PageShell>
  );
}
