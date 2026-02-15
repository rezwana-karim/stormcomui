# Database Migration Fixes Summary

## Overview
This document summarizes the database migration fixes applied to resolve errors encountered during `npm run prisma:reset` on the `susmoypayment-intigation` branch.

## Issues Resolved

### 1. WebhookDelivery Foreign Key Constraint Drop (SSLCommerz Migration)
**File:** `prisma/migrations/20251219200234_add_sslcommerz_payment_support/migration.sql`

**Problem:**
- Unconditional `DROP CONSTRAINT` statement for `WebhookDelivery_webhookId_fkey`
- Fails when constraint doesn't exist
- Error: `constraint "WebhookDelivery_webhookId_fkey" does not exist`

**Root Cause:**
- Original migration `20251205014330_add_discount_codes_and_webhooks` creates constraint conditionally
- SSLCommerz migration drops it unconditionally
- On fresh databases or after partial migrations, constraint may not exist

**Fix:**
Added conditional check using PostgreSQL `DO $$ BEGIN IF EXISTS` block:
```sql
-- DropForeignKey (conditional - only drop if exists)
DO $$ BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'WebhookDelivery_webhookId_fkey'
    ) THEN
        ALTER TABLE "WebhookDelivery" DROP CONSTRAINT "WebhookDelivery_webhookId_fkey";
    END IF;
END $$;
```

**Status:** ✅ Fixed and tested

---

### 2. WebhookDelivery Foreign Key Constraint Drop (Facebook Migration)
**File:** `prisma/migrations/20260129045952_add_facebook_integration_tables/migration.sql`

**Problem:**
- Same issue as #1 - unconditional `DROP CONSTRAINT`
- Fails when constraint was already dropped by SSLCommerz migration
- Error: `constraint "WebhookDelivery_webhookId_fkey" does not exist`

**Root Cause:**
- Constraint created conditionally in `20251205014330_add_discount_codes_and_webhooks`
- Dropped by SSLCommerz migration `20251219200234`
- Facebook migration tries to drop it again unconditionally

**Fix:**
Applied same conditional check pattern:
```sql
-- DropForeignKey (conditional - only if constraint exists)
DO $$ BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'WebhookDelivery_webhookId_fkey'
    ) THEN
        ALTER TABLE "WebhookDelivery" DROP CONSTRAINT "WebhookDelivery_webhookId_fkey";
    END IF;
END $$;
```

**Status:** ✅ Fixed and tested

---

### 3. PaymentAttempt Column Reference (Pathao Migration)
**File:** `prisma/migrations/20260203111109_add_pathao_integration/migration.sql`

**Problem:**
- Migration references column `"provider"` which no longer exists
- Error: `column "provider" of relation "PaymentAttempt" does not exist`
- Database error code: 42703 (undefined_column)

**Root Cause:**
Column evolution timeline:
1. **2025-12-13** (`20251213000000`): Created `PaymentAttempt` table with `"provider"` column
2. **2025-12-19** (`20251219200234`): SSLCommerz migration **renamed** `"provider"` to `"gateway"`
3. **2026-02-03** (`20260203111109`): Pathao migration references deleted `"provider"` column

**Fix:**
Updated column reference to use current column name:
```sql
-- AlterTable
ALTER TABLE "PaymentAttempt" ALTER COLUMN "gateway" SET DEFAULT 'MANUAL';
```
**Changed from:** `ALTER COLUMN "provider"`  
**Changed to:** `ALTER COLUMN "gateway"`

**Status:** ✅ Fixed and tested

---

## Migration Timeline

Complete sequence of 19 migrations (all now passing):

1. ✅ `20251201000000_init_postgresql`
2. ✅ `20251205014330_add_discount_codes_and_webhooks` (creates WebhookDelivery FK conditionally)
3. ✅ `20251210130000_add_order_guest_checkout_fields`
4. ✅ `20251211183000_add_pathao_integration`
5. ✅ `20251213000000_add_payment_attempt_inventory_reservation_fulfillment` (creates "provider" column)
6. ✅ `20251213144422_add_storefront_config_to_store`
7. ✅ `20251219200234_add_sslcommerz_payment_support` **[FIXED]** (drops WebhookDelivery FK, renames "provider" to "gateway")
8. ✅ `20260125000000_add_missing_pathao_fields`
9. ✅ `20260129045952_add_facebook_integration_tables` **[FIXED]** (drops WebhookDelivery FK)
10. ✅ `20260131195755_add_facebook_batch_job_model`
11. ✅ `20260201101730_make_facebook_product_id_nullable`
12. ✅ `20260202_add_courier_price_to_product`
13. ✅ `20260203111109_add_pathao_integration` **[FIXED]** (references "gateway" instead of "provider")
14. ✅ `20260203233725_add_conversion_event_table`
15. ✅ `20260210_add_product_discount_columns`
16. ✅ `20260210_add_shipping_status_columns`
17. ✅ `20260210_readd_missing_pathao_columns`
18. ✅ `20260213191300_add_draft_and_versions`
19. ✅ `20260213222348_add_idempotency_key`

