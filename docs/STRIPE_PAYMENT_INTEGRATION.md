# Stripe Payment Integration - Implementation Guide

## Overview

This implementation provides complete Stripe payment processing for the StormCom multi-tenant e-commerce platform, including checkout sessions, webhook handling, refund processing, and multi-currency support.

## Features Implemented

### 1. Database Schema

**New Models:**
- `PaymentAttempt` - Tracks all payment attempts with status (PENDING, SUCCESS, FAILED)
- `Refund` - Manages refund records with status tracking (PENDING, COMPLETED, FAILED)

**Updated Models:**
- `Store` - Added Stripe Connect fields (stripeAccountId, stripeSecretKey, stripePublishableKey)
- `Order` - Added paidAt timestamp and relations to PaymentAttempt and Refund

### 2. Payment Service (`src/lib/services/payment.service.ts`)

**Methods:**
- `createCheckoutSession(params)` - Creates Stripe Checkout session with order details
- `processRefund(params)` - Processes full or partial refunds with inventory restoration
- `getPaymentIntent(paymentIntentId, stripeAccountId?)` - Retrieves payment intent details

**Features:**
- Multi-currency support (USD, BDT, EUR, GBP, etc.)
- Stripe Connect support for multi-tenant marketplace
- Idempotency key support for safe retries
- Automatic inventory restoration on refunds
- Payment attempt tracking for audit trail

### 3. Webhook Handler (`src/app/api/webhooks/stripe/route.ts`)

**Events Handled:**
- `checkout.session.completed` - Updates order to PAID status
- `payment_intent.succeeded` - Confirms payment success
- `payment_intent.payment_failed` - Records payment failure with error details
- `charge.refunded` - Updates refund status to COMPLETED

**Security:**
- Webhook signature verification using Stripe secret
- Raw body parsing for signature validation
- Error logging for debugging

### 4. Create Session API (`src/app/api/payments/create-session/route.ts`)

