-- Create SSLCommerz payment configuration for Demo Store organization
-- Run this in Prisma Studio or directly in database

-- First, let's check what organizations exist
-- SELECT id, name FROM "Organization";

-- Demo Company organization ID: cmjd8zsuj0001kaw4sz2100nq

INSERT INTO "PaymentConfiguration" (
  "id",
  "organizationId", 
  "gateway",
  "isActive",
  "isTestMode",
  "config",
  "createdAt",
  "updatedAt"
)
VALUES (
  gen_random_uuid(),
  'cmjd8zsuj0001kaw4sz2100nq', -- Demo Company organization ID
  'SSLCOMMERZ',
  true,
  true,
  '{"storeId": "codes69458c0f36077", "storePassword": "codes69458c0f36077@ssl"}'::jsonb,
  NOW(),
  NOW()
)
ON CONFLICT DO NOTHING;

-- Verify the configuration was created
-- SELECT * FROM "PaymentConfiguration" WHERE gateway = 'SSLCOMMERZ';
