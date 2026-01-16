# bKash Payment Gateway Integration

This document provides comprehensive documentation for the bKash payment gateway integration in StormComUI.

## Table of Contents

1. [Overview](#overview)
2. [Configuration](#configuration)
3. [API Endpoints](#api-endpoints)
4. [Payment Flow](#payment-flow)
5. [Database Schema](#database-schema)
6. [UI Components](#ui-components)
7. [Error Handling](#error-handling)
8. [Testing](#testing)
9. [Production Deployment](#production-deployment)

---

## Overview

The bKash integration uses the **Tokenized Checkout (URL-based)** method, which:

- Redirects customers to bKash's secure payment page
- Handles wallet verification (number, OTP, PIN)
- Supports partial refunds (up to 10 times per transaction)
- Includes webhook support for real-time notifications

### Supported Features

- ✅ Create Payment
- ✅ Execute Payment
- ✅ Query Payment Status
- ✅ Full/Partial Refunds
- ✅ Webhook Notifications (IPN)
- ✅ Token Management with Auto-Refresh

---

## Configuration

### Environment Variables

Add the following to your `.env.local` file:

```bash
# bKash Payment Gateway Configuration
BKASH_APP_KEY="your_bkash_app_key"
BKASH_APP_SECRET="your_bkash_app_secret"
BKASH_USERNAME="your_bkash_username"
BKASH_PASSWORD="your_bkash_password"
BKASH_BASE_URL="https://tokenized.sandbox.bka.sh/v1.2.0-beta"
BKASH_CALLBACK_URL="https://yourdomain.com/api/bkash/callback"
```

### Environment URLs

| Environment | Base URL |
|-------------|----------|
| Sandbox | `https://tokenized.sandbox.bka.sh/v1.2.0-beta` |
| Production | `https://tokenized.pay.bka.sh/v1.2.0-beta` (provided during onboarding) |

### Getting Credentials

1. Register at [bKash Merchant Portal](https://merchant.bka.sh)
2. Apply for API access
3. Receive credentials during onboarding:
   - `app_key`
   - `app_secret`
   - `username`
   - `password`

---

## API Endpoints

### 1. Create Payment

Initiates a bKash payment and returns the redirect URL.

**Endpoint:** `POST /api/bkash/create`

**Request:**
```json
{
  "storeId": "cuid_store_id",
  "orderId": "cuid_order_id",
  "amount": 500.00,
  "payerReference": "01712345678"  // Optional: customer phone
}
```

**Response:**
```json
{
  "success": true,
  "paymentID": "TR0011dQPHnuY1720518383420",
  "bkashURL": "https://sandbox.payment.bkash.com/?paymentId=...",
  "amount": "500.00",
  "currency": "BDT",
  "merchantInvoiceNumber": "ORD-12345"
}
```

### 2. Execute Payment

Finalizes payment after customer completes verification.

**Endpoint:** `POST /api/bkash/execute`

**Request:**
```json
{
  "paymentID": "TR0011dQPHnuY1720518383420"
}
```

**Response:**
```json
{
  "success": true,
  "paymentID": "TR0011dQPHnuY1720518383420",
  "trxID": "6H7801QFYM",
  "amount": "500.00",
  "customerMsisdn": "01712345678",
  "transactionStatus": "Completed"
}
```

### 3. Callback Handler

Receives redirect from bKash after payment.

**Endpoint:** `GET /api/bkash/callback`

**Query Parameters:**
- `paymentID` - bKash payment ID
- `status` - `success`, `failure`, or `cancel`
- `signature` - Optional verification signature

### 4. Query Payment

Check current status of a payment.

**Endpoint:** `POST /api/bkash/query`

**Request:**
```json
{
  "paymentID": "TR0011dQPHnuY1720518383420"
}
```

### 5. Refund Payment

Process full or partial refund.

**Endpoint:** `POST /api/bkash/refund`

**Request:**
```json
{
  "storeId": "cuid_store_id",
  "orderId": "cuid_order_id",
  "paymentID": "TR0011dQPHnuY1720518383420",
  "trxID": "6H7801QFYM",
  "refundAmount": 100.00,
  "reason": "Customer requested refund"
}
```

---

## Payment Flow

```mermaid
sequenceDiagram
    participant Customer
    participant Store
    participant StormCom
    participant bKash

    Customer->>Store: Click "Pay with bKash"
    Store->>StormCom: POST /api/bkash/create
    StormCom->>bKash: Create Payment API
    bKash-->>StormCom: paymentID + bkashURL
    StormCom-->>Store: Return bkashURL
    Store->>Customer: Redirect to bkashURL
    
    Customer->>bKash: Enter wallet number
    Customer->>bKash: Enter OTP
    Customer->>bKash: Enter PIN
    
    bKash->>StormCom: Callback (success/failure/cancel)
    StormCom->>bKash: Execute Payment API
    bKash-->>StormCom: trxID + status
    StormCom->>Store: Update order status
    StormCom->>Customer: Redirect to result page
```

### Payment States

| Status | Description |
|--------|-------------|
| `Initiated` | Payment created, awaiting customer verification |
| `Completed` | Payment successful |
| `Failed` | Payment failed (insufficient balance, timeout, etc.) |
| `Cancelled` | Customer cancelled payment |

---

## Database Schema

The integration uses the existing `PaymentAttempt` model:

```prisma
model PaymentAttempt {
  id        String   @id @default(cuid())
  orderId   String
  order     Order    @relation(...)
  
  provider  PaymentGateway  // BKASH
  status    PaymentAttemptStatus
  
  amount    Float
  currency  String @default("BDT")
  
  bkashPaymentId String? @unique  // bKash payment ID
  
  metadata  String?  // JSON with trxID, customerMsisdn, etc.
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

---

## UI Components

### BkashPaymentButton

Main payment button component:

```tsx
import { BkashPaymentButton } from '@/components/bkash-payment-button';

<BkashPaymentButton
  storeId={storeId}
  orderId={orderId}
  amount={totalAmount}
  payerReference={customerPhone}
  onPaymentInitiated={(paymentId, url) => console.log('Redirecting...')}
  onPaymentError={(error) => console.error(error)}
/>
```

### PaymentMethodSelector

Payment method selection with bKash option:

```tsx
import { PaymentMethodSelector } from '@/components/payment-method-selector';

<PaymentMethodSelector
  selectedMethod={paymentMethod}
  onMethodChange={setPaymentMethod}
  availableMethods={['bkash', 'card', 'cod']}
/>
```

### BkashPaymentOption

Radio option for payment method selection:

```tsx
import { BkashPaymentOption } from '@/components/bkash-payment-button';

<BkashPaymentOption
  selected={method === 'bkash'}
  onSelect={() => setMethod('bkash')}
/>
```

---

## Error Handling

### Common Error Codes

| Code | Message | Action |
|------|---------|--------|
| 2001 | Invalid App Key | Check BKASH_APP_KEY |
| 2006 | Invalid Amount | Ensure amount > 0 |
| 2010 | Duplicate Invoice | Use unique merchantInvoiceNumber |
| 2023 | Insufficient Balance | Customer needs more balance |
| 2062 | Invalid Callback URL | Update BKASH_CALLBACK_URL |

### Error Response Format

```json
{
  "success": false,
  "error": "bKash API Error: Create payment failed (Code: 2006)"
}
```

---

## Testing

### Mock Mode (Development)

For development and testing without real bKash sandbox credentials, the integration includes a **Mock Mode** that simulates the complete bKash payment flow.

#### Enabling Mock Mode

Mock mode is automatically enabled when:
- `NODE_ENV === 'development'` (default in dev server)
- OR `BKASH_MOCK_MODE === 'true'` environment variable is set

#### Mock Mode Features

- ✅ **Simulated Payment Creation**: Generates mock payment IDs (`MOCK...`)
- ✅ **Mock bKash Checkout Page**: Custom HTML page at `/api/bkash/mock-payment`
- ✅ **Simulated Execution**: Returns successful payment after form submission
- ✅ **Pre-filled Test Credentials**: Test wallet, OTP, and PIN displayed on page
- ✅ **Realistic Flow**: 2-second processing delay simulation

#### Mock Test Credentials

| Field | Value |
|-------|-------|
| Wallet Number | `01770618575` |
| OTP | `123456` |
| PIN | `12121` |

#### How It Works

1. Customer proceeds to checkout and selects bKash
2. System creates a mock payment with `MOCK` prefix in payment ID
3. Customer is redirected to `/api/bkash/mock-payment?paymentID=...`
4. Mock page displays test credentials (pre-filled)
5. Customer clicks "Confirm Payment"
6. Payment is executed and order is updated
7. Customer is redirected to success page

#### Mock Mode UI

The mock payment page includes:
- bKash-styled pink gradient header
- "MOCK MODE - Development Testing Only" warning badge
- Test credentials panel (pre-filled wallet, OTP, PIN)
- Confirm/Cancel buttons
- Payment ID and amount display

#### Disabling Mock Mode in Production

In production, ensure:
- `NODE_ENV === 'production'`
- `BKASH_MOCK_MODE !== 'true'`
- Valid bKash credentials are configured

### Sandbox Testing

1. Use sandbox credentials from bKash
2. Test wallet number: `01770618575`
3. Test OTP: `123456`
4. Test PIN: `12121`

### Test Scenarios

- ✅ Successful payment
- ✅ Payment cancellation
- ✅ Timeout handling
- ✅ Insufficient balance
- ✅ Partial refund
- ✅ Full refund
- ✅ Webhook notification

---

## Production Deployment

### Checklist

- [ ] Update `BKASH_BASE_URL` to production URL
- [ ] Update `BKASH_CALLBACK_URL` to production domain
- [ ] Use production credentials
- [ ] Enable HTTPS on callback URL
- [ ] Set up webhook listener
- [ ] Test with real bKash wallet

### Security Considerations

1. **Never expose credentials** in client-side code
2. **Validate callbacks** using signature when available
3. **Implement idempotency** to prevent duplicate payments
4. **Log all transactions** for audit trail
5. **Set timeout** to 30 seconds for all API calls

### Webhook Setup

1. Share your webhook URL with bKash support
2. Confirm SNS subscription
3. Process notifications at `POST /api/bkash/callback`

---

## Support

- **bKash Developer Portal:** https://developer.bka.sh
- **Documentation:** https://developer.bka.sh/docs
- **API Reference:** https://developer.bka.sh/reference

---

## File Structure

```
src/
├── lib/
│   └── services/
│       └── bkash.service.ts        # Main bKash service
├── app/
│   ├── api/
│   │   └── bkash/
│   │       ├── create/route.ts     # Create payment
│   │       ├── execute/route.ts    # Execute payment
│   │       ├── callback/route.ts   # Callback handler
│   │       ├── query/route.ts      # Query status
│   │       └── refund/route.ts     # Process refund
│   ├── (storefront)/
│   │   └── checkout/
│   │       └── result/page.tsx     # Payment result page
│   └── (dashboard)/
│       └── admin/
│           └── payments/
│               └── bkash/page.tsx  # Admin dashboard
├── components/
│   ├── bkash-payment-button.tsx    # Payment button
│   └── payment-method-selector.tsx # Method selector
```
