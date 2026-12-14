import { redirect } from "next/navigation";
import { needsOnboarding } from "@/lib/onboarding";
import { AppNav } from "@/components/layout/app-nav";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (user && needsOnboarding(user)) redirect("/onboarding");
  return (
    <div className="workspace">
      <AppNav role={user?.role} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
