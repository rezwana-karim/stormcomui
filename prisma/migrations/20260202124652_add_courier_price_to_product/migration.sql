-- DropForeignKey
ALTER TABLE "WebhookDelivery" DROP CONSTRAINT "WebhookDelivery_webhookId_fkey";

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "courierPriceInsideDhaka" DOUBLE PRECISION DEFAULT 0,
ADD COLUMN     "courierPriceOutsideDhaka" DOUBLE PRECISION DEFAULT 0;

-- AlterTable
ALTER TABLE "Store" ALTER COLUMN "country" SET DEFAULT 'BD',
ALTER COLUMN "currency" SET DEFAULT 'BDT',
ALTER COLUMN "timezone" SET DEFAULT 'Asia/Dhaka',
ALTER COLUMN "locale" SET DEFAULT 'bn';

-- CreateIndex
CREATE INDEX "Customer_storeId_totalSpent_idx" ON "Customer"("storeId", "totalSpent");

-- CreateIndex
CREATE INDEX "Customer_storeId_lastOrderAt_totalOrders_idx" ON "Customer"("storeId", "lastOrderAt", "totalOrders");

-- CreateIndex
CREATE INDEX "Customer_storeId_createdAt_idx" ON "Customer"("storeId", "createdAt");

-- CreateIndex
CREATE INDEX "Order_storeId_paymentStatus_createdAt_idx" ON "Order"("storeId", "paymentStatus", "createdAt");

-- CreateIndex
CREATE INDEX "Product_storeId_isFeatured_status_idx" ON "Product"("storeId", "isFeatured", "status");

-- CreateIndex
CREATE INDEX "Product_storeId_price_status_idx" ON "Product"("storeId", "price", "status");

-- CreateIndex
CREATE INDEX "Product_name_idx" ON "Product"("name");
