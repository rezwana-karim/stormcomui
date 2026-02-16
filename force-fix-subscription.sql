-- Force convert subscriptionPlan from enum to TEXT by creating a new column
-- Step 1: Add a temporary TEXT column
ALTER TABLE "Store" ADD COLUMN "subscriptionPlan_temp" TEXT;

-- Step 2: Copy data from enum column to text column, converting enum to text
UPDATE "Store" SET "subscriptionPlan_temp" = "subscriptionPlan"::text;

-- Step 3: Drop the old enum column
ALTER TABLE "Store" DROP COLUMN "subscriptionPlan";

-- Step 4: Rename the temporary column to the original name
ALTER TABLE "Store" RENAME COLUMN "subscriptionPlan_temp" TO "subscriptionPlan";

-- Step 5: Set NOT NULL constraint
ALTER TABLE "Store" ALTER COLUMN "subscriptionPlan" SET NOT NULL;

-- Step 6: Set the default value
ALTER TABLE "Store" ALTER COLUMN "subscriptionPlan" SET DEFAULT 'FREE';

-- Step 7: Also fix subscriptionStatus to allow NULL (as per schema)
ALTER TABLE "Store" ALTER COLUMN "subscriptionStatus" DROP NOT NULL;
