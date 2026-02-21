# HTTP 405 Payment Redirect Fix

## Issue
After successful payment in production (`https://codestormhub.live`), users were redirected to `/login?callbackUrl=%2Fsettings%2Fbilling` and encountered:
```
This page isn't working right now
If the problem continues, contact the site owner.
HTTP ERROR 405
```

## Root Cause
The subscription payment success callback routes only implemented POST handlers:
- `/api/subscriptions/sslcommerz/success/route.ts`
- `/api/subscriptions/sslcommerz/fail/route.ts`
- `/api/subscriptions/sslcommerz/cancel/route.ts`

**Problem**: SSLCommerz redirects the user's browser via **GET request** after payment completion, but these routes only accepted POST requests, resulting in `HTTP 405 Method Not Allowed`.

## Solution
Added GET handlers to all three SSLCommerz subscription callback routes. The GET and POST handlers now share the same logic by extracting it into a common function.

### Files Modified

#### 1. `/src/app/api/subscriptions/sslcommerz/success/route.ts`
- Extracted payment processing logic into `handleSuccessCallback()`
- Added `export async function GET(req: NextRequest)`
- Both GET and POST now call the same handler

#### 2. `/src/app/api/subscriptions/sslcommerz/fail/route.ts`
- Extracted failure handling into `handleFailCallback()`
- Added `export async function GET(req: NextRequest)`

#### 3. `/src/app/api/subscriptions/sslcommerz/cancel/route.ts`
- Extracted cancellation handling into `handleCancelCallback()`
- Added `export async function GET(req: NextRequest)`
- Updated to parse URL query parameters for GET requests

## Request Flow After Fix

### Success Flow
1. User completes payment on SSLCommerz payment page
2. SSLCommerz redirects browser: **GET** `https://codestormhub.live/api/subscriptions/sslcommerz/success?tran_id=...&val_id=...`
3. Route handler accepts GET request ✅
4. Validates payment with SSLCommerz API
5. Updates subscription and payment status
6. Redirects user: `https://codestormhub.live/settings/billing?upgraded=true&txn={tran_id}`

### Fail Flow
1. Payment fails on SSLCommerz
2. SSLCommerz redirects: **GET** `/api/subscriptions/sslcommerz/fail?tran_id=...`
3. Route handler accepts GET request ✅
4. Marks payment as FAILED
5. Redirects: `/settings/billing?error=payment_failed&txn={tran_id}`

### Cancel Flow
1. User cancels payment
2. SSLCommerz redirects: **GET** `/api/subscriptions/sslcommerz/cancel?tran_id=...`
3. Route handler accepts GET request ✅
4. Redirects: `/settings/billing?cancelled=true`

## Testing

### Type Check
```bash
npm run type-check
# ✅ Passed - No TypeScript errors
```

### Verification Steps
1. Start a subscription upgrade at `/settings/billing`
2. Complete payment on SSLCommerz sandbox
3. Verify redirect to `/settings/billing?upgraded=true` (no 405 error)
4. Check subscription status is updated in database

## Deployment

### Pre-Deployment Checklist
- [x] TypeScript compilation successful
- [x] All three routes support both GET and POST
- [x] Idempotency maintained (duplicate requests safe)
- [x] Error handling preserved
- [x] Logging unchanged

### Deploy Command
```bash
git add src/app/api/subscriptions/sslcommerz/
git commit -m "fix: Add GET handlers to subscription payment callbacks to resolve HTTP 405 error"
git push origin main
```

### Post-Deployment Verification
1. Monitor production logs for successful redirects
2. Test full subscription upgrade flow
3. Verify no 405 errors in error tracking

## Related Files
- **Payment Gateway**: `src/lib/subscription/payment-gateway.ts` (defines success_url)
- **Webhook Handler**: `src/lib/subscription/index.ts` (handles payment status updates)
- **Billing Page**: `src/app/settings/billing/page.tsx` (displays upgrade status)

## Notes
- This issue only affected subscription payments, not regular order checkout
- Production environment exposed the issue because sandbox testing often uses webhooks (POST) instead of browser redirects (GET)
- The IPN (Instant Payment Notification) route already had proper handling and was not affected

## Prevention
For future payment gateway integrations:
- Always implement both GET and POST handlers for callback URLs
- Test browser redirects separately from webhook POSTs
- Document which request method each gateway uses

---
**Status**: ✅ FIXED - Ready for production deployment  
**Priority**: CRITICAL (blocks payment completion)  
**Impact**: All subscription upgrades via SSLCommerz
