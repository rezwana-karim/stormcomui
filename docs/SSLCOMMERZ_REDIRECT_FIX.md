# SSLCommerz Payment Redirect Fix - Testing Guide

## Problem Fixed
The checkout page was showing the SSLCommerz credit card option but not redirecting to the payment gateway after order submission.

## Root Cause
The order creation API (`POST /api/orders`) was only creating the order but NOT initiating the SSLCommerz payment session. The checkout page expected a `paymentUrl` in the response to redirect to the gateway, but it was never being generated.

## Solution Implemented

### Updated Files

1. **`src/app/api/orders/route.ts`** - Modified POST endpoint to:
   - Detect when `paymentMethod === 'CREDIT_CARD'`
   - Automatically call `PaymentOrchestrator.createPayment()` after order creation
   - Return `paymentUrl` (gateway URL) and `sessionId` in response
   - Handle payment initiation errors gracefully

### How It Works Now

```
User submits checkout form
        ↓
POST /api/orders (with paymentMethod: "CREDIT_CARD")
        ↓
Order created (status: PENDING)
        ↓
PaymentOrchestrator.createPayment() called automatically
        ↓
SSLCommerz payment session created
        ↓
Response: { order: {...}, paymentUrl: "https://...", sessionId: "..." }
        ↓
Checkout page reads paymentUrl
        ↓
window.location.href = paymentUrl (REDIRECT)
        ↓
User sees SSLCommerz payment gateway
```

## Prerequisites for Testing

### 1. Payment Configuration Required

The system needs a `PaymentConfiguration` record in the database. Check if it exists:

```sql
SELECT * FROM "PaymentConfiguration" WHERE gateway = 'SSLCOMMERZ';
```

If it doesn't exist, create it:

```sql
-- Get your organization ID first
SELECT id, name FROM "Organization";

-- Create payment configuration (replace 'your-org-id' with actual ID)
INSERT INTO "PaymentConfiguration" ("id", "organizationId", "gateway", "isActive", "isTestMode", "config", "createdAt", "updatedAt")
VALUES (
  gen_random_uuid(),
  'your-org-id',  -- Replace with actual organization ID
  'SSLCOMMERZ',
  true,
  true,
  '{"storeId": "codes69458c0f36077", "storePassword": "codes69458c0f36077@ssl"}'::jsonb,
  NOW(),
  NOW()
);
```

Or using Prisma in Node.js:

```javascript
// create-payment-config.mjs
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function createPaymentConfig() {
  // Get first organization
  const org = await prisma.organization.findFirst();
  
  if (!org) {
    throw new Error('No organization found. Create one first.');
  }

  const config = await prisma.paymentConfiguration.create({
    data: {
      organizationId: org.id,
      gateway: 'SSLCOMMERZ',
      isActive: true,
      isTestMode: true,
      config: {
        storeId: process.env.SSLCOMMERZ_STORE_ID || 'codes69458c0f36077',
        storePassword: process.env.SSLCOMMERZ_STORE_PASSWORD || 'codes69458c0f36077@ssl',
      },
    },
  });

  console.log('✅ Payment configuration created:', config);
  await prisma.$disconnect();
}

createPaymentConfig();
```

### 2. Environment Variables

Ensure `.env.local` has:

```bash
SSLCOMMERZ_STORE_ID="codes69458c0f36077"
SSLCOMMERZ_STORE_PASSWORD="codes69458c0f36077@ssl"
SSLCOMMERZ_IS_SANDBOX="true"
SSLCOMMERZ_SESSION_API="https://sandbox.sslcommerz.com/gwprocess/v3/api.php"
SSLCOMMERZ_VALIDATION_API="https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php"
```

### 3. Dev Server Running

```bash
npm run dev
```

Server should be at `http://localhost:3000`

## Testing Steps

### Step 1: Navigate to Storefront
```
http://localhost:3000/store/acme-store
```

### Step 2: Add Product to Cart
- Click on any product
- Click "Add to Cart"
- View cart (click cart icon)

### Step 3: Proceed to Checkout
- Click "Proceed to Checkout"
- Fill in customer information:
  - Email: test@example.com
  - First Name: John
  - Last Name: Doe
  - Phone: +1234567890

### Step 4: Fill Shipping Address
- Address: 123 Main Street
- City: Dhaka
- State: Dhaka
- Postal Code: 1200
- Country: Bangladesh

### Step 5: Select Credit Card Payment
- In "Payment Method" section, select:
  ✅ **"Credit/Debit Card (SSLCommerz)"**

### Step 6: Place Order and Monitor Network
**Open Browser DevTools** (F12) → Network Tab

Click "Place Order" button

**Expected Request:**
```
POST /api/orders
Headers:
  x-store-id: {storeId}
Body:
  {
    "customerEmail": "test@example.com",
    "customerName": "John Doe",
    "customerPhone": "+1234567890",
    "shippingAddress": "123 Main Street, Dhaka, Dhaka 1200, Bangladesh",
    "items": [...],
    "paymentMethod": "CREDIT_CARD"
  }
```

