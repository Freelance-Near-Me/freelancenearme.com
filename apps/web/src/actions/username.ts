"use server";

import { prisma } from "@fnm/database";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { routes } from "@/lib/routes";
import { usernameSchema, usernameTaken } from "@/lib/username";

export async function changeUsername(_state: { error: string; username?: string }, data: FormData) {
  const user = await requireUser();
  const parsed = usernameSchema.safeParse(data.get("username"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const username = parsed.data;
  try {
    const taken = await prisma.user.findFirst({
      where: { id: { not: user.id }, username: { equals: username, mode: "insensitive" } },
      select: { id: true },
    });
    if (taken) return { error: "That username is taken. Try another." };
    await prisma.user.update({ where: { id: user.id }, data: { username } });
  } catch (error) {
    return {
      error: usernameTaken(error)
        ? "That username is taken. Try another."
        : "Couldn’t change your username. Try again.",
    };
  }
  revalidatePath(routes.profile);
  revalidatePath(routes.freelancer(user.username));
  revalidatePath(routes.freelancer(username));
  revalidatePath("/freelancers/share/" + user.id);
  return { error: "", username };
}