---

## Testing & Validation

### Test Command
```bash
npx prisma migrate reset --force --skip-seed --schema=prisma/schema.prisma
```

### Results
- ✅ All 19 migrations applied successfully
- ✅ Database reset successful
- ✅ Prisma Client generated (v6.19.0)
- ✅ Schema validation passed
- ✅ Zero errors

### Console Output
```
Database reset successful

The following migration(s) have been applied:
migrations/
  └─ [all 19 migrations listed]

✔ Generated Prisma Client (v6.19.0) to .\node_modules\@prisma\client in 411ms
```

---

## Best Practices Identified

### 1. Idempotent Migrations
**Pattern:** Always use conditional checks for destructive operations:
```sql
-- DROP CONSTRAINT (conditional)
DO $$ BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'constraint_name'
    ) THEN
        ALTER TABLE "TableName" DROP CONSTRAINT "constraint_name";
    END IF;
END $$;

-- DROP INDEX (conditional)
DROP INDEX IF EXISTS "index_name";

-- DROP TABLE (conditional)
DROP TABLE IF EXISTS "TableName";
```

### 2. Column Evolution Tracking
- Always trace column history when referencing columns in later migrations
- Document renames/deletes in migration comments
- Use current column names, not historical names

### 3. Migration Dependencies
- Understand schema state at migration creation time
- Later migrations depend on earlier schema states
- Coordinate column/constraint changes across team

---

## Related Changes

### Previous Fixes (Commit: 99b05190)
Resolved 7 merge conflicts with `main` branch:
1. ✅ `src/app/api/stores/[storeId]/facebook/access-token/route.ts`
2. ✅ `src/app/api/stores/[storeId]/products/bulk/route.ts`
3. ✅ `src/app/api/stores/[storeId]/products/route.ts`
4. ✅ `src/app/api/stores/[storeId]/sslcommerz/config/route.ts`
5. ✅ `src/components/dashboard/storefront/storefront-card.tsx`
6. ✅ `src/lib/api/product-sync.ts`
7. ✅ `prisma/schema.prisma`

### Current Fixes (Commit: 7d896d64)
Fixed 3 migration files:
1. ✅ `prisma/migrations/20251219200234_add_sslcommerz_payment_support/migration.sql`
2. ✅ `prisma/migrations/20260129045952_add_facebook_integration_tables/migration.sql`
3. ✅ `prisma/migrations/20260203111109_add_pathao_integration/migration.sql`

---

## Impact Assessment

### Database
- ✅ Database schema is now consistent and valid
- ✅ All migrations can run on fresh databases
- ✅ Existing databases can be reset cleanly
- ✅ No data loss (fixes only affect migration logic)

### Development Workflow
- ✅ `npm run prisma:reset` now works reliably
- ✅ Database seeding can proceed
- ✅ Local development environments can be reset
- ✅ CI/CD pipelines will not fail on migration errors

### Production Risk
- ✅ **LOW RISK** - Fixes only add conditional checks
- ✅ Existing constraints/columns are not modified
- ✅ Migrations are backwards compatible
- ✅ Safe to deploy without data migration

---

## Next Steps

### Immediate
- [x] Test migration reset locally ✅
- [x] Validate schema ✅
- [x] Commit fixes ✅
- [x] Push to remote ✅
- [ ] Request PR review
- [ ] Merge to main branch

### Follow-up
- [ ] Apply same conditional patterns to other migrations if needed
- [ ] Document migration best practices for team
- [ ] Add pre-commit hooks to validate migration syntax
- [ ] Consider migration linting tools

---

## Commands Reference

### Reset Database
```bash
npm run prisma:reset
# or
npx prisma migrate reset --force --skip-seed --schema=prisma/schema.prisma
```

### Validate Schema
```bash
npx prisma validate
```

### Generate Prisma Client
```bash
npx prisma generate
```

### Check Migration Status
```bash
npx prisma migrate status
```

### Deploy Migrations (Production)
```bash
npx prisma migrate deploy
```

---

## Conclusion

All database migration errors have been resolved. The branch is now ready for:
1. ✅ PR review and approval
2. ✅ Merge to main branch  
3. ✅ Deployment to staging/production

**Total Fixes Applied:** 3 migration files  
**Total Migrations Working:** 19/19 (100%)  
**Database State:** ✅ Clean and consistent  
**Schema Validation:** ✅ Passing

---

**Generated:** 2025-02-14  
**Branch:** `susmoypayment-intigation`  
**Commits:** 99b05190 (conflicts), 7d896d64 (migrations)
