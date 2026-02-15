/*
  Warnings:

  - You are about to drop the column `provider` on the `PaymentAttempt` table. All the data in the column will be lost.
  - You are about to alter the column `amount` on the `PaymentAttempt` table. The data in that column could be lost. The data in that column will be cast from `DoublePrecision` to `Integer`.
  - The `metadata` column on the `PaymentAttempt` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - A unique constraint covering the columns `[sslcommerzTransactionId]` on the table `PaymentAttempt` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `gateway` to the `PaymentAttempt` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey (conditional - only drop if exists)
DO $$ BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'WebhookDelivery_webhookId_fkey'
    ) THEN
        ALTER TABLE "WebhookDelivery" DROP CONSTRAINT "WebhookDelivery_webhookId_fkey";
    END IF;
END $$;

-- AlterTable
ALTER TABLE "PaymentAttempt" DROP COLUMN "provider",
ADD COLUMN     "errorMessage" TEXT,
ADD COLUMN     "gateway" "PaymentGateway" NOT NULL,
ADD COLUMN     "method" "PaymentMethod" NOT NULL DEFAULT 'CREDIT_CARD',
ADD COLUMN     "paidAt" TIMESTAMP(3),
ADD COLUMN     "sslcommerzTransactionId" TEXT,
ALTER COLUMN "amount" SET DATA TYPE INTEGER,
DROP COLUMN "metadata",
ADD COLUMN     "metadata" JSONB DEFAULT '{}';

-- CreateTable
CREATE TABLE "payment_configurations" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "gateway" "PaymentGateway" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "isTestMode" BOOLEAN NOT NULL DEFAULT true,
    "config" JSONB NOT NULL DEFAULT '{}',
    "platformFeePercent" DOUBLE PRECISION NOT NULL DEFAULT 0.03,
    "platformFeeFixed" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_configurations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_revenue" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "feeType" TEXT NOT NULL DEFAULT 'TRANSACTION',
    "currency" TEXT NOT NULL DEFAULT 'BDT',
    "status" TEXT NOT NULL DEFAULT 'COLLECTED',
    "metadata" JSONB DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "platform_revenue_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "payment_configurations_organizationId_isActive_idx" ON "payment_configurations"("organizationId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "payment_configurations_organizationId_gateway_key" ON "payment_configurations"("organizationId", "gateway");

-- CreateIndex
CREATE INDEX "platform_revenue_organizationId_createdAt_idx" ON "platform_revenue"("organizationId", "createdAt");

-- CreateIndex
CREATE INDEX "platform_revenue_orderId_idx" ON "platform_revenue"("orderId");

-- CreateIndex
CREATE INDEX "platform_revenue_status_idx" ON "platform_revenue"("status");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentAttempt_sslcommerzTransactionId_key" ON "PaymentAttempt"("sslcommerzTransactionId");

-- CreateIndex
CREATE INDEX "PaymentAttempt_sslcommerzTransactionId_idx" ON "PaymentAttempt"("sslcommerzTransactionId");

-- AddForeignKey
ALTER TABLE "payment_configurations" ADD CONSTRAINT "payment_configurations_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_revenue" ADD CONSTRAINT "platform_revenue_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_revenue" ADD CONSTRAINT "platform_revenue_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
