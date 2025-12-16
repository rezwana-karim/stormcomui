-- CreateEnum
CREATE TYPE "DraftStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- DropForeignKey
ALTER TABLE "WebhookDelivery" DROP CONSTRAINT "WebhookDelivery_webhookId_fkey";

-- AlterTable
ALTER TABLE "Store" ADD COLUMN     "configVersion" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "sectionOrder" TEXT;

-- CreateTable
CREATE TABLE "storefront_drafts" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "configJson" TEXT NOT NULL,
    "status" "DraftStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdBy" TEXT NOT NULL,
    "publishedBy" TEXT,
    "publishedAt" TIMESTAMP(3),
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "storefront_drafts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "storefront_drafts_storeId_status_idx" ON "storefront_drafts"("storeId", "status");

-- CreateIndex
CREATE INDEX "storefront_drafts_storeId_createdAt_idx" ON "storefront_drafts"("storeId", "createdAt");

-- CreateIndex
CREATE INDEX "storefront_drafts_status_idx" ON "storefront_drafts"("status");

-- AddForeignKey
ALTER TABLE "storefront_drafts" ADD CONSTRAINT "storefront_drafts_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;
