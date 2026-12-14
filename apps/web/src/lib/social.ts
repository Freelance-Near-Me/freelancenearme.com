export function portfolioLinkLabel(value: string) {
  try {
    const host = new URL(value).hostname.toLowerCase();
    if (host === "tiktok.com" || host.endsWith(".tiktok.com")) return "Watch on TikTok";
    if (host === "instagram.com" || host.endsWith(".instagram.com")) return "View on Instagram";
    if (host === "youtube.com" || host.endsWith(".youtube.com") || host === "youtu.be")
      return "Watch on YouTube";
  } catch {}
  return "View project";
}

export function tiktokVideoId(value: string) {
  try {
    const { protocol, hostname, pathname } = new URL(value);
    if (protocol !== "https:" || !["www.tiktok.com", "tiktok.com"].includes(hostname)) return null;
    return pathname.match(/^\/@[a-z0-9._-]+\/video\/(\d{10,24})\/?$/i)?.[1] ?? null;
  } catch {
    return null;
  }
}
