import { readFile } from "node:fs/promises";
import path from "node:path";

export const alt = "Freelance Near Me";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function SocialCard() {
  const file = await readFile(path.join(process.cwd(), "public/brand/share.png"));
  return new Response(new Uint8Array(file), { headers: { "Content-Type": contentType } });
}
