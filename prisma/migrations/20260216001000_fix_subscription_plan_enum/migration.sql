-- Change subscriptionPlan column from "SubscriptionPlan" enum to TEXT
-- The Prisma schema declares this as String, so the column must be TEXT to match.
-- First, drop the default constraint
ALTER TABLE "Store" 
ALTER COLUMN "subscriptionPlan" DROP DEFAULT;

-- Convert column to TEXT (matching Prisma schema: subscriptionPlan String)
ALTER TABLE "Store" 
ALTER COLUMN "subscriptionPlan" TYPE TEXT;

-- Set the default back as plain text
ALTER TABLE "Store" 
ALTER COLUMN "subscriptionPlan" SET DEFAULT 'FREE';

-- Update subscriptionStatus to be nullable since we're moving to the new subscription model
ALTER TABLE "Store" 
ALTER COLUMN "subscriptionStatus" DROP NOT NULL;

-- Drop the old enum if it's no longer in use
DROP TYPE IF EXISTS "SubscriptionPlan";
