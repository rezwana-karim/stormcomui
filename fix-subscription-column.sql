-- Properly convert subscriptionPlan from enum to TEXT
-- Step 1: Drop the default constraint
ALTER TABLE "Store" ALTER COLUMN "subscriptionPlan" DROP DEFAULT;

-- Step 2: Convert the column to TEXT using CAST
ALTER TABLE "Store" ALTER COLUMN "subscriptionPlan" TYPE TEXT USING "subscriptionPlan"::text;

-- Step 3: Set the default back as TEXT
ALTER TABLE "Store" ALTER COLUMN "subscriptionPlan" SET DEFAULT 'FREE';

-- Step 4: Also fix subscriptionStatus to allow NULL (as per schema)
ALTER TABLE "Store" ALTER COLUMN "subscriptionStatus" DROP NOT NULL;
