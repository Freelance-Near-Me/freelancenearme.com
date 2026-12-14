const channels = [
  {
    label: "LinkedIn",
    url: "https://www.linkedin.com/company/freelance-near-me/",
    host: "linkedin.com",
  },
  { label: "Facebook", url: process.env.SOCIAL_FACEBOOK_URL, host: "facebook.com" },
  { label: "Instagram", url: process.env.SOCIAL_INSTAGRAM_URL, host: "instagram.com" },
  { label: "TikTok", url: process.env.SOCIAL_TIKTOK_URL, host: "tiktok.com" },
];

export function brandSocialLinks() {
  return channels.flatMap(({ label, url, host }) => {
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
      return [{ label, href: link.href }];
    } catch {
      return [];
    }
  });
}
