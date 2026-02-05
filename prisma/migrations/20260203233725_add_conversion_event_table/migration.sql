-- CreateEnum (conditionally - skip if already exists)
DO $$ BEGIN
    CREATE TYPE "ConversionEventStatus" AS ENUM ('PENDING', 'SENT', 'FAILED', 'DUPLICATE', 'EXHAUSTED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- AlterTable
ALTER TABLE "Product" ALTER COLUMN "courierPriceInsideDhaka" DROP NOT NULL,
ALTER COLUMN "courierPriceOutsideDhaka" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Store" ALTER COLUMN "country" SET DEFAULT 'BD',
ALTER COLUMN "currency" SET DEFAULT 'BDT',
ALTER COLUMN "timezone" SET DEFAULT 'Asia/Dhaka',
ALTER COLUMN "locale" SET DEFAULT 'bn';

-- CreateTable (conditionally - skip if already exists)
CREATE TABLE IF NOT EXISTS "facebook_conversion_events" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT,
    "integrationId" TEXT,
    "eventName" TEXT NOT NULL,
    "eventTime" INTEGER NOT NULL,
    "eventId" TEXT NOT NULL,
    "eventSourceUrl" TEXT,
    "actionSource" TEXT NOT NULL DEFAULT 'website',
    "userData" TEXT NOT NULL,
    "customData" TEXT,
    "status" "ConversionEventStatus" NOT NULL DEFAULT 'PENDING',
    "response" TEXT,
    "errorMessage" TEXT,
    "errorCode" INTEGER,
    "fbtraceId" TEXT,
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "maxRetries" INTEGER NOT NULL DEFAULT 3,
    "lastRetryAt" TIMESTAMP(3),
    "nextRetryAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "sentAt" TIMESTAMP(3),

    CONSTRAINT "facebook_conversion_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex (conditionally - skip if already exists)
CREATE UNIQUE INDEX IF NOT EXISTS "facebook_conversion_events_eventId_key" ON "facebook_conversion_events"("eventId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "facebook_conversion_events_integrationId_status_idx" ON "facebook_conversion_events"("integrationId", "status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "facebook_conversion_events_organizationId_status_idx" ON "facebook_conversion_events"("organizationId", "status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "facebook_conversion_events_status_nextRetryAt_idx" ON "facebook_conversion_events"("status", "nextRetryAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "facebook_conversion_events_eventName_createdAt_idx" ON "facebook_conversion_events"("eventName", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "facebook_conversion_events_createdAt_idx" ON "facebook_conversion_events"("createdAt");

-- AddForeignKey (conditionally - skip if already exists)
DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'facebook_conversion_events_integrationId_fkey'
    ) THEN
        ALTER TABLE "facebook_conversion_events" ADD CONSTRAINT "facebook_conversion_events_integrationId_fkey" FOREIGN KEY ("integrationId") REFERENCES "facebook_integrations"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;
