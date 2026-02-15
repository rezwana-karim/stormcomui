# Schema Integrity Issues Report

## Critical Finding

**The database migrations and Prisma schema are out of sync.**

Database migrations have created tables and columns that **do not exist** in `prisma/schema.prisma`. This causes 434 TypeScript errors across 66 files because the generated Prisma Client types don't match what the TypeScript code expects.

---

## Missing Database Models  

### Facebook Integration Models (Not in schema)
The following tables were created by migrations but their models are missing from `prisma/schema.prisma`:

1. **FacebookIntegration** - Created by `20260129045952_add_facebook_integration_tables`
2. **FacebookProduct** - Created by `20260129045952_add_facebook_integration_tables`
3. **FacebookBatchJob** - Created by `20260131195755_add_facebook_batch_job_model`
4. **FacebookOrder** - Created by `20260129045952_add_facebook_integration_tables`
5. **FacebookConversionEvent** - Created by `20260203233725_add_conversion_event_table`

**Evidence:**
```typescript
// TypeScript error in src/lib/integrations/facebook/product-sync-service.ts:447
// Property 'facebookIntegration' does not exist on type 'PrismaClient'
const integration = await prisma.facebookIntegration.findUnique({...});
```

---

## Missing Fields on Existing Models

### Store Model - Pathao Integration Fields (Missing from schema)
The following columns were added to the `Store` table by migrations but are missing from the Prisma `model Store`:

- `pathaoEnabled` (Boolean)
- `pathaoClientId` (String)
- `pathaoClientSecret` (String)  
- `pathaoUsername` (String)
- `pathaoPassword` (String)
- `pathaoMode` (String - 'sandbox' | 'production')
- `pathaoStoreId` (String)
- `pathaoStoreName` (String)
- `pathaoAccessToken` (String)
- `pathaoRefreshToken` (String)
- `pathaoTokenExpiry` (DateTime)

**Evidence:**
```typescript
// TypeScript error in src/lib/services/pathao.service.ts:685
// Property 'pathaoEnabled' does not exist on type Store
if (!store.pathaoEnabled) {...}
```

### Product Model - Discount Fields (Missing from schema)
The following columns were added to the `Product` table but are missing from the Prisma `model Product`:

- `discountType` (DiscountType enum)
- `discountValue` (Decimal)
- `discountStartDate` (DateTime)
- `discountEndDate` (DateTime)
- `courierPriceInsideDhaka` (Decimal)
- `courierPriceOutsideDhaka` (Decimal)

**Evidence:**
```typescript
// TypeScript error in src/lib/services/checkout.service.ts:243
// Property 'discountType' does not exist on type Product
discountType: product.discountType,
```

### ProductVariant Model - Discount Fields (Missing from schema)
Similar discount fields missing from `model ProductVariant`:

- `discountType` (DiscountType enum)
- `discountValue` (Decimal)
- `discountStartDate` (DateTime)
- `discountEndDate` (DateTime)

### Order Model - FacebookOrder Relation (Missing from schema)
The migrations created a relation between `Order` and `FacebookOrder` but it's missing from the schema:

```prisma
// Missing from model Order:
facebookOrder FacebookOrder?
```

**Evidence:**
```typescript
// TypeScript error src/lib/services/order.service.ts:313
// 'facebookOrder' does not exist in type 'OrderInclude'
include: {
  facebookOrder: {...}
}
```

---

## Enum Mismatches

### DiscountType Enum (Missing 'NONE' value)
The codebase uses `DiscountType.NONE` but the enum is missing this value:

**Current enum (limited):**
```prisma
enum DiscountType {
  PERCENTAGE
  FIXED
  FREE_SHIPPING
}
```

**Required enum:**
```prisma
enum DiscountType {
  NONE           // ← MISSING
  PERCENTAGE
  FIXED
  FIXED_AMOUNT   // ← Also used in code
  FREE_SHIPPING
}
```

**Evidence:**
```typescript
// TypeScript errors:
// src/lib/services/product.service.ts:74
default(DiscountType.NONE)

// src/lib/services/discount.service.ts:229
case DiscountType.FIXED_AMOUNT:
```

---

## Impact Assessment

### TypeScript Compilation: ❌ BROKEN
- **434 errors** across **66 files**
- Cannot build project (`npm run build` will fail)
- No type safety for database operations

### Database Operations: ⚠️ RISKY
- Migrations apply successfully
- Database schema is correct
- BUT: Prisma Client has wrong types
- Risk of runtime errors when accessing missing fields

### Developer Experience: ❌ BROKEN
- IntelliSense shows incorrect types
- Auto-imports suggest wrong fields
- No compile-time safety

---

## Root Cause Analysis

### How did this happen?

**Scenario 1: Manual Migration Edits (Most Likely)**
- Developer edited migration SQL files directly
- Added tables/columns without updating `schema.prisma`
- Ran migrations successfully
- Prisma Client generated from outdated schema

**Scenario 2: Schema File Not Committed**
- Developer had a different `schema.prisma` locally
- Created migrations from that schema
- Never committed the updated schema file
- Other developers pulled migrations without updated schema

**Scenario 3: Merge Conflicts**
- Schema changes were lost during merge
- Migration files were preserved
- resulted in schema/migration mismatch

**Evidence points to Scenario 1:**
- Multiple migrations across different dates
- All Facebook/Pathao features have this issue
- Suggests systemic practice of manual SQL edits

---

## Resolution Path

### Option 1: Introspect Database (RECOMMENDED)
Use Prisma's introspection to regenerate schema from actual database:

