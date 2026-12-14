import { get } from "@vercel/blob";
import { prisma } from "@fnm/database";
import { getCurrentUser } from "@/lib/auth";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401 });
  const { id } = await params;
  const file = await prisma.deliverable.findFirst({
    where: { id, contract: { OR: [{ clientId: user.id }, { talentId: user.id }] } },
    select: { fileUrl: true, fileName: true },
  });
  if (!file) return new Response(null, { status: 404 });
  const url = new URL(file.fileUrl);
  if (url.protocol !== "https:" || !url.hostname.endsWith(".private.blob.vercel-storage.com"))
    return new Response(null, { status: 404 });
  const blob = await get(file.fileUrl, { access: "private" });
  if (blob?.statusCode !== 200) return new Response(null, { status: 404 });
  return new Response(blob.stream, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition":
        "attachment; filename*=UTF-8''" + encodeURIComponent(file.fileName).replace(/'/g, "%27"),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
