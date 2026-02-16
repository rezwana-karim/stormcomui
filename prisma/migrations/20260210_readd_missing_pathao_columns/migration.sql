-- Add missing Pathao columns back to Order table
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "pathaoConsignmentId" TEXT;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "pathaoTrackingCode" TEXT;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "pathaoStatus" TEXT;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "pathaoCityId" INTEGER;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "pathaoZoneId" INTEGER;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "pathaoAreaId" INTEGER;