**Expected Response (NEW):**
```json
{
  "order": {
    "id": "...",
    "orderNumber": "ORD-20251220-0001",
    "status": "PENDING",
    "paymentStatus": "PENDING",
    "totalAmount": 1000
  },
  "paymentUrl": "https://sandbox.sslcommerz.com/gwprocess/v3/process.php?sslc_data=...",
  "sessionId": "..."
}
```

### Step 7: Verify Redirect
After response, browser should **automatically redirect** to:
```
https://sandbox.sslcommerz.com/gwprocess/v3/process.php?sslc_data=...
```

### Step 8: Complete Payment on Gateway
On SSLCommerz page, use test card:
- Card Number: `4111 1111 1111 1111`
- Expiry: `12/25`
- CVV: `123`
- Card Holder Name: `Test User`

Click "Pay Now"

### Step 9: Verify Success Redirect
After payment, SSLCommerz should redirect back to:
```
http://localhost:3000/store/acme-store/checkout/success?orderId=...
```

## Troubleshooting

### Issue 1: "Gateway not configured" Error

**Symptom:**
```json
{
  "order": {...},
  "paymentError": "SSLCOMMERZ is not configured for this store"
}
```

**Solution:**
Create PaymentConfiguration record (see Prerequisites section above)

### Issue 2: No Redirect After Order Submission

**Check 1:** Browser Console Errors
```javascript
// Open DevTools → Console
// Look for errors in checkout page
```

**Check 2:** Network Response
```
// DevTools → Network → POST /api/orders
// Check if response includes "paymentUrl" field
```

**Check 3:** Checkout Page Logic
```javascript
// In src/app/store/[slug]/checkout/page.tsx
// Around line 220, verify:
if (data.paymentMethod === "CREDIT_CARD" && result.paymentUrl) {
  window.location.href = result.paymentUrl;  // This should execute
  return;
}
```

### Issue 3: Payment Orchestrator Error

**Check Server Logs:**
```bash
# Terminal running npm run dev
# Look for errors from PaymentOrchestrator
```

**Common Errors:**
- "Missing required fields" → Check if customerEmail, customerName, etc. are passed
- "Gateway not found" → PaymentConfiguration missing or inactive
- "Invalid credentials" → Check SSLCOMMERZ_STORE_ID and SSLCOMMERZ_STORE_PASSWORD

### Issue 4: 500 Error from Orders API

**Check:**
1. Server logs for detailed error
2. Verify PaymentOrchestrator is importable:
   ```bash
   npm run type-check  # Should pass without errors
   ```
3. Check if `@/lib/payments/payment-orchestrator` exists

## Testing Checklist

- [ ] Payment configuration exists in database
- [ ] Environment variables are set
- [ ] Dev server running without errors
- [ ] Can access storefront
- [ ] Can add products to cart
- [ ] Checkout form loads properly
- [ ] Credit card option is visible and selectable
- [ ] Clicking "Place Order" creates order
- [ ] Response includes `paymentUrl` field
- [ ] Browser redirects to SSLCommerz gateway
- [ ] SSLCommerz page loads
- [ ] Can enter test card details
- [ ] Payment completes successfully
- [ ] Redirects back to success page

## Quick Debug Commands

```bash
# Check if payment config exists
npx prisma studio  # Open Prisma Studio → PaymentConfiguration table

# Check server logs
# Just watch the terminal running npm run dev

# Test order creation directly (optional)
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -H "x-store-id: your-store-id" \
  -d '{
    "customerEmail": "test@example.com",
    "customerName": "John Doe",
    "customerPhone": "+1234567890",
    "shippingAddress": "123 Main St",
    "items": [{
      "productId": "product-id",
      "quantity": 1
    }],
    "paymentMethod": "CREDIT_CARD"
  }'
```

## Expected Behavior Summary

### Before Fix
❌ Order created but no paymentUrl returned  
❌ Checkout page stays on same page  
❌ No redirect to SSLCommerz  
❌ Cannot complete payment  

### After Fix
✅ Order created successfully  
✅ PaymentOrchestrator initiates SSLCommerz session  
✅ Response includes paymentUrl  
✅ Browser redirects to SSLCommerz gateway  
✅ User can complete payment with test card  
✅ Successful redirect back to store  

## Related Files

- **Order Creation**: `src/app/api/orders/route.ts` (MODIFIED)
- **Payment Orchestrator**: `src/lib/payments/payment-orchestrator.ts`
- **SSLCommerz Service**: `src/lib/payments/providers/sslcommerz.service.ts`
- **Checkout Page**: `src/app/store/[slug]/checkout/page.tsx`
- **Success Page**: `src/app/store/[slug]/checkout/success/page.tsx`

## Next Steps After Testing

1. **Create Payment Config** - If missing, add to database
2. **Test End-to-End** - Complete full checkout flow
3. **Handle Webhook** - Ensure payment status updates work
4. **Error Handling** - Test failure scenarios
5. **Production Config** - When ready, add production SSLCommerz credentials

## Support

If redirect still not working after following this guide:

1. Share browser console errors
2. Share network response from `/api/orders`
3. Share server logs from terminal
4. Verify PaymentConfiguration exists in database
