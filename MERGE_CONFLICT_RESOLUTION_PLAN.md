# Merge Conflict Resolution Plan - PR #130

## Overview
Resolving merge conflicts between `susmoypayment-intigation` branch (payment integration) and `main` branch.

**Branch Details:**
- Head Branch: `susmoypayment-intigation` (SSLCommerz payment gateway integration)
- Base Branch: `main`
- Total Files Changed: 71
- Conflicts Found: 7 files

---

## Conflicts Summary

### 1. `.vscode/mcp.json`
**Conflict Type:** Configuration format
**Issue:** Main branch added `"type": "stdio"` property

**Resolution Strategy:** Accept main branch changes (add type property)

---

### 2. `prisma/schema.prisma`
**Conflict Type:** Schema additions and modifications
**Issue:** Both branches modified the schema extensively
- **PR Branch Added:** Payment models (PaymentConfiguration, PaymentTransaction, PaymentAttempt), IdempotencyKey, Platform Revenue tracking, SSLCommerz payment gateway support
- **Main Branch Added:** Facebook integration models, Pathao courier fields, Store enhancements (storefrontConfig versions, Pathao credentials), Product-level courier pricing, ShippingStatus enum

**Resolution Strategy:** Merge both sets of changes
- Keep all payment-related models from PR branch
- Keep all Facebook integration and Pathao fields from main
- Merge Order model fields (add Pathao fields alongside payment fields)
- Merge Product model fields (courier pricing + discount fields)
- Combine all enums
- Keep Store model enhancements from both branches

---

### 3. `src/app/api/orders/[id]/route.ts`
**Conflict Type:** Response transformation
**Issue:** Main branch added order item transformation for client compatibility

**Resolution Strategy:** Add transformation logic
- Transform `OrderItem` to include both original fields and compatible Product/ProductVariant refs
- Keep payment integration logic from PR branch
- Add transformation wrapper from main branch

---

### 4. `src/app/api/orders/route.ts`
**Conflict Type:** Customer data handling
**Issue:** Main branch added fallback for customerName/customerEmail (guest orders)

**Resolution Strategy:** Merge both changes
- Keep SSLCommerz payment initiation from PR branch
- Add customerName/customerEmail fallback logic from main branch

---

### 5. `src/app/api/store/[slug]/orders/route.ts`
**Conflict Type:** Order creation fields
**Issue:** Main branch added customer denormalization fields and Pathao integration

**Resolution Strategy:** Add missing fields
- Add `customerName`, `customerEmail`, `customerPhone` to order creation
- Add `shippingMethod` determination based on Pathao area selection
- Keep payment integration logic from PR branch
- Add Pathao comment placeholders for future migration

---

### 6. `src/app/store/[slug]/checkout/page.tsx`
**Conflict Type:** Cart calculation methods
**Issue:** Different cart calculation approaches
- **PR Branch:** Uses `getEstimatedTax()`, `getEstimatedShipping()`, `getTotal()`
- **Main Branch:** Uses `getCourierTotal()`, `deliveryLocation`, `setDeliveryLocation`

**Resolution Strategy:** Use main branch approach
- Keep courier-based calculation (more accurate for Bangladesh market)
- Keep delivery location state management
- Preserve payment method selection from PR branch

---

### 7. `src/lib/services/order.service.ts`
**Conflict Type:** Type definitions
**Issue:** Main branch added OrderWithDetails type with Facebook integration

**Resolution Strategy:** Keep main branch version
- OrderWithDetails type includes facebookOrder relation
- This doesn't conflict with payment functionality

---

## Resolution Order

1. ✅ Configuration files (`.vscode/mcp.json`) - Low risk
2. ✅ Schema file (`prisma/schema.prisma`) - High priority, affects all other changes
3. ✅ Service layer (`src/lib/services/order.service.ts`) - Foundation for APIs
4. ✅ API routes (`src/app/api/orders/[id]/route.ts`, `route.ts`, `store/[slug]/orders/route.ts`)
5. ✅ Frontend (`src/app/store/[slug]/checkout/page.tsx`) - Depends on API contracts

---

## Post-Resolution Steps

1. Run Prisma generate: `npm run prisma:generate`
2. Run migrations (if needed): `npm run prisma:migrate:dev`
3. Type check: `npm run type-check`
4. Lint: `npm run lint`
5. Build: `npm run build`
6. Test locally: `npm run dev`
7. Commit resolution
8. Push to `susmoypayment-intigation` branch

---

## Risk Assessment

- **Low Risk:** Configuration files, type definitions
- **Medium Risk:** API response transformations, frontend cart calculations
- **High Risk:** Database schema changes (requires migration)

---

## Rollback Plan

If issues arise:
1. Abort merge: `git merge --abort`
2. Review conflicts again
3. Apply changes incrementally
4. Test each change before proceeding

---

**Status:** Ready to execute resolution
**Next Step:** Resolve conflicts in order listed above
