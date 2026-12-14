const channels = [
  {
    label: "LinkedIn", icon: "linkedin",
    url: "https://www.linkedin.com/company/freelance-near-me/",
    host: "linkedin.com",
  },
  { label: "Facebook", icon: "facebook", url: process.env.SOCIAL_FACEBOOK_URL || "https://www.facebook.com/freelancenearme/", host: "facebook.com" },
  { label: "Instagram", icon: "instagram", url: process.env.SOCIAL_INSTAGRAM_URL || "https://www.instagram.com/freelancenearme/", host: "instagram.com" },
  { label: "Threads", icon: "threads", url: "https://www.threads.com/@freelancenearme", host: "threads.com" },
  { label: "TikTok", icon: "tiktok", url: process.env.SOCIAL_TIKTOK_URL, host: "tiktok.com" },
];

export function brandSocialLinks() {
  return channels.flatMap(({ label, icon, url, host }) => {
    if (!url) return [];
    try {
      const link = new URL(url);
      const platform = link.hostname === host || link.hostname === `www.${host}`;
      if (
        link.protocol !== "https:" ||
        !platform ||
        link.pathname === "/" ||
        link.username ||
        link.password
      )
        return [];
      return [{ label, icon, href: link.href }];
    } catch {
      return [];
    }
  });
}
