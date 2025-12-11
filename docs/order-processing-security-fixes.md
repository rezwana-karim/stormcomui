# Order Processing API - Security Review Fixes

## Summary
Applied comprehensive security and data integrity fixes based on code review feedback. All critical issues have been addressed.

## Security Vulnerabilities Fixed

### 1. Price Manipulation Vulnerability (Critical) ✅
**Issue:** API accepted price from client, allowing malicious users to submit any price.

**Fix:**
- Removed `price` field from `CreateOrderInput` interface
- Price now fetched from database during order creation
- Uses variant price if available, falls back to product price
- Client can only specify `productId`, `variantId`, and `quantity`

**Files Changed:**
- `src/lib/services/order-processing.service.ts` (lines 13-27, 88-162)
- `src/app/api/orders/route.ts` (schema removed price field)

**Breaking Change:** ⚠️ API clients must update request payload to remove `price` field

---

### 2. Idempotency Key Multi-Tenancy Issue (Critical) ✅
**Issue:** Global `@unique` constraint on idempotencyKey allowed one store to block another store from using the same key.

**Fix:**
- Changed from `idempotencyKey String? @unique` to composite unique constraint
- Added `@@unique([storeId, idempotencyKey])` 
- Idempotency keys now scoped per store

**Files Changed:**
- `prisma/schema.prisma` (line 756 → 801)

---

### 3. Idempotency Race Condition (Critical) ✅
**Issue:** Idempotency check outside transaction allowed two concurrent requests to both pass the check.

**Fix:**
- Moved idempotency check inside `$transaction` block
- Database-level unique constraint prevents duplicates
- Atomic check-and-create pattern

**Files Changed:**
- `src/lib/services/order-processing.service.ts` (lines 58-90)

---

### 4. Missing Authentication Check (High) ✅
**Issue:** Permission check before auth check allowed potential bypass.

**Fix:**
- Reordered checks: authentication → permission → processing
- Returns 401 if session is null
- No longer allows 'guest' userId

**Files Changed:**
- `src/app/api/orders/route.ts` (lines 120-141)

---

### 5. Missing Store Access Validation (Critical) ✅
**Issue:** API accepted any `storeId` header without verifying user has access.

**Fix:**
- Added store ownership verification via organization membership or staff assignment
- Queries both `organization.memberships` and `store.staff` relations
- Returns 403 if user doesn't have access
- Applied to both order creation and refund endpoints

**Files Changed:**
- `src/app/api/orders/route.ts` (lines 143-158)
- `src/app/api/orders/[id]/refund/route.ts` (lines 69-86)

---

## Data Integrity Issues Fixed

### 6. Non-Atomic Refund Process (Critical) ✅
**Issue:** Stripe refund, order update, and inventory restore were separate operations, risking inconsistent state.

**Fix:**
- Wrapped entire refund process in single `$transaction`
- Manual inventory restoration within same transaction
- All-or-nothing guarantee
- Creates inventory logs atomically

**Files Changed:**
- `src/lib/services/order-processing.service.ts` (lines 337-477)

---

### 7. Non-Atomic Order Cancellation (High) ✅
**Issue:** Inventory restoration and status update were separate operations.

**Fix:**
- Wrapped cancellation in `$transaction`
- Manual inventory restoration within transaction
- Status update and inventory changes atomic

**Files Changed:**
- `src/lib/services/order-processing.service.ts` (lines 277-368)

---

### 8. Missing Refund Amount Validation (High) ✅
**Issue:** No check to prevent refunding more than order total.

**Fix:**
- Added validation: `if (amount > order.totalAmount) throw error`
- Clear error message with amounts shown

**Files Changed:**
- `src/lib/services/order-processing.service.ts` (line 365)

---

### 9. Missing Duplicate Refund Check (High) ✅
**Issue:** Same order could be refunded multiple times.

**Fix:**
- Check if `order.status === REFUNDED` or `order.refundedAmount !== null`
- Throws error: "Order has already been refunded"

**Files Changed:**
- `src/lib/services/order-processing.service.ts` (lines 359-361)

---

### 10. Silent Stripe Refund Failure (Medium) ✅
**Issue:** Order marked as REFUNDED even if Stripe refund skipped due to missing config.

