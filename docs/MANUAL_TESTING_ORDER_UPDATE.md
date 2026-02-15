# Manual Testing Guide - Order Update Fix

## Prerequisites

1. Dev server running: `npm run dev`
2. Database seeded with test data
3. Multiple stores configured (e.g., Acme Inc., Globex, Initech)
4. Test users with different roles

## Test Credentials

```
Super Admin:
  Email: superadmin@example.com
  Password: SuperAdmin123!@#

Store Admin (if available):
  Email: [check database]
  Password: [check database]

Organization Owner (if available):
  Email: [check database]
  Password: [check database]
```

## Test Scenarios

### Scenario 1: Super Admin Updates Order ✅

**Steps**:
1. Login as superadmin@example.com
2. Navigate to `/dashboard/orders`
3. Select "Acme Inc." from store dropdown
4. Click on any order (e.g., ORD-00011)
5. Change status from current to different status (e.g., PENDING → PROCESSING)
6. Click "Update Status" button

**Expected Result**:
- ✅ Order status updates successfully
- ✅ Green success toast: "Order status updated successfully"
- ✅ Page refreshes with new status
- ✅ Browser console shows:
  ```
  [Order Update] Payload: { storeId: "...", newStatus: "PROCESSING", ... }
  [Order Update] Response status: 200
  ```
- ✅ Server logs show:
  ```
  [PATCH Order] Session user: superadmin-user-id
  [PATCH Order] Has store access: true
  [PATCH Order] Has permission: true
  [PATCH Order] Update successful
  ```

### Scenario 2: Super Admin Switches Stores ✅

**Steps**:
1. Logged in as superadmin@example.com on orders page
2. Switch store dropdown to "Globex"
3. Click on any order
4. Change status
5. Click "Update Status"

**Expected Result**:
- ✅ Order updates successfully (super admin has access to all stores)
- ✅ Success toast displayed
- ✅ No permission errors

### Scenario 3: Store Staff Updates Own Store Order ✅

**Steps**:
1. Login as store staff user (e.g., staff for "Acme Inc.")
2. Navigate to `/dashboard/orders`
3. Select "Acme Inc." (their assigned store)
4. Click on an order
5. Change status
6. Click "Update Status"

**Expected Result**:
- ✅ Order updates successfully
- ✅ Success toast displayed
- ✅ Server logs show `has store access: true`

### Scenario 4: Store Staff Tries Different Store ❌

**Steps**:
1. Logged in as store staff for "Acme Inc."
2. Switch store dropdown to "Globex" (not their store)
3. Try to view/update an order

**Expected Result**:
- ❌ 403 Forbidden error
- ❌ Error toast: "Access denied. You do not have access to this store."
- ❌ Server logs show `has store access: false`
- ❌ Browser console shows:
  ```
  [Order Update] Response status: 403
  [Order Update] Error response: { error: "Access denied..." }
  ```

### Scenario 5: Organization Owner Updates Store Order ✅

**Steps**:
1. Login as organization owner
2. Select any store belonging to their organization
3. Update an order in that store

**Expected Result**:
- ✅ Order updates successfully
- ✅ Success toast displayed
- ✅ Access granted via organization membership

## Browser Console Debugging

Open DevTools (F12) → Console tab

### Successful Update Log Pattern:
```javascript
[Order Update] Payload: {
  storeId: "clxxxx",
  newStatus: "PROCESSING",
  trackingNumber: "",
  trackingUrl: ""
}
[Order Update] Response status: 200
```

### Failed Update Log Pattern (403):
```javascript
[Order Update] Payload: { ... }
[Order Update] Response status: 403
[Order Update] Error response: {
  error: "Access denied. You do not have access to this store."
}
```

### Failed Update Log Pattern (404):
```javascript
[Order Update] Response status: 404
[Order Update] Error response: {
  error: "Order not found"
}
```

## Server Console Debugging

Check terminal running `npm run dev`

### Successful Update:
```
[PATCH Order] Session user: clxxxxx-user-id
[PATCH Order] Request body: {
  "storeId": "clxxxxx-store-id",
  "newStatus": "PROCESSING"
}
[PATCH Order] Order ID: clxxxxx-order-id
[PATCH Order] Has store access: true
[PATCH Order] Has permission: true
[PATCH Order] Calling updateOrderStatus with: { ... }
[PATCH Order] Update successful, order ID: clxxxxx-order-id
```

