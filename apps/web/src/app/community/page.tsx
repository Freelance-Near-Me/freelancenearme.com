import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@fnm/database";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { SUPPORT_EMAIL } from "@/lib/site";

export const metadata = { title: "Community rooms", robots: { index: false } };
export const dynamic = "force-dynamic";
const rooms = [
  ["introductions","Introductions","What do you do, and where do you work?"],
  ["feedback","Portfolio feedback","What part of your work would you like a second opinion on?"],
  ["business","Running a business","Ask about pricing, proposals or working with clients."],
  ["local","Local collaborations","Looking for a creative partner in your city?"]
];
function roomFor(value: unknown) {
  return rooms.find(([key]) => key === value) ?? rooms[0];
}
const url = (room: string) => "/community?room=" + room;

async function publish(data: FormData) {
  "use server";
  const user = await requireUser();
  const [room] = roomFor(data.get("room"));
  const body = String(data.get("body") ?? "").trim();
  if (!body || body.length > 800 || /https?:|www\.|\S+@\S+\.\S+/i.test(body))
    redirect(url(room) + "&notice=invalid");
  const result = await prisma.$transaction(async tx => {
    // Existing Vercel installations generate the client without running migrations.
    const [state] = await tx.$queryRaw<{ready:boolean}[]>`SELECT to_regclass('"RoomPost"') IS NOT NULL AS ready`;
    if (!state.ready) {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(18273091)`;
      await tx.$executeRaw`CREATE TABLE IF NOT EXISTS "RoomPost" (
  "id" TEXT PRIMARY KEY,
  "authorId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "room" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
)`;
      await tx.$executeRaw`CREATE INDEX IF NOT EXISTS "RoomPost_room_createdAt_idx" ON "RoomPost"("room", "createdAt")`;
      await tx.$executeRaw`CREATE INDEX IF NOT EXISTS "RoomPost_authorId_createdAt_idx" ON "RoomPost"("authorId", "createdAt")`;
    }
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${user.id}))`;
    const recent = await tx.roomPost.count({ where: { authorId:user.id, createdAt:{ gte:new Date(Date.now()-30000) } } });
    if (recent) return "slow";
    await tx.roomPost.create({ data:{ room, body, authorId:user.id } });
    return "sent";
  }).catch(() => "error");
  redirect(url(room) + "&notice=" + result);
}

async function remove(data: FormData) {
  "use server";
  const user = await requireUser();
  const [room] = roomFor(data.get("room"));
  await prisma.roomPost.deleteMany({where:{ id:String(data.get("id")), room,
    ...(user.role === "ADMIN" ? {} : { authorId:user.id }) }});
  redirect(url(room));
}

async function messages(room:string) {
  const [state] = await prisma.$queryRaw<{ready:boolean}[]>`SELECT to_regclass('"RoomPost"') IS NOT NULL AS ready`;
  if (!state.ready) return [];
  return prisma.roomPost.findMany({ where:{ room }, orderBy:{createdAt:"desc"}, take:50,
    include:{author:{select:{username:true}}} });
}

export default async function Community({ searchParams }: { searchParams: Promise<{room?:string;notice?:string}> }) {
  const {room: requested,notice} = await searchParams;
  const [room,title,prompt] = roomFor(requested);
  const user = await getCurrentUser();
  const posts = user ? await messages(room).catch(() => null) : [];
  return <div className="mx-auto max-w-5xl px-5 py-12">
    <p className="eyebrow">Community</p>
    <h1 className="my-4 text-5xl font-bold tracking-tighter">Community rooms</h1>
    <p>Meet other members, ask a question or share what you’ve learnt.</p>
    <div className="mt-9 grid gap-8 md:grid-cols-[240px_1fr]">
      <nav aria-label="Rooms">{rooms.map(([key,label]) =>
        <Link key={key} href={url(key)} aria-current={room===key?"page":undefined}
          className="block rounded-lg p-4 font-bold hover:underline aria-[current=page]:bg-ochre-500">{label}</Link>)}</nav>
      <section className="min-w-0">
        <h2 className="text-3xl font-bold tracking-tight">{title}</h2>
        <p className="mt-2 mb-5">{prompt}</p>
        {!user ? <Link className="inline-block rounded-lg bg-black p-4 font-bold text-white"
          href={"/sign-in?redirect_url="+encodeURIComponent(url(room))}>Sign in to read and post →</Link> :
        posts === null ? <p role="alert">This room is temporarily unavailable. Please try again later.</p> : <>
          <form action={publish} key={room} className="space-y-3">
            <input type="hidden" name="room" value={room}/>
            <textarea aria-label="Message" name="body" required maxLength={800} rows={3}
              className="w-full rounded-lg border bg-white p-4" placeholder="Write to the room…"/>
            <p className="text-sm">Visible to all members as @{user.username}. Keep contact details, links and client information private.</p>
            <button className="cursor-pointer rounded-lg bg-black px-5 py-3 font-bold text-white">Post message</button>
            <a className="ml-5 underline" href={url(room)}>Refresh</a>
            {notice && <p role="status">{notice==="slow"?"Please wait 30 seconds between posts.":notice==="invalid"?"Enter up to 800 characters without links or email addresses.":notice==="error"?"Couldn’t post. Please try again.":notice==="sent"?"Message posted.":""}</p>}
          </form>
          {!posts.length && <p className="mt-8 border-t pt-5">No messages yet. Start the conversation.</p>}
          {posts.map(post => <article key={post.id} className="mt-6 border-t pt-5 [overflow-wrap:anywhere]">
            <strong>@{post.author.username}</strong> · <time className="text-sm">{post.createdAt.toLocaleString("en-GB",{timeZone:"UTC"})} UTC</time>
            <p className="my-3 whitespace-pre-wrap">{post.body}</p>
            {user.id===post.authorId || user.role==="ADMIN" ?
              <form action={remove}><input type="hidden" name="room" value={room}/><input type="hidden" name="id" value={post.id}/>
                <button className="cursor-pointer text-sm underline">Delete message</button></form>:null}
            {user.id!==post.authorId && <a className="text-sm underline" href={"mailto:"+SUPPORT_EMAIL+"?subject=Report%20room%20post%20"+post.id}>Report by email</a>}
          </article>)}
        </>}
      </section>
    </div>
  </div>
}
