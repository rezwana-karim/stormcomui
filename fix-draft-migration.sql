-- Safely add enum values if they don't exist
DO $$ 
BEGIN
  -- Add FIXED if not exists
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum e
    JOIN pg_type t ON e.enumtypid = t.oid
    WHERE t.typname = 'DiscountType' AND e.enumlabel = 'FIXED'
  ) THEN
    ALTER TYPE "DiscountType" ADD VALUE 'FIXED';
  END IF;
  
  -- Add FREE_SHIPPING if not exists
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum e
    JOIN pg_type t ON e.enumtypid = t.oid
    WHERE t.typname = 'DiscountType' AND e.enumlabel = 'FREE_SHIPPING'
  ) THEN
    ALTER TYPE "DiscountType" ADD VALUE 'FREE_SHIPPING';
  END IF;
END $$;

-- AlterTable
ALTER TABLE "Store" ADD COLUMN IF NOT EXISTS "storefrontConfigDraft" TEXT;
ALTER TABLE "Store" ADD COLUMN IF NOT EXISTS "storefrontConfigVersions" TEXT;
