# ✅ SSLCommerz "Failed to Save Credentials" Fix

## 🐛 Issue Reported
**Error:** "Failed to save credentials - Internal server error" when clicking "Connect" and "Save" in SSLCommerz integration card.

## 🔍 Root Cause Analysis

### Problem 1: Missing `storeId` Validation
**Before:**
```typescript
if (!organizationId || !storeId) {
  return NextResponse.json({ error: 'No store found...' }, { status: 404 });
}
```

**Issue:** The code required BOTH `organizationId` AND `storeId` from session. However:
- `organizationId` is ALWAYS set (from Membership)
- `storeId` is OPTIONAL (only set if user has StoreStaff role OR organization has direct store)

**Result:** Users without `storeId` in session got 404 errors, but the actual error was likely something else causing the 500.

### Problem 2: Insufficient Error Logging
**Before:**
```typescript
catch (error) {
  console.error('[SSLCommerz Integration POST]', error);
  return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
}
```

**Issue:** Generic error logging made it impossible to diagnose the actual problem.

## ✅ Fixes Implemented

### Fix 1: Made `storeId` Optional (All Handlers)
**GET Handler:**
```typescript
// Only check organizationId (required)
if (!organizationId) {
  return NextResponse.json({ 
    error: 'No organization found - please set up your organization first',
    ...defaultResponse
  });
}
```

**POST Handler:**
```typescript
// Only check organizationId (required)
if (!organizationId) {
  return NextResponse.json({ 
    error: 'No organization found for this account. Please contact support.' 
  }, { status: 404 });
}

// Use storeId || null to handle undefined
const configuration = await prisma.paymentConfiguration.upsert({
  create: {
    organizationId,
    storeId: storeId || null,  // ✅ Explicitly set to null if undefined
    // ...
  },
  update: {
    storeId: storeId || null,  // ✅ Explicitly set to null if undefined
    // ...
  },
});
```

**DELETE Handler:**
```typescript
// Only check organizationId (required)
if (!organizationId) {
  return NextResponse.json({ 
    error: 'No organization found for this account' 
  }, { status: 404 });
}

// Remove storeId from delete filter (not needed for multi-tenant isolation)
await prisma.paymentConfiguration.deleteMany({
  where: {
    organizationId,  // ✅ Only filter by organizationId
    gateway: 'SSLCOMMERZ',
  },
});
```

### Fix 2: Enhanced Error Logging (POST Handler)
```typescript
// Step-by-step logging
console.log('[SSLCommerz POST] Session data:', { organizationId, storeId, userId });
console.log('[SSLCommerz POST] Request body:', { sslStoreId: '***', hasPassword, isTestMode, isActive });
console.log('[SSLCommerz POST] Encrypting credentials...');
console.log('[SSLCommerz POST] Credentials encrypted successfully');
console.log('[SSLCommerz POST] Upserting configuration...');
console.log('[SSLCommerz POST] Configuration saved successfully:', id);

// Detailed error logging
catch (error) {
  console.error('[SSLCommerz Integration POST] Error:', error);
  console.error('[SSLCommerz Integration POST] Error details:', {
    name: error instanceof Error ? error.name : 'Unknown',
    message: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined,
  });
  
  // Return error details for debugging
  return NextResponse.json({ 
    error: 'Internal server error',
    details: error instanceof Error ? error.message : 'Unknown error'
  }, { status: 500 });
}
```

### Fix 3: Added Logging to All Handlers
- **GET:** Logs session data on each request
- **POST:** Logs each step of credential save process
- **DELETE:** Logs session data and success

## 🧪 How to Test & Debug

### Step 1: Navigate to Integrations Page
```
http://localhost:3000/dashboard/integrations
```

### Step 2: Try to Save SSLCommerz Credentials
1. Click "Configure" or "Get Started" on SSLCommerz card
2. Enter test credentials:
   - Store ID: `test123`
   - Store Password: `testpass`
3. Click "Save Credentials"

### Step 3: Check Terminal Logs
Look for these log messages in the dev server terminal:

**Success Flow:**
```
[SSLCommerz POST] Session data: { organizationId: 'org_xxx', storeId: undefined, userId: 'user_yyy' }
[SSLCommerz POST] Request body: { sslStoreId: '***', hasPassword: true, isTestMode: true, isActive: false }
[SSLCommerz POST] Encrypting credentials...
[SSLCommerz POST] Credentials encrypted successfully
[SSLCommerz POST] Upserting configuration...
[SSLCommerz POST] Configuration saved successfully: cfg_zzz
```

**Error Flow (if still failing):**
```
[SSLCommerz POST] Session data: { ... }
[SSLCommerz POST] Request body: { ... }
[SSLCommerz POST] Error: PrismaClientKnownRequestError: ...
[SSLCommerz POST] Error details: {
  name: 'PrismaClientKnownRequestError',
  message: 'Database error details here',
  stack: '...'
}
```

