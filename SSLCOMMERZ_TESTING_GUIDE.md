# 🧪 SSLCommerz Toggle Fix - Testing Guide

## Test Objectives
1. ✅ Verify API security: Unauthenticated requests rejected (401)
2. ✅ Verify authenticated toggle works end-to-end
3. ✅ Verify error messages are displayed correctly
4. ✅ Verify credentials are encrypted in database
5. ✅ Verify multi-tenant isolation

## Test Results

### API Security Test ✅
**Endpoint:** `POST /api/payments/configurations/toggle`
**Request:** Unauthenticated request with `{ gateway: 'SSLCOMMERZ', isActive: true }`
**Result:** ✅ **401 Unauthorized** (correct)
**Conclusion:** API properly rejects unauthenticated requests

## Manual Testing Flow

### 1️⃣ **Setup Phase**
```bash
# Start dev server
npm run dev
# Available at: http://localhost:3000
```

### 2️⃣ **Navigate to Integrations**
- Go to: `http://localhost:3000/dashboard/integrations`
- Expected: SSLCommerz card appears in "Payment Gateways" section
- Card should show status: "Not configured"

### 3️⃣ **Add SSLCommerz Credentials**
- Click "Configure" or "Get Started" button on SSLCommerz card
- Form appears with fields:
  - Store ID: `teststore123`
  - Store Password: `testpassword`
  - Test Mode: Toggle (keep enabled for dev)
  - Active: Toggle (can be enabled now or later)
- Click "Save Credentials"

**Expected Results:**
- ✅ Toast: "SSLCommerz credentials saved"
- ✅ Form closes
- ✅ Card updates to show "Configured"
- ✅ Credentials encrypted in database

**Error Case - Invalid Credentials:**
- Clear Store ID
- Click "Save Credentials"
- Expected: Toast: "SSLCommerz Store ID and Store Password are required"

### 4️⃣ **Toggle Show in Checkout**
- On SSLCommerz card, find toggle switch "Show in Checkout"
- Toggle it ON

**Expected Results:**
- ✅ Toggle switch animation shows state change
- ✅ Toast: "SSLCommerz enabled – it will now appear in your storefront checkout."
- ✅ Card shows active badge

**Error Case - Toggle Before Configure:**
- Before adding credentials
- Try to toggle ON
- Expected: Toast with error message (might be "Not configured" or similar)

### 5️⃣ **Verify in Checkout**
- Go to storefront checkout page
- Expected: SSLCommerz appears as payment method option

### 6️⃣ **Toggle OFF**
- On SSLCommerz card, toggle "Show in Checkout" OFF
- Expected: Toast: "SSLCommerz disabled – removed from storefront checkout."
- Card shows disabled state

### 7️⃣ **Remove Integration**
- Click "Remove" button on card
- Confirm removal
- Card shows "Not configured" state
- Previous credentials deleted from database

## ✅ Code Quality Verification

### TypeScript Compilation
```bash
npm run type-check
# Expected: ✅ No errors found
```

### ESLint Validation
```bash
npm run lint
# Expected: ✅ Zero errors (warnings may be present)
# Known warnings: @typescript-eslint/no-unused-vars in next-auth.d.ts
```

### Build Verification
```bash
npm run build
# Expected: ✅ Complete build success with Turbopack
```

### Files Changed
- ✅ `/src/app/api/payments/configurations/toggle/route.ts` - Enhanced error handling
- ✅ `/src/app/api/integrations/sslcommerz/route.ts` - All handlers refactored
- ✅ `/src/components/integrations/sslcommerz-integration-card.tsx` - Better error display

## 🔍 Database Verification

### Check Encrypted Credentials
```sql
-- Connect to PostgreSQL
SELECT 
  id,
  organization_id,
  store_id,
  gateway,
  is_active,
  is_test_mode,
  config,
  created_at
FROM payment_configuration
WHERE gateway = 'SSLCOMMERZ'
ORDER BY updated_at DESC;
```