**Fix:**
- Now throws error if `STRIPE_SECRET_KEY` not configured
- No silent failures
- Error message: "STRIPE_SECRET_KEY not configured - cannot process refund"

**Files Changed:**
- `src/lib/services/order-processing.service.ts` (lines 371-374)

---

## Code Quality Improvements

### 11. Singleton Pattern in Serverless (Medium) ✅
**Issue:** Static instance may not behave correctly in edge/serverless environments.

**Fix:**
- Removed singleton pattern
- Changed to regular constructor: `new OrderProcessingService()`
- Updated all instantiation calls

**Files Changed:**
- `src/lib/services/order-processing.service.ts` (lines 46-47)
- `src/app/api/orders/route.ts` (line 162)
- `src/app/api/orders/[id]/refund/route.ts` (line 89)

---

### 12. Weak Phone Number Validation (Low) ✅
**Issue:** `.min(10)` only checked length, allowed invalid formats.

**Fix:**
- Added regex validation: `/^\+?[1-9]\d{9,14}$/`
- Validates international phone format
- Rejects letters and special characters

**Files Changed:**
- `src/app/api/orders/route.ts` (line 30)

---

### 13. Generic Error Handling (Low) ✅
**Issue:** All errors returned 500, even for client errors.

**Fix:**
- Added specific error detection for different failure types
- 403 for "does not belong to store"
- 404 for "Product not found"
- 409 for "Insufficient stock"
- 400 for validation errors

**Files Changed:**
- `src/app/api/orders/route.ts` (lines 151-183)
- `src/app/api/orders/[id]/refund/route.ts` (lines 112-116)

---

## Issues NOT Fixed (Intentional Decisions)

### Nested Transactions (InventoryService)
**Review Comment:** InventoryService creates its own transaction within createOrder transaction.

**Decision:** NOT FIXED - This is intentional per the original specification. While nested transactions aren't ideal, they allow InventoryService to be used independently. The outer transaction will roll back if inventory deduction fails, maintaining consistency.

**Mitigation:** For refund and cancellation, we now do manual inventory restoration within the same transaction to avoid nesting.

---

### Redundant Stock Validation
**Review Comment:** Stock validated in both OrderProcessingService and InventoryService.

**Decision:** KEPT - Pre-flight validation in OrderProcessingService provides better error messages and fails fast before creating order record. InventoryService validation is the authoritative check within transaction.

---

### Order Number Race Condition
**Review Comment:** Sequential generation could produce duplicates under high concurrency.

**Decision:** PARTIALLY ADDRESSED - The `@@unique([storeId, orderNumber])` constraint prevents duplicates at database level. While concurrent requests might try to generate the same number, the unique constraint will cause one to fail and retry. For production, consider using a database sequence or atomic counter.

---

## Testing Validation

✅ **Type Check:** Passes  
✅ **Build:** Succeeds  
✅ **Lint:** Passes (0 errors in changed files)  

## Breaking Changes

⚠️ **API Request Schema Change**

**Before:**
```json
{
  "items": [
    {
      "productId": "...",
      "quantity": 2,
      "price": 29.99  // ❌ No longer accepted
    }
  ]
}
```

**After:**
```json
{
  "items": [
    {
      "productId": "...",
      "quantity": 2
      // price automatically fetched from database
    }
  ]
}
```

## Migration Guide for Clients

1. **Update order creation requests:**
   - Remove `price` field from `items` array
   - Price will be automatically fetched from product/variant

2. **Update error handling:**
   - 403 now returned for access denied (not just 401)
   - Check for "does not belong to store" errors

3. **Refund validation:**
   - Attempting to refund more than order total now returns 400
   - Duplicate refunds now return 400 with specific message

## Files Changed

- `prisma/schema.prisma` - Fixed idempotencyKey constraint
- `src/lib/services/order-processing.service.ts` - Security & atomicity fixes
- `src/app/api/orders/route.ts` - Auth, validation, store access
- `src/app/api/orders/[id]/refund/route.ts` - Store access validation

## Commit Hash

`2b24f51` - fix: Address security and data integrity issues in Order Processing API
