-- AlterTable
ALTER TABLE "PortfolioItem" ADD COLUMN "creditPermitted" BOOLEAN NOT NULL DEFAULT false;

-- CreateEnum
CREATE TYPE "PilotRequestStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'REVIEWING', 'AWAITING_REPLIES', 'QUOTED', 'BOOKED', 'COMPLETED', 'CANCELLED', 'EXPIRED', 'NO_MATCH');

-- CreateEnum
CREATE TYPE "PilotShareApproval" AS ENUM ('PENDING', 'APPROVED');

-- CreateEnum
CREATE TYPE "PilotReplyStatus" AS ENUM ('QUOTED', 'DECLINED', 'QUESTION');

-- CreateEnum
CREATE TYPE "PilotOutboxStatus" AS ENUM ('PENDING', 'SANDBOX_RECORDED', 'SENT', 'FAILED', 'SKIPPED');

-- CreateTable
CREATE TABLE "PilotMarket" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "cityName" TEXT,
    "countryCode" TEXT,
    "categorySlug" TEXT NOT NULL DEFAULT 'event-photography',
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "queueStaffed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PilotMarket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PilotRequest" (
    "id" TEXT NOT NULL,
    "marketId" TEXT NOT NULL,
    "buyerId" TEXT,
    "draftTokenHash" TEXT,
    "status" "PilotRequestStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "rawInput" TEXT,
    "city" TEXT,
    "countryCode" TEXT,
    "approximateArea" TEXT,
    "eventDate" TEXT,
    "startLocal" TEXT,
    "endLocal" TEXT,
    "timezone" TEXT,
    "startUtc" TIMESTAMP(3),
    "endUtc" TIMESTAMP(3),
    "eventType" TEXT,
    "deliverables" TEXT,
    "turnaround" TEXT,
    "usage" TEXT,
    "budgetMinor" INTEGER,
    "currency" TEXT,
    "requestQuotes" BOOLEAN NOT NULL DEFAULT false,
    "travelRadiusKm" INTEGER,
    "venuePrivate" TEXT,
    "contactPrivate" TEXT,
    "shareApproval" "PilotShareApproval" NOT NULL DEFAULT 'PENDING',
    "shareApprovedAt" TIMESTAMP(3),
    "approvedVersion" INTEGER,
    "shareMax" INTEGER NOT NULL DEFAULT 3,
    "idempotencyKey" TEXT,
    "ownerId" TEXT,
    "outcomeNote" TEXT,
    "submittedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PilotRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PilotQuote" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "totalMinor" INTEGER NOT NULL,
    "currency" TEXT NOT NULL,
    "inclusions" TEXT NOT NULL,
    "travel" TEXT,
    "deliveryDate" TEXT,
    "usageTerms" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3),
    "recordedById" TEXT,
    "invalidatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PilotQuote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PilotReply" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "responderLabel" TEXT NOT NULL,
    "provenance" TEXT NOT NULL,
    "responseStatus" "PilotReplyStatus" NOT NULL,
    "quoteId" TEXT,
    "recordedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PilotReply_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PilotShortlistEntry" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "providerId" TEXT,
    "label" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "selectedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PilotShortlistEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PilotEvent" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "actorId" TEXT,
    "type" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PilotEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PilotOutbox" (
    "id" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "status" "PilotOutboxStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "recordedAt" TIMESTAMP(3),

    CONSTRAINT "PilotOutbox_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PilotMarket_slug_key" ON "PilotMarket"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "PilotRequest_draftTokenHash_key" ON "PilotRequest"("draftTokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "PilotRequest_idempotencyKey_key" ON "PilotRequest"("idempotencyKey");

-- CreateIndex
CREATE INDEX "PilotRequest_status_submittedAt_idx" ON "PilotRequest"("status", "submittedAt");

-- CreateIndex
CREATE INDEX "PilotRequest_buyerId_idx" ON "PilotRequest"("buyerId");

-- CreateIndex
CREATE INDEX "PilotRequest_marketId_idx" ON "PilotRequest"("marketId");

-- CreateIndex
CREATE INDEX "PilotRequest_ownerId_idx" ON "PilotRequest"("ownerId");

-- CreateIndex
CREATE INDEX "PilotQuote_requestId_version_idx" ON "PilotQuote"("requestId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "PilotReply_quoteId_key" ON "PilotReply"("quoteId");

-- CreateIndex
CREATE INDEX "PilotReply_requestId_createdAt_idx" ON "PilotReply"("requestId", "createdAt");

-- CreateIndex
CREATE INDEX "PilotShortlistEntry_requestId_idx" ON "PilotShortlistEntry"("requestId");

-- CreateIndex
CREATE INDEX "PilotEvent_requestId_createdAt_idx" ON "PilotEvent"("requestId", "createdAt");

-- CreateIndex
CREATE INDEX "PilotEvent_actorId_type_createdAt_idx" ON "PilotEvent"("actorId", "type", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "PilotOutbox_idempotencyKey_key" ON "PilotOutbox"("idempotencyKey");

-- CreateIndex
CREATE INDEX "PilotOutbox_status_createdAt_idx" ON "PilotOutbox"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "PilotRequest" ADD CONSTRAINT "PilotRequest_marketId_fkey" FOREIGN KEY ("marketId") REFERENCES "PilotMarket"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PilotRequest" ADD CONSTRAINT "PilotRequest_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PilotRequest" ADD CONSTRAINT "PilotRequest_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PilotQuote" ADD CONSTRAINT "PilotQuote_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "PilotRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PilotQuote" ADD CONSTRAINT "PilotQuote_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PilotReply" ADD CONSTRAINT "PilotReply_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "PilotRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PilotReply" ADD CONSTRAINT "PilotReply_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "PilotQuote"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PilotReply" ADD CONSTRAINT "PilotReply_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PilotShortlistEntry" ADD CONSTRAINT "PilotShortlistEntry_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "PilotRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PilotShortlistEntry" ADD CONSTRAINT "PilotShortlistEntry_selectedById_fkey" FOREIGN KEY ("selectedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PilotEvent" ADD CONSTRAINT "PilotEvent_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "PilotRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PilotEvent" ADD CONSTRAINT "PilotEvent_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Worldwide event photography, acquisition off until staff turn the queue on.
INSERT INTO "PilotMarket" (
    "id",
    "slug",
    "label",
    "cityName",
    "countryCode",
    "categorySlug",
    "enabled",
    "queueStaffed",
    "createdAt",
    "updatedAt"
) VALUES (
    'market_worldwide',
    'worldwide',
    'Worldwide',
    NULL,
    NULL,
    'event-photography',
    false,
    false,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);
