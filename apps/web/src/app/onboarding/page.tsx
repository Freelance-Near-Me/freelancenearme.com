import { redirect } from "next/navigation";
import { completeOnboarding } from "@/actions/onboarding";
import { PageShell } from "@/components/layout/page-shell";
import { Field } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { routes } from "@/lib/routes";

export const dynamic = "force-dynamic";

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const { role: roleParam } = await searchParams;
  const user = await getCurrentUser();
  if (user && user.username && user.firstName !== "User") {
    redirect(routes.dashboard);
  }

  const defaultRole = roleParam === "client" ? "client" : "talent";

  return (
    <PageShell
      title="Set up your workspace"
      description="Tell us how you'll use Freelance Near Me"
      width="md"
    >
      <form action={completeOnboarding} className="account-details space-y-4">
        <fieldset className="role-choice grid grid-cols-2 gap-2">
          <legend className="sr-only">Account type</legend>
          <label className="cursor-pointer">
            <input
              type="radio"
              name="role"
              value="client"
              defaultChecked={defaultRole === "client"}
              className="peer sr-only"
            />
            <span className="block rounded-lg py-2.5 text-center text-sm font-semibold text-ink-600 transition peer-checked:bg-white peer-checked:text-ochre-700 peer-checked:shadow-sm">
              Hire talent
            </span>
          </label>
          <label className="cursor-pointer">
            <input
              type="radio"
              name="role"
              value="talent"
              defaultChecked={defaultRole === "talent"}
              className="peer sr-only"
            />
            <span className="block rounded-lg py-2.5 text-center text-sm font-semibold text-ink-600 transition peer-checked:bg-white peer-checked:text-ochre-700 peer-checked:shadow-sm">
              Find work
            </span>
          </label>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name" name="firstName" required />
          <Field label="Last name" name="lastName" required />
        </div>
        <Field label="Username" name="username" required placeholder="your-name" />
        <p className="text-sm">Use 4–30 letters, numbers, dots, underscores or hyphens.</p>
        <Field label="Postcode" name="postcode" placeholder="Postcode or ZIP" />
        <Field label="Country" name="country" placeholder="Country" />
        <Field label="City" name="city" />
        <div className="client-fields"><Field label="Company (optional)" name="companyName" /></div>
        <div className="talent-fields space-y-4">
        <Field label="Professional headline" name="headline" placeholder="e.g. Full-stack developer" />
        <Field label="Hourly rate ($)" name="hourlyRate" type="number" />
        </div>
        <Button type="submit" className="w-full">
          Continue to dashboard
        </Button>
      </form>
    </PageShell>
  );
}
