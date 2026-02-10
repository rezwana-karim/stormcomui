-- Fix DiscountType enum by recreating it
-- PostgreSQL enums cannot be directly altered, so we must:
-- 1. Remove the default constraint from the column
-- 2. Create a new enum type with correct values
-- 3. Cast the column to the new enum type
-- 4. Drop the old enum
-- 5. Rename the new enum
-- 6. Re-add the default constraint

-- Step 1: Drop the default constraint
ALTER TABLE "DiscountCode" ALTER COLUMN "type" DROP DEFAULT;

-- Step 2: Create new enum with correct values
CREATE TYPE "DiscountType_new" AS ENUM ('PERCENTAGE', 'FIXED', 'FREE_SHIPPING');

-- Step 3: Convert the column to the new enum type
ALTER TABLE "DiscountCode" ALTER COLUMN "type" TYPE "DiscountType_new" USING "type"::text::"DiscountType_new";

-- Step 4: Drop the old enum
DROP TYPE "DiscountType";

-- Step 5: Rename the new enum to the original name
ALTER TYPE "DiscountType_new" RENAME TO "DiscountType";

-- Step 6: Re-add the default constraint
ALTER TABLE "DiscountCode" ALTER COLUMN "type" SET DEFAULT 'PERCENTAGE';