**Expected:**
- `config` field should start with hex characters (e.g., `a1b2c3d4...`) not `{`
- If starts with `{`, credentials are NOT encrypted (backward compatibility mode)
- Dates show creation/update timestamps

### Check Encryption
```typescript
// If config looks like: a1b2c3d4:e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3
// Structure: [IV_HEX]:[DATA_HEX] ✅ ENCRYPTED
// If config looks like: {"storeId":"xxx","storePassword":"yyy"}
// Structure: Plain JSON ⚠️ NOT ENCRYPTED (should only happen in backward compat)
```

## 🚨 Expected Error Scenarios

### 1. No Store Found
**Condition:** User not properly authenticated
**API Response:** 
```json
{
  "error": "No store found for this account",
  "configured": false
}
```
**UI Shows:** Toast error message

### 2. Payment Configuration Not Configured
**Condition:** Try to toggle before setting up credentials
**API Response:**
```json
{
  "error": "Payment gateway not configured. Please set up the gateway first.",
  "configured": false
}
```
**UI Shows:** Toast: "Payment gateway not configured. Please set up the gateway first."

### 3. Missing Required Fields
**Condition:** Save without entering Store ID or Password
**API Response:**
```json
{
  "error": "SSLCommerz Store ID and Store Password are required"
}
```
**UI Shows:** Toast: "SSLCommerz Store ID and Store Password are required"

### 4. Invalid Credential Format
**Condition:** Store ID with < 3 characters
**API Response:**
```json
{
  "error": "Invalid Store ID format"
}
```
**UI Shows:** Toast with error message

## 📋 Checklist for Completion

### Code Quality ✅
- [ ] TypeScript compiles without errors
- [ ] ESLint passes (zero errors, warnings OK)
- [ ] Build completes successfully

### Functionality ✅
- [ ] SSLCommerz card renders on integrations page
- [ ] Can add credentials
- [ ] Can toggle show/hide for checkout
- [ ] Can remove credentials
- [ ] Error messages display correctly

### Security ✅
- [ ] Unauthenticated requests return 401
- [ ] Role check works (OWNER/ADMIN only)
- [ ] Credentials encrypted in database
- [ ] No credentials exposed in API responses
- [ ] Multi-tenant: Can't access other org's configs

### Database ✅
- [ ] `PaymentConfiguration` records created correctly
- [ ] `config` field encrypted (starts with hex, not `{`)
- [ ] `organizationId` and `storeId` correctly set
- [ ] `isActive` and `isTestMode` flags working

### UI/UX ✅
- [ ] Button states update correctly
- [ ] Loading spinners show during operations
- [ ] Toast notifications appear for success/error
- [ ] Error messages are helpful and specific

## 🐛 Debugging Notes

### If Toggle Still Fails
1. **Check API Response:** Open DevTools → Network tab → Toggle request
   - Look for error message in response
   - Check status code (should be different from 401)
2. **Check Server Logs:** `npm run dev` shows API logs
   - Look for `[SSLCommerz Integration]` prefix in console
3. **Verify Database:** Run SQL query above to confirm config exists
4. **Check Encryption Key:** Verify `CREDENTIALS_ENCRYPTION_KEY` is set
   ```powershell
   Get-Content .env.local | Select-String "CREDENTIALS_ENCRYPTION_KEY"
   ```

### If Credentials Not Encrypting
1. Check `CREDENTIALS_ENCRYPTION_KEY` length (must be ≥32 chars)
2. Check `/src/lib/encryption.ts` exports correct functions
3. Verify import in route handler uses `encryptJsonCredential`

### If Multi-Tenant Access Issue
1. Verify session contains `organizationId` and `storeId`
2. Check membership record exists with `userId_organizationId` unique constraint
3. Verify role is OWNER or ADMIN for delete operations

## ✨ Success Criteria

**All tests pass when:**
1. ✅ Can save SSLCommerz credentials
2. ✅ Toggle switch changes active state
3. ✅ Error messages show for invalid operations
4. ✅ Credentials encrypted in database
5. ✅ Payment method appears in checkout when active
6. ✅ No console errors or warnings

**The fix is complete when all criteria are met!**
