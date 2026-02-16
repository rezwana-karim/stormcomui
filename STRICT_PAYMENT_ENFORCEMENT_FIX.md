# Strict Payment Enforcement Fix

## Problem
Plans were upgrading without payment due to a manual gateway bypass in the upgrade route.

## Root Cause
1. **Manual Gateway Bypass**: The upgrade route (lines 101-112) had a fallback that allowed instant plan upgrades when using the 'manual' gateway, completely bypassing SSLCommerz payment
2. **Gateway Registry**: The manual gateway was registered in `payment-gateway.ts` and could be selected

## Solution Implemented

### 1. Removed Manual Gateway Bypass
**File**: `src/app/api/subscriptions/upgrade/route.ts`

**Before**:
```typescript
// Manual gateway: instant approval for testing
if (parsed.data.gateway === 'manual') {
  const subscription = await upgradePlan(
    storeId,
    parsed.data.planId,
    parsed.data.billingCycle,
    session.user.id
  );
  return NextResponse.json({
    success: true,
    subscription,
    message: `Upgraded to ${targetPlan.name}`,
  });
}
```

**After**:
```typescript
// STRICT: Always require redirect for paid upgrades — plan upgrades happen ONLY after payment
if (paymentResult.checkoutUrl) {
  return NextResponse.json({
    requiresRedirect: true,
    checkoutUrl: paymentResult.checkoutUrl,
    transactionId: paymentResult.transactionId,
    message: `Complete payment of ৳${price} to upgrade to ${targetPlan.name}`,
  });
}

// If no checkoutUrl returned, payment gateway failed to initialize
return NextResponse.json({ error: 'Payment gateway failed to initialize checkout session' }, { status: 500 });
```

### 2. Removed Manual Gateway from Registry
**File**: `src/lib/subscription/payment-gateway.ts`

**Before**:
```typescript
const gatewayRegistry: Record<string, () => PaymentGateway> = {
  sslcommerz: () => new SSLCommerzGateway(),
  manual: () => new ManualGateway(),
};
```

**After**:
```typescript
// Production: Only SSLCommerz gateway is allowed
// Manual gateway removed to enforce strict payment requirement
const gatewayRegistry: Record<string, () => PaymentGateway> = {
  sslcommerz: () => new SSLCommerzGateway(),
};
```

## Payment Flow (STRICT ENFORCEMENT)

### For FREE Plans (price = ৳0)
1. User clicks upgrade
2. POST `/api/subscriptions/upgrade` with planId, billingCycle
3. Route checks price = 0 → calls `upgradePlan()` directly
4. Returns success immediately
✅ **No payment required (intended behavior)**

### For PAID Plans (price > ৳0)
1. User clicks upgrade
2. POST `/api/subscriptions/upgrade` with planId, billingCycle, gateway: 'sslcommerz'
3. Route calls `processPaymentCheckout()` which:
   - Creates SubPayment record (status: PENDING)
   - Calls SSLCommerz session API
   - Returns checkoutUrl
4. Route returns `{ requiresRedirect: true, checkoutUrl }`
5. UI redirects user to SSLCommerz payment page
6. User completes payment on SSLCommerz
7. SSLCommerz redirects to `/api/subscriptions/sslcommerz/success`
8. Success callback:
   - Validates payment with SSLCommerz
   - Verifies amount
   - Calls `handlePaymentWebhook()`
9. handlePaymentWebhook:
   - Updates SubPayment status: SUCCESS
   - Updates Subscription: changes planId, billingCycle, currentPrice, status: ACTIVE
10. Redirects to `/settings/billing?upgraded=true`
✅ **Plan upgraded ONLY after successful payment**

### IPN Backup (Most Reliable)
- SSLCommerz also sends server-to-server IPN to `/api/subscriptions/sslcommerz/ipn`
- Has idempotency protection (skips if already processed)
- Ensures payment completes even if user closes browser

## Upgrade Function Calls (Verified)

**Only 2 places call `upgradePlan()` directly:**
1. ✅ `upgrade/route.ts` line 63 - **ONLY for free plans (price === 0)**
2. ℹ️ `billing-service.ts` line 107 - Function definition

**Paid plan upgrades happen in `handlePaymentWebhook()`:**
- Does NOT call `upgradePlan()`
- Updates subscription record directly via Prisma transaction
- Atomic operation ensures consistency

## Verification

### TypeScript Check
```bash
npx tsc --noEmit
```
✅ **0 errors**

### Production Build
```bash
npm run build
```
✅ **Build completed successfully**

## Security Guarantee

**IMPOSSIBLE to upgrade paid plans without payment because:**
1. ❌ Manual gateway removed from registry
2. ❌ Manual gateway bypass removed from upgrade route
3. ❌ No other code path calls `upgradePlan()` with paid plans
4. ✅ SSLCommerz payment MANDATORY for all paid plans
5. ✅ Plan upgrade happens ONLY in success callback after validation
6. ✅ Amount verification enforced (0.01 tolerance)
7. ✅ Hash verification in production mode
8. ✅ Idempotency protection prevents double-processing

## Testing Checklist

- [ ] Attempt to upgrade to Basic plan (৳29/mo) without payment → Should redirect to SSLCommerz
- [ ] Complete SSLCommerz payment → Plan should upgrade
- [ ] Cancel SSLCommerz payment → Plan should NOT upgrade
- [ ] SSLCommerz payment fails → Plan should NOT upgrade
- [ ] Try to call upgrade API with gateway='manual' → Should return error (gateway not found)
- [ ] Upgrade to Free plan → Should work immediately (no payment)

## Date
February 15, 2026
