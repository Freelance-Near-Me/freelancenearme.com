"use server";

import { currentUser } from "@clerk/nextjs/server";
import { prisma, UserRole, VerificationTier } from "@fnm/database";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { needsOnboarding } from "@/lib/onboarding";
import { usernameSchema, usernameTaken } from "@/lib/username";
import { routes } from "@/lib/routes";

const optional = (max: number) => z.string().trim().max(max);
const schema = z.object({
  username: usernameSchema,
  role: z.enum(["client", "talent"]),
  firstName: z.string().trim().min(1).max(50),
  lastName: z.string().trim().min(1).max(50),
  city: optional(100),
  headline: optional(120),
  skills: z.array(z.string().min(1).max(64)).max(5),
  intent: z.enum(["post", ""]).catch(""),
});

export async function completeOnboarding(_previous: { error: string }, form: FormData) {
  const user = await getCurrentUser();
  if (!user) return { error: "Your session has expired. Sign in again to finish setting up." };

  const data = schema.safeParse({
    username: form.get("username"),
    role: form.get("role"),
    firstName: form.get("firstName"),
    lastName: form.get("lastName"),
    city: form.get("city") ?? "",
    headline: form.get("headline") ?? "",
    skills: [...new Set(form.getAll("skills"))],
    intent: form.get("intent"),
  });
  if (!data.success && data.error.issues[0]?.path[0] === "username")
    return { error: data.error.issues[0].message };
  if (!data.success)
    return { error: "Check your name and profile details, and select up to five skills." };
  const { username, role, firstName, lastName, city, headline, skills, intent } = data.data;
  const target = intent === "post" && role === "client" ? routes.postJob : routes.dashboard;
  if (!needsOnboarding(user)) redirect(user.role === UserRole.CLIENT ? target : routes.dashboard);

  try {
    const taken = await prisma.user.findFirst({
      where: { id: { not: user.id }, username: { equals: username, mode: "insensitive" } },
      select: { id: true },
    });
    if (taken) return { error: "That username is taken. Try another." };
    const clerkUser = role === "talent" ? await currentUser() : null;
    const verified = clerkUser?.primaryEmailAddress?.verification?.status === "verified";
    const savedRole = await prisma.$transaction(
      async (tx) => {
        const claimed = await tx.user.updateMany({
          where: {
            id: user.id,
            role: { not: UserRole.ADMIN },
            clientProfile: null,
            talentProfile: null,
          },
          data: {
            username,
            firstName,
            lastName,
            city: city || null,
            role: role === "client" ? UserRole.CLIENT : UserRole.TALENT,
          },
        });
        if (!claimed.count)
          return (await tx.user.findUnique({ where: { id: user.id }, select: { role: true } }))?.role;
        if (role === "client") {
          await tx.clientProfile.create({ data: { userId: user.id } });
          return UserRole.CLIENT;
        }
        const found = await tx.skill.findMany({ where: { id: { in: skills } }, select: { id: true } });
        await tx.talentProfile.create({
          data: {
            userId: user.id,
            headline: headline || null,
            verificationTier: verified ? VerificationTier.EMAIL : VerificationTier.UNVERIFIED,
            skills: { create: found.map((skill) => ({ skillId: skill.id })) },
          },
        });
        return UserRole.TALENT;
      },
      { isolationLevel: "Serializable" },
    );
    if (savedRole !== UserRole.CLIENT && target === routes.postJob)
      return { error: "Your freelancer workspace is already set up. Open it from the menu." };
  } catch (error) {
    if (usernameTaken(error)) return { error: "That username is taken. Try another." };
    return { error: "We couldn’t save your setup. Your choices are still here. Try again." };
  }
  redirect(target);
}