### Step 4: Check Browser Network Tab
1. Open DevTools → Network tab
2. Find the POST request to `/api/integrations/sslcommerz`
3. Check response:

**Success Response:**
```json
{
  "success": true,
  "id": "cfg_abc123",
  "isActive": false,
  "isTestMode": true,
  "message": "SSLCommerz credentials saved successfully"
}
```

**Error Response (with new details):**
```json
{
  "error": "Internal server error",
  "details": "Actual error message from database or encryption"
}
```

## 📊 Changes Summary

| File | Handler | Change | Reason |
|------|---------|--------|--------|
| `/api/integrations/sslcommerz/route.ts` | **GET** | Only require `organizationId` | `storeId` is optional |
| `/api/integrations/sslcommerz/route.ts` | **GET** | Add session logging | Debug session values |
| `/api/integrations/sslcommerz/route.ts` | **POST** | Only require `organizationId` | `storeId` is optional |
| `/api/integrations/sslcommerz/route.ts` | **POST** | Use `storeId \|\| null` | Explicit null instead of undefined |
| `/api/integrations/sslcommerz/route.ts` | **POST** | Add detailed logging | Track each step |
| `/api/integrations/sslcommerz/route.ts` | **POST** | Return error details | Help with debugging |
| `/api/integrations/sslcommerz/route.ts` | **DELETE** | Only require `organizationId` | `storeId` is optional |
| `/api/integrations/sslcommerz/route.ts` | **DELETE** | Remove `storeId` from delete filter | Not needed for isolation |
| `/api/integrations/sslcommerz/route.ts` | **DELETE** | Add session logging | Debug session values |

## 🔍 Possible Error Scenarios

### Scenario 1: Missing `organizationId` in Session
**Symptoms:** Toast shows "No organization found for this account"
**Logs:**
```
[SSLCommerz POST] Session data: { organizationId: undefined, storeId: undefined, userId: 'xxx' }
[SSLCommerz POST] No organizationId in session
```
**Solution:** Check auth.ts JWT callback - verify Membership query is working

### Scenario 2: Encryption Key Issue
**Symptoms:** 500 error during credential save
**Logs:**
```
[SSLCommerz POST] Encrypting credentials...
[SSLCommerz POST] Error: Error: Encryption key must be at least 32 characters
```
**Solution:** Set `CREDENTIALS_ENCRYPTION_KEY` in `.env.local`
```bash
CREDENTIALS_ENCRYPTION_KEY="your-32-char-or-longer-key-here"
```

### Scenario 3: Database Connection Issue
**Symptoms:** 500 error, Prisma-related error
**Logs:**
```
[SSLCommerz POST] Upserting configuration...
[SSLCommerz POST] Error: PrismaClientInitializationError
```
**Solution:** Check `DATABASE_URL` in `.env.local` and verify database is running

### Scenario 4: Unique Constraint Violation
**Symptoms:** 500 error, duplicate key error
**Logs:**
```
[SSLCommerz POST] Error: Unique constraint failed on fields: (`organizationId`,`gateway`)
```
**Solution:** This shouldn't happen with upsert, but if it does, check for concurrent requests

## ✅ Expected Behavior After Fix

### User Flow:
1. ✅ User navigates to `/dashboard/integrations`
2. ✅ Clicks "Configure" on SSLCommerz card
3. ✅ Enters Store ID and Password
4. ✅ Clicks "Save Credentials"
5. ✅ Sees success toast: "SSLCommerz credentials saved"
6. ✅ Configuration saved in database with encrypted credentials
7. ✅ Card updates to show "Configured" status

### Database State:
```sql
SELECT id, organization_id, store_id, gateway, is_active, config
FROM payment_configuration
WHERE gateway = 'SSLCOMMERZ'
LIMIT 1;

-- Expected result:
-- id: cfg_abc123
-- organization_id: org_xyz789
-- store_id: NULL or store_def456 (optional)
-- gateway: SSLCOMMERZ
-- is_active: false (until toggled)
-- config: a1b2c3d4:e5f6g7h8... (encrypted)
```

## 📝 Next Steps

1. **Try to save credentials again** - The fix should allow saving without storeId
2. **Check terminal logs** - Look for the detailed step-by-step logs
3. **Report back the logs** - If still failing, share the error details from logs
4. **Verify encryption** - Check that credentials are encrypted in database

## 🎯 What Changed

**Before:**
- Required BOTH `organizationId` AND `storeId` in session
- Generic error logging made debugging impossible
- Failed for users without direct store access

**After:**
- Only requires `organizationId` (which is always present)
- `storeId` is optional and defaults to `null`
- Detailed logging shows exactly where failures occur
- Error responses include actual error messages for debugging

The fix maintains **multi-tenant security** (via `organizationId`) while allowing **flexible store relationships**!
