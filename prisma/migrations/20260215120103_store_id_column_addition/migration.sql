/*
  Warnings:

  - You are about to drop the `payment_configurations` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `platform_revenue` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "payment_configurations" DROP CONSTRAINT "payment_configurations_organizationId_fkey";

-- DropForeignKey
ALTER TABLE "platform_revenue" DROP CONSTRAINT "platform_revenue_orderId_fkey";

-- DropForeignKey
ALTER TABLE "platform_revenue" DROP CONSTRAINT "platform_revenue_organizationId_fkey";

-- DropTable
DROP TABLE "payment_configurations";

-- DropTable
DROP TABLE "platform_revenue";

-- CreateTable
CREATE TABLE "PaymentConfiguration" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "storeId" TEXT,
    "gateway" "PaymentGateway" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "isTestMode" BOOLEAN NOT NULL DEFAULT true,
    "config" JSONB NOT NULL DEFAULT '{}',
    "platformFeePercent" DOUBLE PRECISION NOT NULL DEFAULT 0.03,
    "platformFeeFixed" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PaymentConfiguration_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PaymentConfiguration_organizationId_isActive_idx" ON "PaymentConfiguration"("organizationId", "isActive");

-- CreateIndex
CREATE INDEX "PaymentConfiguration_storeId_gateway_isActive_idx" ON "PaymentConfiguration"("storeId", "gateway", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentConfiguration_organizationId_gateway_key" ON "PaymentConfiguration"("organizationId", "gateway");

-- AddForeignKey
ALTER TABLE "PaymentConfiguration" ADD CONSTRAINT "PaymentConfiguration_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentConfiguration" ADD CONSTRAINT "PaymentConfiguration_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;
