import { notFound, redirect } from "next/navigation";
import { prisma, UserRole } from "@fnm/database";
import { isDatabaseConfigured } from "@/lib/env";
import { routes } from "@/lib/routes";

export const dynamic = "force-dynamic";

export default async function SharedProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isDatabaseConfigured() || !/^[a-z0-9]{20,32}$/.test(id)) notFound();
  const talent = await prisma.user.findFirst({
    where: { id, role: UserRole.TALENT, talentProfile: { isNot: null } },
    select: { username: true },
  });
  if (!talent) notFound();
  redirect(routes.freelancer(talent.username));
}
