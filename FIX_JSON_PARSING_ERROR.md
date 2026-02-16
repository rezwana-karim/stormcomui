# Fix: JSON Parsing Error on Plan Selection

## Problem
When selecting a subscription plan at `/dashboard/subscriptions`, users encountered:
```
Unexpected token '<', "<!DOCTYPE "... is not valid JSON
```

## Root Cause
The error occurred because:

1. **Frontend was using removed gateway**: `plan-selector.tsx` was sending `gateway: 'manual'` for free plans, but we removed the manual gateway from the payment gateway registry to enforce strict payment requirements.

2. **API returned 400 error as HTML**: When an invalid gateway was sent, the API threw an error that Next.js converted to an HTML error page instead of JSON.

3. **Frontend tried to parse HTML as JSON**: The `await response.json()` call failed because it received HTML (`<!DOCTYPE html>`) instead of JSON.

## Solution Applied

### 1. Fixed Plan Selector Component
**File**: `src/components/subscription/plan-selector.tsx`

**Before**:
```typescript
const gateway = price && price > 0 ? 'sslcommerz' : 'manual';

const response = await fetch('/api/subscriptions/upgrade', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    planId,
    billingCycle: cycle,
    gateway, // Could be 'manual' which doesn't exist
  }),
});

const result = await response.json(); // Fails if response is HTML
```

**After**:
```typescript
const response = await fetch('/api/subscriptions/upgrade', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    planId,
    billingCycle: cycle,
    gateway: 'sslcommerz', // Always use SSLCommerz (API handles free plans)
  }),
});

if (!response.ok) {
  const errorText = await response.text();
  let errorMessage = 'Upgrade failed';
  try {
    const errorData = JSON.parse(errorText);
    errorMessage = errorData.error || errorMessage;
  } catch {
    console.error('Non-JSON error response:', errorText);
  }
  toast.error(errorMessage);
  return;
}

const result = await response.json(); // Now safe
```

### 2. Fixed Billing Page
**File**: `src/app/settings/billing/page.tsx`

Applied the same error handling improvements:
- Always use `gateway: 'sslcommerz'`
- Check `response.ok` before parsing JSON
- Handle non-JSON error responses gracefully
- Fixed syntax error (extra `}` after `await res.json()`)

## How It Works Now

### Free Plans (price = ৳0)
1. Frontend sends `gateway: 'sslcommerz'`
2. API detects price = 0 in upgrade route (line 60-70)
3. API calls `upgradePlan()` directly without payment
4. Returns `{ success: true, subscription, message }`
5. Frontend shows success and reloads

### Paid Plans (price > ৳0)
1. Frontend sends `gateway: 'sslcommerz'`
2. API calls `processPaymentCheckout()`
3. SSLCommerz session API creates payment session
4. API returns `{ requiresRedirect: true, checkoutUrl }`
5. Frontend redirects to SSLCommerz payment page
6. After payment → success callback upgrades plan

## Environment Variables (Already Present)
```env
SSLCOMMERZ_STORE_ID="codes69458c0f36077"
SSLCOMMERZ_STORE_PASSWORD="codes69458c0f36077@ssl"
SSLCOMMERZ_IS_SANDBOX="true"
SSLCOMMERZ_SESSION_API="https://sandbox.sslcommerz.com/gwprocess/v3/api.php"
SSLCOMMERZ_VALIDATION_API="https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php"
```

✅ All SSLCommerz credentials are already configured in `.env.local`

## Testing Checklist

- [x] Dev server starts without errors
- [ ] Navigate to `/dashboard/subscriptions`
- [ ] Select a free plan → Should upgrade immediately
- [ ] Select a paid plan → Should redirect to SSLCommerz
- [ ] Cancel SSLCommerz payment → Should redirect back
- [ ] Complete SSLCommerz payment → Should upgrade plan

## Files Modified
1. `src/components/subscription/plan-selector.tsx` - Fixed gateway logic and error handling
2. `src/app/settings/billing/page.tsx` - Fixed gateway logic and error handling

## Dev Server Status
✅ Running on http://localhost:3000

## Date
February 16, 2026
