-- Add missing Pathao fields to Store table
ALTER TABLE "Store" ADD COLUMN IF NOT EXISTS "pathaoAccessToken" TEXT;
ALTER TABLE "Store" ADD COLUMN IF NOT EXISTS "pathaoEnabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Store" ADD COLUMN IF NOT EXISTS "pathaoPassword" TEXT;
ALTER TABLE "Store" ADD COLUMN IF NOT EXISTS "pathaoStoreName" TEXT;
ALTER TABLE "Store" ADD COLUMN IF NOT EXISTS "pathaoTokenExpiry" TIMESTAMP(3);
ALTER TABLE "Store" ADD COLUMN IF NOT EXISTS "pathaoUsername" TEXT;
