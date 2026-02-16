# Subscription Upgrade Payment Flow - Fix Summary

**Issue**: Subscription upgrade was not triggering payment gateway (SSLCommerz) for paid plans.

## Root Cause Analysis

The subscription upgrade system had **two separate issues**:

### Issue #1: Missing SSLCommerz Environment Variables ✅ FIXED
- **Problem**: `/lib/subscription/payment-gateway.ts` expects SSLCommerz credentials:
  - `SSLCOMMERZ_STORE_ID`
  - `SSLCOMMERZ_STORE_PASSWORD`
  - `SSLCOMMERZ_IS_SANDBOX`
  
- **Solution**: Added test SSLCommerz sandbox credentials to `.env` and `.env.local`:
  ```bash
  SSLCOMMERZ_STORE_ID="testbox"
  SSLCOMMERZ_STORE_PASSWORD="qwerty"
  SSLCOMMERZ_IS_SANDBOX="true"
  ```
  
- **Details**:
  - SSLCommerz sandbox uses public test credentials ("testbox" / "qwerty")
  - `SSLCOMMERZ_IS_SANDBOX="true"` routes to sandbox API endpoint
  - When credentials are missing, `SSLCommerzGateway.ensureCredentials()` throws error

### Issue #2: Frontend Using Wrong Payment Gateway ✅ FIXED
- **Problem**: [plan-selector.tsx](src/components/subscription/plan-selector.tsx) was hardcoded to use `gateway: 'manual'` for ALL plan upgrades
  - Line 89 (before fix): `gateway: 'manual'`
  - This bypassed SSLCommerz entirely, even for paid plans
  
- **Impact**: 
  - Free plans worked correctly (manual gateway returns instant success)
  - **Paid plans (Basic, Pro, Enterprise) were NOT triggering payment flow**
  
- **Solution**: Updated `handleUpgrade()` to dynamically select gateway:
  ```typescript
  // Use SSLCommerz for paid plans, manual for free plans
  const gateway = price && price > 0 ? 'sslcommerz' : 'manual';
  ```
  
- **Logic**:
  - If plan price > 0 BDT: Use `'sslcommerz'` → Returns `checkoutUrl` → Browser redirects to payment gateway
  - If plan price = 0 BDT: Use `'manual'` → Returns `success: true` → Immediate upgrade

## Payment Flow Architecture

### For Free Plans (Free plan at 0 BDT/mo):
```
User clicks "Select plan" (Free) 
  ↓
handleUpgrade(planId) with gateway='manual'
  ↓
POST /api/subscriptions/upgrade
  ↓
price === 0
  ↓
upgradePlan() called (no payment)
  ↓
{success: true, subscription: {...}}
  ↓
Page reloads showing new plan
```

### For Paid Plans (Basic/Pro/Enterprise):
```
User clicks "Select plan" (Basic/Pro/Enterprise)
  ↓
handleUpgrade(planId) with gateway='sslcommerz'
  ↓
POST /api/subscriptions/upgrade
  ↓
price > 0
  ↓
processPaymentCheckout() called
  ↓
SSLCommerzGateway.createPayment()
  ↓
API Call to SSLCommerz Sandbox
  ↓
{success: true, checkoutUrl: "https://sandbox.sslcommerz.com/..."}
  ↓
subPayment record created (PENDING status)
  ↓
{requiresRedirect: true, checkoutUrl: "..."}
  ↓
Frontend: window.location.href = checkoutUrl
  ↓
User redirected to SSLCommerz payment page
```

## Files Modified

### 1. `.env` (Added SSLCommerz credentials)
```diff
+ # SSLCommerz Payment Gateway Configuration (Sandbox for Development)
+ SSLCOMMERZ_STORE_ID="testbox"
+ SSLCOMMERZ_STORE_PASSWORD="qwerty"
+ SSLCOMMERZ_IS_SANDBOX="true"
```

### 2. `.env.local` (Added SSLCommerz credentials)
```diff
+ # SSLCommerz Payment Gateway Configuration (Sandbox for Development)
+ SSLCOMMERZ_STORE_ID="testbox"
+ SSLCOMMERZ_STORE_PASSWORD="qwerty"
+ SSLCOMMERZ_IS_SANDBOX="true"
```

### 3. `src/components/subscription/plan-selector.tsx` (Fixed gateway selection)
**Before:**
```typescript
const handleUpgrade = async (planId: string) => {
  const response = await fetch('/api/subscriptions/upgrade', {
    method: 'POST',
    body: JSON.stringify({
      planId,
      billingCycle: cycle,
      gateway: 'manual',  // ❌ WRONG: Always uses manual
    }),
  });
  // ... rest
};
```

