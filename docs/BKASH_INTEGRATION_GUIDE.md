# bKash Payment Gateway Integration Guide

## Overview

This guide documents the bKash payment gateway integration for StormCom, enabling mobile wallet payments for Bangladesh customers. bKash is Bangladesh's largest mobile financial service with 60+ million active users, accounting for 70% of mobile wallet transactions.

## Table of Contents

1. [Architecture](#architecture)
2. [Setup & Configuration](#setup--configuration)
3. [API Endpoints](#api-endpoints)
4. [Service Layer](#service-layer)
5. [UI Components](#ui-components)
6. [Payment Flow](#payment-flow)
7. [Error Handling](#error-handling)
8. [Testing](#testing)
9. [Security](#security)
10. [Merchant Onboarding](#merchant-onboarding)

---

## Architecture

### Technology Stack

- **Framework**: Next.js 16 with App Router
- **Database**: PostgreSQL via Prisma ORM
- **HTTP Client**: Axios
- **Authentication**: NextAuth.js
- **API Version**: bKash Tokenized Checkout v1.2.0-beta

### Key Components

```
src/
├── lib/services/
│   └── bkash.service.ts          # Core bKash service
├── app/api/payments/bkash/
│   ├── create/route.ts            # Create payment endpoint
│   └── callback/route.ts          # Payment callback handler
└── components/
    └── bkash-payment-button.tsx   # UI payment button
```

---

## Setup & Configuration

### 1. Environment Variables

Add the following variables to your `.env.local` file:

```bash
# bKash Configuration
BKASH_MODE="sandbox"                    # or "production"
BKASH_APP_KEY="your_app_key_here"
BKASH_APP_SECRET="your_app_secret_here"
BKASH_USERNAME="your_username_here"
BKASH_PASSWORD="your_password_here"
```

**Obtaining Credentials:**

1. **Sandbox**: Register at https://merchant.bka.sh/
2. Navigate to **Settings** → **API Credentials**
3. Copy App Key, App Secret, Username, and Password
4. **Production**: Request production credentials after sandbox testing

### 2. Database Schema

The integration adds `BKASH` to the `PaymentGateway` enum:

```prisma
enum PaymentGateway {
  STRIPE
  SSLCOMMERZ
  BKASH       // ← New
  MANUAL
}

enum PaymentMethod {
  CREDIT_CARD
  DEBIT_CARD
  MOBILE_BANKING  // Used for bKash
  BANK_TRANSFER
  CASH_ON_DELIVERY
}
```

Run migrations:

```bash
npm run prisma:generate
npm run prisma:migrate:dev
```

### 3. Dependencies

Install required packages (already included):

```bash
npm install axios
```

---

## API Endpoints

### POST `/api/payments/bkash/create`

Creates a bKash payment for an order.

**Request Body:**

```json
{
  "orderId": "clxyz123abc"
}
```

**Response (Success):**

```json
{
  "success": true,
  "paymentID": "TR0001AbCdEfGh1234567890",
  "bkashURL": "https://tokenized.sandbox.bka.sh/v1.2.0-beta/...",
  "amount": "1500.00",
  "currency": "BDT"
}
```

**Response (Error):**

```json
{
  "error": "Order not found"
}
```

**Status Codes:**

- `200`: Payment created successfully
- `401`: Unauthorized (no session)
- `403`: Access denied (not authorized for store)
- `404`: Order not found
- `400`: Order already processed
- `503`: bKash not configured
- `500`: Server error

---

### GET `/api/payments/bkash/callback`

Handles bKash payment callback after customer completes payment.

**Query Parameters:**

- `paymentID` (required): bKash payment ID
- `status` (required): `success` | `failure` | `cancel`

**Behavior:**

1. **Success**: Executes payment, updates order to `PROCESSING`, redirects to success page
2. **Failure**: Updates order to `FAILED`, redirects to checkout with error
3. **Cancel**: Updates order to `FAILED`, redirects to checkout with cancellation message

**Redirect URLs:**

- Success: `/orders/{orderId}?payment=success&provider=bkash&trxID={trxID}`
- Failure: `/checkout?error=payment_failed&message={message}`
- Cancel: `/checkout?error=payment_cancelled`

---

## Service Layer

### BkashService

Located at `src/lib/services/bkash.service.ts`.

#### Key Methods

##### 1. `grantToken(): Promise<string>`

Obtains OAuth 2.0 access token for API authentication.

- **Caching**: Tokens cached for 55 minutes (expires at 60 minutes)
- **Auto-refresh**: Refreshes 5 minutes before expiry
- **Thread-safe**: Uses singleton pattern

**Usage:**

```typescript
const bkashService = getBkashService();
const token = await bkashService.grantToken();
```

---

##### 2. `createPayment(params): Promise<CreatePaymentResponse>`

Initializes a bKash payment.

**Parameters:**

```typescript
{
  orderId: string;      // Order ID (used as merchantInvoiceNumber)
  amount: number;       // Amount in BDT (e.g., 150.50)
  storeId: string;      // Store ID for multi-tenancy
  callbackUrl: string;  // URL for payment status callback
}
```

**Returns:**

```typescript
{
  paymentID: string;            // bKash payment ID
  bkashURL: string;             // Redirect URL for customer
  amount: string;               // Amount in BDT
  currency: string;             // Always "BDT"
  merchantInvoiceNumber: string;// Same as orderId
  transactionStatus: string;    // Initial status
  statusCode: string;           // bKash status code
  statusMessage: string;        // Human-readable message
}
```

---

##### 3. `executePayment(paymentID): Promise<ExecutePaymentResponse>`

Completes payment after customer approval.

**Parameters:**

- `paymentID` (string): bKash payment ID from createPayment

**Returns:**

```typescript
{
  paymentID: string;
  trxID: string;                // bKash transaction ID (for reconciliation)
  transactionStatus: 'Completed' | 'Failed';
  amount: string;
  customerMsisdn: string;       // Customer phone number
  paymentExecuteTime: string;   // ISO 8601 timestamp
  statusCode: string;
  statusMessage: string;
}
```

---

##### 4. `queryPayment(paymentID): Promise<QueryPaymentResponse>`

Polls payment status during customer approval flow.

**Usage (Status Polling):**

```typescript
const checkStatus = async (paymentID: string) => {
  const maxAttempts = 36; // 3 minutes with 5-second intervals
  
  for (let i = 0; i < maxAttempts; i++) {
    const status = await bkashService.queryPayment(paymentID);
    
    if (status.transactionStatus === 'Completed') {
      return status;
    }
    
    await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds
  }
  
  throw new Error('Payment timeout');
};
```

---

##### 5. `refundPayment(params): Promise<RefundPaymentResponse>`

Issues full or partial refund (processes in 3-5 business days).

**Parameters:**

```typescript
{
  trxID: string;       // bKash transaction ID from executePayment
  amount: number;      // Refund amount in BDT
  reason: string;      // Refund reason
  sku?: string;        // Optional product SKU
}
```

**Example:**

```typescript
const bkashService = getBkashService();

// Full refund
await bkashService.refundPayment({
  trxID: 'TRX12345ABC',
  amount: 1500.00,
  reason: 'Product defect',
  sku: 'SKU-001'
});

// Partial refund
await bkashService.refundPayment({
  trxID: 'TRX12345ABC',
  amount: 500.00,  // Partial amount
  reason: 'Size issue - partial refund'
});
```

---

## UI Components

### BkashPaymentButton

Located at `src/components/bkash-payment-button.tsx`.

**Props:**

```typescript
{
  orderId: string;              // Order ID
  amount: number;               // Amount in BDT
  disabled?: boolean;           // Disable button
  className?: string;           // Custom CSS classes
  onError?: (error: string) => void;  // Error callback
}
```

**Usage:**

```tsx
import { BkashPaymentButton } from '@/components/bkash-payment-button';

export function CheckoutPage() {
  return (
    <BkashPaymentButton 
      orderId="clxyz123abc"
      amount={1500.50}
      onError={(error) => console.error('Payment error:', error)}
    />
  );
}
```

**Features:**

- ✅ Branded bKash button with logo
- ✅ Loading states during payment processing
- ✅ Bengali currency symbol (৳)
- ✅ Error handling with callback
- ✅ Automatic redirect to bKash payment page

---

## Payment Flow

### Complete Flow Diagram

```
┌─────────────┐
│   Customer  │
└──────┬──────┘
       │ 1. Click "Pay with bKash"
       ▼
┌─────────────────────────────────┐
│  BkashPaymentButton Component   │
└──────┬──────────────────────────┘
       │ 2. POST /api/payments/bkash/create
       ▼
┌─────────────────────────────────┐
│   Create Payment API Route      │
│ - Validate order                │
│ - Check authorization           │
│ - Call BkashService             │
└──────┬──────────────────────────┘
       │ 3. Grant Token (OAuth)
       ▼
┌─────────────────────────────────┐
│       bKash API Server          │
│ - Authenticate                  │
│ - Create payment                │
└──────┬──────────────────────────┘
       │ 4. Return bkashURL
       ▼
┌─────────────────────────────────┐
│  Redirect to bKash App/Website  │
│ - Customer enters PIN           │
│ - OTP verification              │
│ - Approve payment               │
└──────┬──────────────────────────┘
       │ 5. Callback (success/failure/cancel)
       ▼
┌─────────────────────────────────┐
│   Callback API Route            │
│ - Execute payment (if success)  │
│ - Update order status           │
│ - Store transaction ID          │
└──────┬──────────────────────────┘
       │ 6. Redirect to result page
       ▼
┌─────────────────────────────────┐
│   Order Success/Failure Page    │
└─────────────────────────────────┘
```

### Step-by-Step Details

1. **Customer initiates payment**
   - Clicks bKash payment button
   - Component calls `/api/payments/bkash/create`

2. **Server creates payment**
   - Validates order exists and is `PENDING`
   - Checks user authorization (multi-tenant)
   - Calls `bkashService.createPayment()`

3. **bKash generates payment URL**
   - OAuth token obtained (or retrieved from cache)
   - Payment created with 3-minute expiry
   - Returns `bkashURL` for customer redirect

4. **Customer completes payment**
   - Redirected to bKash app/website
   - Enters bKash PIN
   - Verifies OTP
   - Approves payment

5. **bKash sends callback**
   - `GET /api/payments/bkash/callback?paymentID=xxx&status=success`
   - Server calls `executePayment()` to finalize
   - Order updated to `PROCESSING`
   - Transaction ID stored in `adminNote`

6. **Customer sees result**
   - Success: Redirected to order confirmation
   - Failure: Redirected to checkout with error
   - Cancel: Redirected to checkout with cancellation message

---

## Error Handling

### bKash Error Codes

The service handles 20+ bKash error codes. Common ones:

| Code | Message | Action |
|------|---------|--------|
| `2001` | Insufficient balance | Show user-friendly message |
| `2002` | Transaction limit exceeded | Ask customer to try lower amount |
| `2003` | OTP verification failed | Allow retry |
| `2004` | Transaction timeout | Create new payment |
| `2005` | Invalid merchant | Check credentials |
| `2006` | Payment already completed | Check order status |
| `2007` | Payment cancelled by user | Allow retry |

### Retry Strategy

**Exponential Backoff** (for API errors):

```typescript
const retryWithBackoff = async (fn: () => Promise<any>, maxRetries = 3) => {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      
      const delay = Math.pow(2, i) * 1000; // 1s, 2s, 4s
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
};
```

### User-Friendly Error Messages

```typescript
const getBanglaErrorMessage = (errorCode: string): string => {
  const messages: Record<string, string> = {
    '2001': 'অপর্যাপ্ত ব্যালেন্স। আপনার বিকাশ অ্যাকাউন্টে টাকা যোগ করুন।',
    '2002': 'দৈনিক লেনদেনের সীমা অতিক্রম করেছে। আগামীকাল আবার চেষ্টা করুন।',
    '2003': 'OTP যাচাইকরণ ব্যর্থ হয়েছে। আবার চেষ্টা করুন।',
  };
  
  return messages[errorCode] || 'পেমেন্ট ব্যর্থ হয়েছে। আবার চেষ্টা করুন।';
};
```

---

## Testing

### Sandbox Testing Checklist

- [ ] Obtain sandbox credentials from https://merchant.bka.sh/
- [ ] Set `BKASH_MODE=sandbox` in `.env.local`
- [ ] Test successful payment flow
- [ ] Test payment cancellation by user
- [ ] Test payment timeout (3-minute expiry)
- [ ] Test insufficient balance error
- [ ] Test daily transaction limit error
- [ ] Test OTP verification failure
- [ ] Test network timeout during execute step

### Test Wallets (Sandbox)

bKash provides test wallets with various scenarios:

| Wallet Number | Scenario |
|---------------|----------|
| 01700000001 | Success |
| 01700000002 | Insufficient balance |
| 01700000003 | Transaction limit exceeded |
| 01700000004 | OTP failure |

### Refund Testing

- [ ] Issue full refund for completed payment
- [ ] Issue partial refund (50% of order amount)
- [ ] Test multiple partial refunds (25% + 25%)
- [ ] Verify refund status polling (3-5 business days)
- [ ] Test refund failure (insufficient merchant balance)

### Integration Testing

```typescript
// Example test case
describe('bKash Payment Integration', () => {
  it('should create payment and execute successfully', async () => {
    const bkashService = getBkashService();
    
    // Create payment
    const payment = await bkashService.createPayment({
      orderId: 'test-order-123',
      amount: 100.00,
      storeId: 'test-store',
      callbackUrl: 'http://localhost:3000/api/payments/bkash/callback'
    });
    
    expect(payment.paymentID).toBeDefined();
    expect(payment.bkashURL).toContain('bka.sh');
    
    // Simulate customer approval (in sandbox, auto-approve)
    // Execute payment
    const result = await bkashService.executePayment(payment.paymentID);
    
    expect(result.transactionStatus).toBe('Completed');
    expect(result.trxID).toBeDefined();
  });
});
```

---

## Security

### Best Practices

1. **Never commit credentials**
   - Add `.env.local` to `.gitignore`
   - Use environment variables only
   - Rotate credentials regularly

2. **IP Whitelisting** (Production)
   - Whitelist your server IPs in bKash Merchant Portal
   - Reject requests from unknown IPs

3. **Signature Verification** (if implemented by bKash)
   - Verify webhook signatures
   - Prevent callback spoofing

4. **Rate Limiting**
   - Implement rate limiting (100 requests/minute per merchant)
   - Use middleware to throttle requests

5. **PCI DSS Compliance**
   - Never store customer bKash PIN
   - Never log sensitive payment data
   - Use HTTPS for all requests

### Example Rate Limiting Middleware

```typescript
// src/middleware/rate-limit.ts
import { rateLimit } from 'express-rate-limit';

export const bkashRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100, // 100 requests per minute
  message: 'Too many payment requests. Please try again later.',
});
```

---

## Merchant Onboarding

### Requirements

1. **Business Documentation**
   - Trade license
   - TIN certificate
   - Bank account statement
   - National ID of business owner

2. **Technical Setup**
   - Register at https://merchant.bka.sh/
   - Submit business verification documents
   - Await approval (7-10 business days)
   - Receive sandbox credentials via email
   - Complete sandbox testing (20+ transactions)
   - Request production credentials
   - Production approval (3-5 business days)

### Integration Timeline

| Phase | Duration |
|-------|----------|
| Sandbox setup | 1 day |
| Development | 2 days |
| Testing | 1 day |
| Production onboarding | 10-15 business days |
| **Total** | ~3 weeks |

### Sandbox to Production Migration

1. **Update environment variables:**

```bash
# Production credentials
BKASH_MODE="production"
BKASH_APP_KEY="prod_app_key"
BKASH_APP_SECRET="prod_app_secret"
BKASH_USERNAME="prod_username"
BKASH_PASSWORD="prod_password"
```

2. **Test in production:**
   - Start with small amounts
   - Monitor transaction logs
   - Verify callback handling
   - Test refund flow

3. **Go live:**
   - Announce bKash payment option
   - Monitor error rates
   - Track transaction success rates
   - Collect customer feedback

---

## Troubleshooting

### Common Issues

**1. "bKash credentials not configured"**

- **Cause**: Missing environment variables
- **Fix**: Add all required variables to `.env.local`

**2. "Failed to obtain bKash access token"**

- **Cause**: Invalid credentials or network error
- **Fix**: Verify credentials in Merchant Portal, check network connectivity

**3. "Order already processed"**

- **Cause**: Order status is not `PENDING`
- **Fix**: Check order status in database, ensure order is in correct state

**4. "Access denied"**

- **Cause**: User not authorized for store
- **Fix**: Verify user membership or staff assignment

**5. Payment timeout**

- **Cause**: Customer didn't complete payment within 3 minutes
- **Fix**: Create new payment, increase timeout awareness

---

## Support

- **bKash Merchant Support**: merchant.support@bka.sh
- **Developer Documentation**: https://developer.bka.sh/
- **API Reference**: https://developer.bka.sh/reference/grant-token-1
- **Merchant Portal**: https://merchant.bka.sh/

---

## Changelog

### v1.0.0 (2025-12-11)

- ✅ Initial implementation
- ✅ OAuth 2.0 authentication with token caching
- ✅ Payment creation, execution, and query
- ✅ Refund processing
- ✅ Multi-tenant support
- ✅ Error handling for 20+ error codes
- ✅ UI component with loading states
- ✅ API endpoints with authentication
- ✅ Comprehensive documentation

---

## License

This integration is part of StormCom and follows the same license as the main project.
