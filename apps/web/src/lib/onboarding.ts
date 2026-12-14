export function onboardingPath(intent?: string, role?: string) {
  const params = new URLSearchParams();
  if (intent === "post") params.set("intent", intent);
  if (role === "client" || role === "talent") params.set("role", role);
  return params.size ? `/onboarding?${params}` : "/onboarding";
}

export function needsOnboarding(user: { role: string; clientProfile: unknown; talentProfile: unknown }) {
  return user.role !== "ADMIN" && !user.clientProfile && !user.talentProfile;
}
