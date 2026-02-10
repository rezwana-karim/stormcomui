-- Add missing DiscountType enum values (NONE, FIXED_AMOUNT)
-- Note: Must add enum values BEFORE 20260210_fix_discount_type_enum migration runs

-- First check if DiscountType enum exists
DO $$ 
BEGIN
  -- Check if enum exists and has the value already
  IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'DiscountType') THEN
    -- Add NONE if not exists
    IF NOT EXISTS (
      SELECT 1 FROM pg_enum e
      JOIN pg_type t ON e.enumtypid = t.oid
      WHERE t.typname = 'DiscountType' AND e.enumlabel = 'NONE'
    ) THEN
      ALTER TYPE "DiscountType" ADD VALUE 'NONE';
    END IF;
    
    -- Add FIXED_AMOUNT if not exists
    IF NOT EXISTS (
      SELECT 1 FROM pg_enum e
      JOIN pg_type t ON e.enumtypid = t.oid
      WHERE t.typname = 'DiscountType' AND e.enumlabel = 'FIXED_AMOUNT'
    ) THEN
      ALTER TYPE "DiscountType" ADD VALUE 'FIXED_AMOUNT';
    END IF;
  END IF;
END $$;

-- Now add discount columns to Product table
ALTER TABLE "Product" 
  ADD COLUMN IF NOT EXISTS "discountType" "DiscountType" NOT NULL DEFAULT 'NONE',
  ADD COLUMN IF NOT EXISTS "discountValue" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "discountStartDate" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "discountEndDate" TIMESTAMP(3);

-- Add discount columns to ProductVariant table
ALTER TABLE "ProductVariant"
  ADD COLUMN IF NOT EXISTS "discountType" "DiscountType" NOT NULL DEFAULT 'NONE',
  ADD COLUMN IF NOT EXISTS "discountValue" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "discountStartDate" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "discountEndDate" TIMESTAMP(3);