```bash
# Backup current schema
cp prisma/schema.prisma prisma/schema.prisma.backup

# Introspect database to generate schema from actual tables
npx prisma db pull

# Review generated schema
# Manually merge with backup if needed

# Regenerate Prisma Client
npx prisma generate

# Verify TypeScript types
npm run type-check
```

**Pros:**
- ✅ Guaranteed to match database
- ✅ Discovers all missing models/fields
- ✅ Quick to execute

**Cons:**
- ⚠️ May lose manual schema customizations (comments, @map directives, etc.)
- ⚠️ Needs manual review to preserve existing schema conventions

### Option 2: Manual Schema Updates (TIME-INTENSIVE)
Manually add all missing models and fields based on TypeScript errors:

1. Add Facebook models (FacebookIntegration, FacebookProduct, etc.)
2. Add Pathao fields to Store model
3. Add discount fields to Product/ProductVariant models
4. Add missing enum values
5. Add missing relations

**Pros:**
- ✅ Full control over schema structure
- ✅ Preserves all customizations

**Cons:**
- ❌ Time-intensive (434 errors to trace)
- ❌ Error-prone
- ❌ May miss implicit dependencies

### Option 3: Recreate Migrations from Current Code (RISKY)
1. Reset database
2. Update schema to match TypeScript code expectations
3. Create new migration
4. TEST EXTENSIVELY

**Pros:**
- ✅ Clean slate
- ✅ Schema matches code exactly

**Cons:**
- ❌ Loses migration history
- ❌ Risky for production
- ❌ Data loss if not careful

---

## Recommended Action Plan

### Phase 1: Introspect & Compare (30 minutes)
```bash
# 1. Backup current schema
cp prisma/schema.prisma prisma/schema.prisma.backup

# 2. Introspect database
npx prisma db pull --force

# 3. Compare files
# Use diff tool to see what was added/changed
code --diff prisma/schema.prisma.backup prisma/schema.prisma
```

### Phase 2: Manual Review & Merge (1-2 hours)
1. Review introspected schema
2. Merge back any lost customizations from backup:
   - Model/field comments
   - @map directives
   - Relation names
   - Index names
3. Verify enum values match code usage
4. Add missing enum values if needed

### Phase 3: Generate & Test (30 minutes)
```bash
# Regenerate Prisma Client
npx prisma generate

# Type check
npm run type-check

# If types are still wrong, investigate remaining mismatches
```

### Phase 4: Commit & Document (15 minutes)
```bash
git add prisma/schema.prisma
git commit -m "fix(schema): Sync Prisma schema with database migrations

- Introspected database to add missing Facebook integration models
- Added Pathao integration fields to Store model  
- Added discount fields to Product and ProductVariant models
- Added missing DiscountType enum values
- Added FacebookOrder relation to Order model

Resolves 434 TypeScript errors caused by schema/migration mismatch.
Schema now accurately reflects database structure created by migrations."

git push origin susmoypayment-intigation
```---

## Prevention Strategies

### 1. Enforce Schema-First Workflow
**Rule:** NEVER edit migration SQL files directly

**Workflow:**
1. Update `prisma/schema.prisma` first
2. Run `npx prisma migrate dev --name descriptive_name`
3. Let Prisma generate the migration SQL
4. Review generated SQL before applying
5. Commit BOTH schema and migration files

### 2. Add Pre-Commit Hooks
```json
// package.json
{
  "lint-staged": {
    "prisma/migrations/**/*.sql": [
      "echo 'Migration changed! Verify schema.prisma is also updated'",
      "npx prisma validate"
    ]
  }
}
```

### 3. CI/CD Validation
Add to GitHub Actions workflow:
```yaml
- name: Validate Prisma Schema
  run: |
    npx prisma validate
    npx prisma generate
    npm run type-check
```

### 4. Documentation
Create `prisma/README.md`:
```markdown
# Database Migration Guidelines

## DO
- ✅ Update schema.prisma first
- ✅ Use `prisma migrate dev` to generate SQL
- ✅ Commit schema + migration together

## DON'T
- ❌ Edit migration SQL files manually
- ❌ Create SQL migrations outside Prisma
- ❌ Commit migrations without updating schema
```

---

## Current Status Summary

| Component | Status | Notes |
|-----------|--------|-------|
| **Database** | ✅ Clean | All 19 migrations applied successfully |
| **Migration Files** | ✅ Fixed | Conditional checks added for idempotency |
| **Prisma Schema** | ❌ Broken | Missing 5+ models and 15+ fields |
| **TypeScript Types** | ❌ Broken | 434 errors across 66 files |
| **Build** | ❌ Failing | Cannot compile due to type errors |
| **Runtime** | ⚠️ Risky | May work but no type safety |

---

## Immediate Next Steps

1. **[ ] Run introspection** - `npx prisma db pull --force`
2. **[ ] Review generated schema** - Compare with backup
3. **[ ] Merge customizations** - Preserve important schema details
4. **[ ] Regenerate client** - `npx prisma generate`
5. **[ ] Verify types** - `npm run type-check`
6. **[ ] Test build** - `npm run build`
7. **[ ] Commit changes** - Update PR with schema fixes

---

## Files Requiring Attention

### Highest Priority
1. `prisma/schema.prisma` - Add missing models and fields
2. All 66 files with TypeScript errors - Will auto-fix after schema update

### Documentation
3. `MIGRATION_FIXES_SUMMARY.md` - Update with schema resolution
4. `prisma/README.md` - Create migration guidelines

---

**Generated:** 2025-02-14  
**Branch:** `susmoypayment-intigation`  
**Issue:** Schema/Migration mismatch causing 434 TypeScript errors  
**Urgency:** HIGH - Blocks compilation and deployment
