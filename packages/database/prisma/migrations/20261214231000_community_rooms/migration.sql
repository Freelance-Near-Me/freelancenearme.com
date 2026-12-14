CREATE TABLE IF NOT EXISTS "RoomPost" (
  "id" TEXT PRIMARY KEY,
  "authorId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "room" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "RoomPost_room_createdAt_idx" ON "RoomPost"("room", "createdAt");
CREATE INDEX IF NOT EXISTS "RoomPost_authorId_createdAt_idx" ON "RoomPost"("authorId", "createdAt");
