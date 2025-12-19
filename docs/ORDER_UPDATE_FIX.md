# Order Update Fix - Store Access Validation

## Problem Summary

Users were unable to update order statuses. The update requests were failing silently or returning permission denied errors.

## Root Cause

The order update endpoint had a critical flaw in permission checking:

1. **Client Request**: User selects a store (e.g., "Acme Inc.") and tries to update an order in that store
2. **Permission Check**: `checkPermission('orders:update')` uses `getUserContext()` which returns the user's **primary/default store** based on membership priority
3. **Mismatch**: If the user's primary store != the requested store:
   - Permission check might pass (user has rights in their primary store)
   - But `orderService.updateOrderStatus()` tries to find order with `{ orderId, storeId: requestedStoreId }`
   - Order doesn't exist in that store → "Order not found" error
   - OR permission check fails if user doesn't have rights to primary store but does have rights to requested store

## The Fix

### 1. Added Store Access Validation Function

**File**: `src/lib/auth-helpers.ts`

Added two new functions:

```typescript
/**
 * Check if current user has access to a specific store
 * Returns true if user is super admin, store staff member, or organization owner/admin of the store
 */
export async function hasStoreAccess(storeId: string): Promise<boolean> {
  // Check super admin status
  // Check store staff membership
  // Check organization membership (OWNER, ADMIN, STORE_ADMIN roles)
  // Return true if any of the above match
}

/**
 * Require store access - throws error if user doesn't have access to the store
 */
export async function requireStoreAccess(
  storeId: string, 
  permission?: Permission
): Promise<UserContext> {
  // Validate store access
  // Optionally validate specific permission
  // Throw error if access denied
}
```

**Logic**:
- Super admins have access to ALL stores
- Store staff members have access to their assigned store
- Organization OWNER/ADMIN/STORE_ADMIN members have access to stores in their organization

### 2. Updated Order Update Endpoint

**File**: `src/app/api/orders/[id]/route.ts`

#### Before:
```typescript
export async function PATCH(request, context) {
  // Check session
  // Check generic permission ('orders:update')
  // Extract storeId from request body
  // Try to update order with that storeId
  // ❌ No validation that user has access to THAT specific store
}
```

#### After:
```typescript
export async function PATCH(request, context) {
  // 1. Check session (authenticate)
  // 2. Extract storeId from request body
  // 3. ✅ Validate user has access to THAT store (hasStoreAccess)
  // 4. Check generic permission ('orders:update')
  // 5. Update order with validated storeId
}
```

**Key Changes**:
1. Import `hasStoreAccess` from auth-helpers
2. Call `hasStoreAccess(body.storeId)` BEFORE permission check
3. Return 403 error if user doesn't have access to the requested store
4. Only proceed with update if both store access AND permission are validated

## Testing Checklist

### Manual Testing Steps

1. **Super Admin Test**:
   - Login as superadmin@example.com
   - Select ANY store from dropdown
   - Navigate to Orders page
   - Click on any order
   - Change status (e.g., PENDING → PROCESSING)
   - Click "Update Status"
   - ✅ Should succeed with success toast

2. **Store Admin Test**:
   - Login as store admin user
   - Select their assigned store
   - Try to update an order in that store
   - ✅ Should succeed
   - Select a different store (if they don't have access)
   - Try to update an order
   - ❌ Should fail with "Access denied. You do not have access to this store."

3. **Organization Owner Test**:
   - Login as organization owner
   - Select any store in their organization
   - Try to update an order
   - ✅ Should succeed

4. **Regular User Test** (if applicable):
   - Login as user with no store permissions
   - Try to access orders page
   - ❌ Should be redirected or show no data

### Browser Console Logs

When testing, check browser console for these debug messages:

```
[Order Update] Payload: { storeId: "...", newStatus: "...", ... }
[Order Update] Response status: 200 (or error status)
[Order Update] Error response: { error: "..." } (if failed)
```

Server logs will show:
```
[PATCH Order] Session user: user-id
[PATCH Order] Request body: { ... }
[PATCH Order] Order ID: order-id
[PATCH Order] Has store access: true/false
[PATCH Order] Has permission: true/false
[PATCH Order] Calling updateOrderStatus with: { ... }
[PATCH Order] Update successful, order ID: order-id
```

## Files Modified

1. **src/lib/auth-helpers.ts**
   - Added `hasStoreAccess()` function (lines ~366-415)
   - Added `requireStoreAccess()` function (lines ~417-435)

2. **src/app/api/orders/[id]/route.ts**
   - Updated imports to include `hasStoreAccess`
   - Modified PATCH handler to validate store access before permission check
   - Reordered authentication and validation logic

## Related Documentation

- See `docs/API_PERMISSION_IMPLEMENTATION.md` for permission system overview
- See `docs/CUSTOMER_ROLE_GUIDE.md` for role hierarchy
- See `.github/copilot-instructions.md` for multi-tenancy security patterns

## Security Implications

### Before Fix (Vulnerable):
- User could potentially update orders in stores they don't have access to
- Permission check was based on primary store, not requested store
- Data leakage risk in multi-tenant environment

### After Fix (Secure):
- User must have explicit access to the specific store (via membership, staff role, or super admin)
- Store access is validated BEFORE permission check
- Multi-tenancy security enforced at API level

## Performance Considerations

The `hasStoreAccess()` function makes additional database queries:
1. Check user's super admin status (1 query)
2. Check store staff membership (1 query)
3. Check organization membership (2 queries: store lookup + membership check)

**Optimization**: These queries are sequential with early returns:
- If super admin → return immediately (1 query)
- If store staff → return immediately (2 queries)
- If org member → return after 4 queries

**Caching Opportunity**: Consider caching store access results in session or Redis for high-traffic scenarios.

## Rollback Instructions

If this fix causes issues:

1. **Revert auth-helpers.ts**:
   ```bash
   git checkout HEAD~1 src/lib/auth-helpers.ts
   ```

2. **Revert API endpoint**:
   ```bash
   git checkout HEAD~1 src/app/api/orders/[id]/route.ts
   ```

3. **Or revert both**:
   ```bash
   git revert HEAD
   ```

## Future Improvements

1. **Add Store Access Cache**: Store user's accessible stores in session to avoid repeated DB queries
2. **Bulk Store Access Check**: Add `hasStoreAccessBulk(storeIds: string[])` for batch operations
3. **Store Context Middleware**: Create middleware to set active store in context for all routes
4. **Audit Logging**: Log all store access denials for security monitoring
5. **Permission Scoping**: Extend permission system to be store-specific (e.g., `orders:update:store123`)

## Verification Commands

```bash
# Type check
npm run type-check

# Lint check
npm run lint

# Build
npm run build

# Run dev server
npm run dev

# Test with Playwright (if configured)
npm run test:e2e
```

## Additional Notes

- This fix follows the principle of **least privilege** - users can only access stores they're explicitly authorized for
- The fix maintains backward compatibility - existing valid use cases continue to work
- Super admins retain full access across all stores
- The fix addresses the multi-tenancy security concern mentioned in `.github/copilot-instructions.md`:
  > **Multi-tenancy**: ALWAYS filter queries by organizationId AND userId

Now extended to:
> **Multi-tenancy**: ALWAYS filter queries by organizationId AND userId AND validate store access

---

**Created**: 2025-01-XX  
**Author**: GitHub Copilot  
**Status**: Implemented, Awaiting Testing  
**Priority**: HIGH (Security + Feature Fix)
