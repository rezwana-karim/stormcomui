-- Change subscriptionPlan column from "SubscriptionPlan" enum to "SubscriptionPlanTier" enum
-- First, drop the default constraint
ALTER TABLE "Store" 
ALTER COLUMN "subscriptionPlan" DROP DEFAULT;

-- Alter the column to use text temporarily (to avoid enum constraint issues)
ALTER TABLE "Store" 
ALTER COLUMN "subscriptionPlan" TYPE TEXT;

-- Cast text back to the new enum type
ALTER TABLE "Store" 
ALTER COLUMN "subscriptionPlan" TYPE "SubscriptionPlanTier" USING "subscriptionPlan"::"SubscriptionPlanTier";

-- Set the default back
ALTER TABLE "Store" 
ALTER COLUMN "subscriptionPlan" SET DEFAULT 'FREE'::text::"SubscriptionPlanTier";

-- Update subscriptionStatus to be nullable since we're moving to the new subscription model
ALTER TABLE "Store" 
ALTER COLUMN "subscriptionStatus" DROP NOT NULL;

-- Drop the old enum if it's no longer in use
DROP TYPE IF EXISTS "SubscriptionPlan";
