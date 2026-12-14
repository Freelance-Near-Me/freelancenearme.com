/** Central route helpers — keep URLs consistent across the app. */

export const routes = {
  home: "/",
  jobs: "/jobs",
  job: (slug: string) => `/jobs/${slug}`,
  jobEdit: (slug: string) => `/jobs/${slug}/edit`,
  jobMessages: (slug: string, participantId: string) =>
    `/jobs/${slug}/messages/${participantId}`,
  postJob: "/jobs/post",
  talents: "/talents",
  categories: "/categories",
  category: (slug: string) => `/categories/${slug}`,
  hire: (skillSlug: string) => `/hire/${skillSlug}`,
  freelancer: (username: string) => `/freelancers/${username}`,
  dashboard: "/dashboard",
  inbox: "/inbox",
  inboxThread: (threadId: string) => `/inbox/${threadId}`,
  profile: "/profile",
  notifications: "/notifications",
  transactions: "/settings/transactions",
  contract: (id: string) => `/contracts/${id}`,
  payouts: "/settings/payouts",
  savedSearches: "/saved-searches",
  signIn: "/sign-in",
  signUp: (role?: "client" | "talent") =>
    role ? `/sign-up?role=${role}` : "/sign-up",
  onboarding: "/onboarding",
  pilot: "/pilot/event-photography",
  pilotRequests: "/pilot/requests",
  pilotRequest: (id: string) => `/pilot/requests/${id}`,
  pilotStaff: "/pilot/staff",
} as const;