### Failed Update (No Store Access):
```
[PATCH Order] Session user: clxxxxx-user-id
[PATCH Order] Request body: { ... }
[PATCH Order] Order ID: clxxxxx-order-id
[PATCH Order] Has store access: false
```

### Failed Update (No Permission):
```
[PATCH Order] Session user: clxxxxx-user-id
[PATCH Order] Has store access: true
[PATCH Order] Has permission: false
```

## Database Verification

After successful update, verify in database:

```sql
-- Check order status was updated
SELECT id, "orderNumber", status, "updatedAt"
FROM "Order"
WHERE id = 'order-id-here'
ORDER BY "updatedAt" DESC;

-- Check audit log (if implemented)
SELECT *
FROM "AuditLog"
WHERE "objectType" = 'Order'
  AND "objectId" = 'order-id-here'
ORDER BY "createdAt" DESC
LIMIT 5;
```

## Common Issues & Troubleshooting

### Issue: "Order not found" error

**Possible Causes**:
1. Order doesn't exist
2. Order belongs to different store
3. StoreId parameter is incorrect

**Debug Steps**:
1. Check browser console for storeId in payload
2. Verify order exists: `SELECT * FROM "Order" WHERE id = 'order-id'`
3. Verify order's storeId matches request: `SELECT "storeId" FROM "Order" WHERE id = 'order-id'`

### Issue: "Access denied" error (403)

**Possible Causes**:
1. User doesn't have store access (most common after fix)
2. User doesn't have permission ('orders:update')

**Debug Steps**:
1. Check server logs for "Has store access" line
2. If false, verify user's store memberships:
   ```sql
   SELECT * FROM "StoreStaff" WHERE "userId" = 'user-id' AND "isActive" = true;
   SELECT * FROM "Membership" WHERE "userId" = 'user-id';
   ```
3. If true but permission is false, check user's role permissions

### Issue: Update succeeds but status doesn't change

**Possible Causes**:
1. Invalid status transition
2. Cache issue

**Debug Steps**:
1. Check server logs for "Invalid status transition" error
2. Clear browser cache and refresh
3. Verify status transition is valid (see order service validations)

## Performance Testing

### Response Time Benchmarks:

- Super admin update: ~100-300ms
- Store staff update: ~150-400ms
- Org owner update: ~200-500ms

The additional store access check adds ~50-100ms due to database queries.

### Load Testing (Optional):

```bash
# Using Apache Bench (if installed)
ab -n 100 -c 10 -H "Content-Type: application/json" \
   -p order-update-payload.json \
   http://localhost:3000/api/orders/[order-id]
```

## Success Criteria

All scenarios should pass with expected results:
- ✅ Scenario 1: Super admin can update any order
- ✅ Scenario 2: Super admin can switch stores
- ✅ Scenario 3: Store staff can update their store's orders
- ❌ Scenario 4: Store staff CANNOT update other stores' orders (403 error)
- ✅ Scenario 5: Org owner can update org stores' orders

## Post-Testing Checklist

- [ ] All test scenarios passed
- [ ] Browser console shows correct log patterns
- [ ] Server logs show access validation
- [ ] Database reflects status changes
- [ ] No TypeScript errors
- [ ] No ESLint errors
- [ ] No console errors (other than expected 403s)
- [ ] Performance is acceptable (<500ms for updates)

## Rollback Plan

If critical issues found:

```bash
# Revert the fix
git revert HEAD

# Or restore specific files
git checkout HEAD~1 src/lib/auth-helpers.ts
git checkout HEAD~1 src/app/api/orders/[id]/route.ts

# Restart dev server
npm run dev
```

## Next Steps After Testing

1. Create pull request with fix
2. Update CHANGELOG.md
3. Document in API documentation
4. Consider adding automated E2E tests
5. Monitor production logs for access denial patterns

---

**Last Updated**: 2025-01-XX  
**Tester**: [Your Name]  
**Status**: Ready for Testing
