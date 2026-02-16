-- CreateEnum
CREATE TYPE "ShippingStatus" AS ENUM ('PENDING', 'PROCESSING', 'SHIPPED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED', 'RETURNED', 'CANCELLED');

-- AlterTable
ALTER TABLE "Store" ADD COLUMN "pathaoClientId" TEXT,
ADD COLUMN "pathaoClientSecret" TEXT,
ADD COLUMN "pathaoRefreshToken" TEXT,
ADD COLUMN "pathaoStoreId" INTEGER,
ADD COLUMN "pathaoMode" TEXT DEFAULT 'sandbox';

-- AlterTable
ALTER TABLE "Order" ADD COLUMN "shippingStatus" "ShippingStatus" NOT NULL DEFAULT 'PENDING',
ADD COLUMN "shippedAt" TIMESTAMP(3);
