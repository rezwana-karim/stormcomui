-- CreateEnum
CREATE TYPE "ConversionEventStatus" AS ENUM ('PENDING', 'SENT', 'FAILED', 'DUPLICATE', 'EXHAUSTED');

-- DropIndex
DROP INDEX "Customer_storeId_createdAt_idx";

-- DropIndex
DROP INDEX "Customer_storeId_lastOrderAt_totalOrders_idx";

-- DropIndex
DROP INDEX "Customer_storeId_totalSpent_idx";

-- DropIndex
DROP INDEX "Order_storeId_paymentStatus_createdAt_idx";

-- DropIndex
DROP INDEX "Product_name_idx";

-- DropIndex
DROP INDEX "Product_storeId_isFeatured_status_idx";

-- DropIndex
DROP INDEX "Product_storeId_price_status_idx";

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "pathaoAreaId" INTEGER,
ADD COLUMN     "pathaoCityId" INTEGER,
ADD COLUMN     "pathaoConsignmentId" TEXT,
ADD COLUMN     "pathaoStatus" TEXT,
ADD COLUMN     "pathaoTrackingCode" TEXT,
ADD COLUMN     "pathaoZoneId" INTEGER;

-- AlterTable (REMOVED: provider column was dropped in 20251219200234_add_sslcommerz_payment_support)
-- ALTER TABLE "PaymentAttempt" ALTER COLUMN "provider" SET DEFAULT 'MANUAL';

-- AlterTable
ALTER TABLE "Product" ALTER COLUMN "courierPriceInsideDhaka" DROP NOT NULL,
ALTER COLUMN "courierPriceOutsideDhaka" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Store" ALTER COLUMN "country" SET DEFAULT 'BD',
ALTER COLUMN "currency" SET DEFAULT 'BDT',
ALTER COLUMN "timezone" SET DEFAULT 'Asia/Dhaka',
ALTER COLUMN "locale" SET DEFAULT 'bn';

-- CreateTable
CREATE TABLE "facebook_conversion_events" (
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

-- CreateIndex
CREATE UNIQUE INDEX "facebook_conversion_events_eventId_key" ON "facebook_conversion_events"("eventId");

-- CreateIndex
CREATE INDEX "facebook_conversion_events_integrationId_status_idx" ON "facebook_conversion_events"("integrationId", "status");

-- CreateIndex
CREATE INDEX "facebook_conversion_events_organizationId_status_idx" ON "facebook_conversion_events"("organizationId", "status");

-- CreateIndex
CREATE INDEX "facebook_conversion_events_status_nextRetryAt_idx" ON "facebook_conversion_events"("status", "nextRetryAt");

-- CreateIndex
CREATE INDEX "facebook_conversion_events_eventName_createdAt_idx" ON "facebook_conversion_events"("eventName", "createdAt");

-- CreateIndex
CREATE INDEX "facebook_conversion_events_createdAt_idx" ON "facebook_conversion_events"("createdAt");

-- AddForeignKey
ALTER TABLE "facebook_conversion_events" ADD CONSTRAINT "facebook_conversion_events_integrationId_fkey" FOREIGN KEY ("integrationId") REFERENCES "facebook_integrations"("id") ON DELETE SET NULL ON UPDATE CASCADE;