**Features:**
- Authentication required (NextAuth session)
- Authorization check (user must be member of store's organization)
- Order status validation (prevents payment for paid/canceled/refunded orders)
- Returns sessionId and sessionUrl for Stripe Checkout redirect

### 5. CheckoutButton Component (`src/components/checkout-button.tsx`)

**Features:**
- Client-side component for initiating payment
- Loading state with spinner during session creation
- Error handling with toast notifications
- Automatic redirect to Stripe Checkout

## Environment Variables

Add these to `.env.local`:

```bash
# Stripe Configuration
STRIPE_SECRET_KEY="sk_test_..."              # Get from Stripe Dashboard
STRIPE_PUBLISHABLE_KEY="pk_test_..."         # Get from Stripe Dashboard
STRIPE_WEBHOOK_SECRET="whsec_..."            # Get from Stripe CLI or Dashboard
```

## Database Migration

Run the following to apply schema changes:

```bash
# Generate Prisma client
npm run prisma:generate

# Create migration
npx prisma migrate dev --name add-payment-models

# Or if you want to apply migration without prompts
npx prisma migrate deploy
```

## Stripe Configuration

### 1. Get API Keys

1. Go to [Stripe Dashboard](https://dashboard.stripe.com/test/apikeys)
2. Copy "Publishable key" (starts with `pk_test_`)
3. Copy "Secret key" (starts with `sk_test_`)

### 2. Set Up Webhooks

#### Local Development (Stripe CLI)

```bash
# Install Stripe CLI
# macOS: brew install stripe/stripe-cli/stripe
# Windows: scoop install stripe
# Linux: Download from https://github.com/stripe/stripe-cli/releases

# Login to Stripe
stripe login

# Forward webhooks to local server
stripe listen --forward-to localhost:3000/api/webhooks/stripe

# Copy the webhook signing secret (starts with whsec_)
# Add to .env.local as STRIPE_WEBHOOK_SECRET
```

#### Production (Stripe Dashboard)

1. Go to [Webhooks](https://dashboard.stripe.com/test/webhooks)
2. Click "Add endpoint"
3. Enter URL: `https://your-domain.com/api/webhooks/stripe`
4. Select events:
   - `checkout.session.completed`
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`
   - `charge.refunded`
5. Copy the webhook signing secret
6. Add to production environment as `STRIPE_WEBHOOK_SECRET`

## Testing

### Test Cards

Stripe provides test cards for different scenarios:

```
# Successful payment
4242 4242 4242 4242

# Card declined
4000 0000 0000 0002

# Insufficient funds
4000 0000 0000 9995

# Expired card
4000 0000 0000 0069

# Any future expiration date (e.g., 12/34)
# Any 3-digit CVC
# Any billing postal code
```

### Test Workflow

1. **Create an order** through the application
2. **Click "Proceed to Payment"** on order page
3. **Complete checkout** using test card `4242 4242 4242 4242`
4. **Verify webhook** receives `checkout.session.completed` event
5. **Check database**:
   - Order status changed to `PAID`
   - PaymentAttempt created with `SUCCESS` status
   - `paidAt` timestamp set

### Test Refund Workflow

1. **Create a paid order** (follow steps above)
2. **Process refund** via admin panel or API
3. **Verify webhook** receives `charge.refunded` event
4. **Check database**:
   - Refund status changed to `COMPLETED`
   - Order status changed to `REFUNDED` (if full refund)
   - Inventory restored

### Webhook Testing with Stripe CLI

```bash
# Test checkout completion
stripe trigger checkout.session.completed

# Test payment success
stripe trigger payment_intent.succeeded

# Test payment failure
stripe trigger payment_intent.payment_failed

# Test refund
stripe trigger charge.refunded
```

## Usage Examples

### Frontend Usage

```tsx
import { CheckoutButton } from "@/components/checkout-button";

export default function OrderPage({ orderId }: { orderId: string }) {
  return (
    <div>
      <h1>Order Summary</h1>
      {/* Order details */}
      <CheckoutButton orderId={orderId} />
    </div>
  );
}
```

### Backend Usage

```typescript
import { paymentService } from "@/lib/services/payment.service";

// Create checkout session
const session = await paymentService.createCheckoutSession({
  orderId: "clx...",
  storeId: "clx...",
  successUrl: "https://example.com/success",
  cancelUrl: "https://example.com/cancel",
});

// Process refund
const refund = await paymentService.processRefund({
  orderId: "clx...",
  amount: 50.00,
  reason: "REQUESTED_BY_CUSTOMER",
  idempotencyKey: "refund_clx...",
});
```

## Multi-Currency Support

The system supports multiple currencies through Stripe:

- **USD** - US Dollar (default)
- **BDT** - Bangladeshi Taka
- **EUR** - Euro
- **GBP** - British Pound
- And [130+ more currencies](https://stripe.com/docs/currencies)

Currency is set at the Store level (`store.currency`). All amounts are stored in the smallest currency unit (cents for USD, paisa for BDT).

## Stripe Connect (Multi-Tenant)

For marketplace scenarios where each store has its own Stripe account:

1. **Store Setup:**
   - Store owner connects Stripe account
   - Store record updated with `stripeAccountId`, `stripeSecretKey`, `stripePublishableKey`

2. **Payment Flow:**
   - Platform uses store's Stripe credentials
   - Payments go directly to store's Stripe account
   - Platform can take fees via application fees (future enhancement)

## Security Considerations

1. **Webhook Signature Verification:**
   - All webhooks validate Stripe signature
   - Prevents spoofing attacks

2. **Environment Variables:**
   - Stripe keys stored in environment variables
   - Never committed to version control
   - Encrypted in database for Stripe Connect accounts

3. **Authorization:**
   - User must be member of store's organization
   - Order ownership validated before creating session

4. **Idempotency:**
   - Refunds use idempotency keys
   - Prevents duplicate refunds

## Performance Metrics

- **Checkout Session Creation:** < 500ms
- **Webhook Processing:** < 2 seconds
- **Refund Processing:** < 3 seconds

## Troubleshooting

### Webhook not receiving events

1. Check Stripe CLI is running: `stripe listen --forward-to localhost:3000/api/webhooks/stripe`
2. Verify `STRIPE_WEBHOOK_SECRET` matches CLI output
3. Check server logs for signature verification errors

### Payment not updating order

1. Check webhook endpoint is accessible
2. Verify order metadata includes `orderId`
3. Check database for PaymentAttempt records

### Refund fails

1. Verify order has successful PaymentAttempt
2. Check refundable balance (total - already refunded)
3. Ensure payment intent ID is correct

## Future Enhancements

- [ ] Add Stripe Elements for embedded checkout
- [ ] Support for subscription payments
- [ ] Application fees for marketplace
- [ ] Payment method management (save cards)
- [ ] 3D Secure support for SCA compliance
- [ ] Multi-currency pricing (show customer currency)
- [ ] Payment link generation
- [ ] Invoice generation and email
