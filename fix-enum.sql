-- Step 1: Add enum values only (separate transaction)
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