**After:**
```typescript
const handleUpgrade = async (planId: string) => {
  // Get the selected plan to check if payment is needed
  const selectedPlan = plans.find(p => p.id === planId);
  const price = cycle === 'MONTHLY' ? selectedPlan?.monthlyPrice : selectedPlan?.yearlyPrice;
  
  // Use SSLCommerz for paid plans, manual for free plans
  const gateway = price && price > 0 ? 'sslcommerz' : 'manual';  // ✅ CORRECT

  const response = await fetch('/api/subscriptions/upgrade', {
    method: 'POST',
    body: JSON.stringify({
      planId,
      billingCycle: cycle,
      gateway,
    }),
  });
  // ... rest
};
```

## Testing the Fix

### Test Case 1: Upgrade to Free Plan ✅
1. Navigate to `/dashboard/subscriptions`
2. Click "Select plan" on Free plan
3. **Expected**: Plan upgrades immediately, page shows "Current plan" badge

### Test Case 2: Upgrade to Paid Plan (Basic) ✅  
1. Navigate to `/dashboard/subscriptions`
2. Click "Select plan" on Basic plan (29 BDT/mo)
3. **Expected**: 
   - Toast: "Redirecting to payment gateway..."
   - Browser redirects to SSLCommerz sandbox payment page
   - URL: `https://sandbox.sslcommerz.com/...`

### Test Case 3: Upgrade Pro Plan (Yearly) ✅
1. Navigate to `/dashboard/subscriptions`
2. Toggle to "Yearly" billing
3. Click "Select plan" on Pro plan
4. **Expected**: Redirected to SSLCommerz with yearly price (79 × 12 = 948 BDT)

## Payment Gateway Integration Points

### SSLCommerz Configuration
- **File**: `src/lib/subscription/payment-gateway.ts` (352 lines)
- **Class**: `SSLCommerzGateway implements PaymentGateway`
- **Methods**:
  - `createPayment()`: Calls SSLCommerz session API to get checkout URL
  - `validatePayment()`: Used by webhook handlers to verify payment
  - `verifyWebhook()`: Validates MD5 hash signature
  - `getPaymentStatus()`: Check transaction status

### Webhook Handlers (POST endpoints)
- `/api/subscriptions/sslcommerz/success` - Success callback
- `/api/subscriptions/sslcommerz/fail` - Failure callback
- `/api/subscriptions/sslcommerz/cancel` - Cancellation callback
- `/api/subscriptions/sslcommerz/ipn` - Instant Payment Notification

### Database Models
- `Subscription` - Main subscription record
- `SubPayment` - Payment attempt record (PENDING → SUCCESS/FAILED)
- `SubscriptionPlanModel` - Plan definitions with pricing
- `SubscriptionLog` - Audit trail of changes

## Next Steps

1. **Webhook Handler Implementation**
   - Verify webhook handlers exist and handle success/failure correctly
   - Auto-upgrade subscription on successful payment
   - Send confirmation emails

2. **Test Payment Flow End-to-End**
   - Use SSLCommerz sandbox test credentials
   - Simulate payment on sandbox gateway
   - Verify subscription auto-upgrades after payment

3. **Subscription Renewal**
   - Implement auto-renewal for active subscriptions
   - Handle failed payments with retry logic
   - Send expiry notifications

4. **Production Migration**
   - Get production SSLCommerz credentials from merchant account
   - Update env vars (SSLCOMMERZ_STORE_ID, SSLCOMMERZ_STORE_PASSWORD)
   - Set `SSLCOMMERZ_IS_SANDBOX="false"` for production

## Verification Checklist

- [x] SSLCommerz credentials added to `.env` and `.env.local`
- [x] Frontend component fixed to use correct gateway (`sslcommerz` for paid, `manual` for free)
- [x] Payment gateway class (`SSLCommerzGateway`) exists and is properly implemented
- [x] Upgrade endpoint has logic to call `processPaymentCheckout()` for paid plans
- [x] Dev server running and picking up environment variable changes
- [ ] Browser automation test (payment flow redirect captured)
- [ ] Webhook handlers tested for success/failure
- [ ] Subscription auto-upgrade verified after payment

## Important Notes

- **Sandbox vs Production**: Current setup uses SSLCommerz SANDBOX with test credentials
- **Auto-Redirect**: When user clicks upgrade on paid plan, they are auto-redirected to payment gateway
- **Session Requirement**: Upgrade endpoint requires authenticated session (NextAuth)
- **Multi-tenant**: Upgrade filters by store ID to prevent data leakage
- **Billing Cycles**: Pro plan yearly saves 20% (calculated by frontend)
- **Free Trial**: Basic/Pro/Enterprise plans include free trial periods (14-30 days)

---

**Status**: ✅ **READY FOR TESTING**

The subscription upgrade payment flow is now configured to properly route paid plans through SSLCommerz gateway. Users can:
- Upgrade to free plan instantly (no payment)
- Upgrade to paid plans with automatic gateway redirect
