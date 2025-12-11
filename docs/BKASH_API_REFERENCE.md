# bKash Payment API Reference

Quick reference for bKash payment integration in StormCom.

## Table of Contents

1. [Endpoints](#endpoints)
2. [Service Methods](#service-methods)
3. [Data Types](#data-types)
4. [Error Codes](#error-codes)

---

## Endpoints

### Create Payment

**POST** `/api/payments/bkash/create`

Creates a bKash payment for an order.

**Authentication**: Required (NextAuth session)

**Request:**
```json
{
  "orderId": "clxyz123abc"
}
```

**Response (200):**
```json
{
  "success": true,
  "paymentID": "TR0001AbCdEfGh1234567890",
  "bkashURL": "https://tokenized.sandbox.bka.sh/...",
  "amount": "1500.00",
  "currency": "BDT"
}
```

**Errors:**
- `401` - Unauthorized (no session)
- `403` - Access denied (not authorized for store)
- `404` - Order not found
- `400` - Order already processed / Invalid request data
- `503` - bKash not configured
- `500` - Server error

---

### Payment Callback

**GET** `/api/payments/bkash/callback`

Handles bKash payment callback.

**Query Parameters:**
- `paymentID` (required) - bKash payment ID
- `status` (required) - `success` | `failure` | `cancel`

**Behavior:**
- **Success**: Executes payment, updates order, redirects to `/orders/{id}?payment=success&provider=bkash&trxID={trxID}`
- **Failure**: Redirects to `/checkout?error=payment_failed&message={message}`
- **Cancel**: Redirects to `/checkout?error=payment_cancelled`

---

## Service Methods

### getBkashService()

Returns singleton BkashService instance.

```typescript
import { getBkashService } from '@/lib/services/bkash.service';

const bkashService = getBkashService();
```

---

### grantToken()

Obtains OAuth 2.0 access token.

**Returns:** `Promise<string>` - Access token

**Caching:** Token cached for 55 minutes

```typescript
const token = await bkashService.grantToken();
```

---

### createPayment(params)

Creates a payment.

**Parameters:**
```typescript
{
  orderId: string;      // Order ID
  amount: number;       // Amount in BDT
  storeId: string;      // Store ID
  callbackUrl: string;  // Callback URL
}
```

**Returns:** `Promise<CreatePaymentResponse>`

```typescript
const payment = await bkashService.createPayment({
  orderId: 'clxyz123',
  amount: 1500.50,
  storeId: 'store123',
  callbackUrl: 'http://localhost:3000/api/payments/bkash/callback'
});
```

---

### executePayment(paymentID)

Completes payment after customer approval.

**Parameters:**
- `paymentID` (string) - bKash payment ID

**Returns:** `Promise<ExecutePaymentResponse>`

```typescript
const result = await bkashService.executePayment('TR0001AbCd...');

if (result.transactionStatus === 'Completed') {
  console.log('Payment successful:', result.trxID);
}
```

---

### queryPayment(paymentID)

Queries payment status.

**Parameters:**
- `paymentID` (string) - bKash payment ID

**Returns:** `Promise<QueryPaymentResponse>`

```typescript
const status = await bkashService.queryPayment('TR0001AbCd...');
console.log('Status:', status.transactionStatus);
```

---

### refundPayment(params)

Issues a refund.

**Parameters:**
```typescript
{
  trxID: string;    // Transaction ID
  amount: number;   // Refund amount in BDT
  reason: string;   // Refund reason
  sku?: string;     // Optional SKU
}
```

**Returns:** `Promise<RefundPaymentResponse>`

```typescript
// Full refund
const refund = await bkashService.refundPayment({
  trxID: 'TRX12345ABC',
  amount: 1500.00,
  reason: 'Product defect'
});

// Partial refund
const partialRefund = await bkashService.refundPayment({
  trxID: 'TRX12345ABC',
  amount: 500.00,
  reason: 'Partial refund - size issue'
});
```

---

### isConfigured()

Checks if bKash is configured.

**Returns:** `boolean`

```typescript
if (!bkashService.isConfigured()) {
  throw new Error('bKash not configured');
}
```

---

### getMode()

Gets current mode (sandbox/production).

**Returns:** `'sandbox' | 'production'`

```typescript
const mode = bkashService.getMode();
console.log('Running in mode:', mode);
```

---

## Data Types

### CreatePaymentResponse

```typescript
{
  paymentID: string;              // bKash payment ID
  bkashURL: string;               // Customer redirect URL
  callbackURL: string;            // Callback URL
  successCallbackURL: string;     // Success callback
  failureCallbackURL: string;     // Failure callback
  cancelledCallbackURL: string;   // Cancel callback
  amount: string;                 // Amount in BDT
  intent: string;                 // "sale"
  currency: string;               // "BDT"
  merchantInvoiceNumber: string;  // Order ID
  paymentCreateTime: string;      // ISO 8601 timestamp
  transactionStatus: string;      // Initial status
  statusCode: string;             // bKash status code
  statusMessage: string;          // Status message
}
```

---

### ExecutePaymentResponse

```typescript
{
  paymentID: string;              // bKash payment ID
  trxID: string;                  // bKash transaction ID (IMPORTANT)
  transactionStatus: 'Completed' | 'Failed';
  amount: string;                 // Amount in BDT
  currency: string;               // "BDT"
  intent: string;                 // "sale"
  paymentExecuteTime: string;     // ISO 8601 timestamp
  merchantInvoiceNumber: string;  // Order ID
  customerMsisdn: string;         // Customer phone (e.g., "8801700000001")
  statusCode: string;             // bKash status code
  statusMessage: string;          // Status message
}
```

---

### QueryPaymentResponse

```typescript
{
  paymentID: string;              // bKash payment ID
  trxID?: string;                 // Transaction ID (if completed)
  transactionStatus: string;      // Current status
  amount: string;                 // Amount in BDT
  currency: string;               // "BDT"
  intent: string;                 // "sale"
  merchantInvoiceNumber: string;  // Order ID
  customerMsisdn?: string;        // Customer phone
  statusCode: string;             // bKash status code
  statusMessage: string;          // Status message
}
```

---

### RefundPaymentResponse

```typescript
{
  originalTrxID: string;          // Original transaction ID
  refundTrxID: string;            // Refund transaction ID
  transactionStatus: string;      // Refund status
  amount: string;                 // Refund amount
  currency: string;               // "BDT"
  statusCode: string;             // bKash status code
  statusMessage: string;          // Status message
}
```

---

## Error Codes

### Common bKash Error Codes

| Code | Message | Description |
|------|---------|-------------|
| `0000` | Success | Transaction successful |
| `2001` | Insufficient balance | Customer has insufficient balance |
| `2002` | Transaction limit exceeded | Daily/monthly limit reached |
| `2003` | OTP verification failed | Invalid or expired OTP |
| `2004` | Transaction timeout | Payment not completed within 3 minutes |
| `2005` | Invalid merchant | Merchant credentials invalid |
| `2006` | Duplicate transaction | Payment already completed |
| `2007` | Payment cancelled | User cancelled the payment |
| `2008` | Invalid amount | Amount outside allowed range |
| `2009` | Payment declined | Payment declined by bKash |
| `2010` | System error | bKash system error |
| `2011` | Invalid account | Customer account invalid |
| `2012` | Account blocked | Customer account is blocked |
| `2013` | Invalid PIN | Incorrect PIN entered |
| `2014` | Refund failed | Refund processing failed |
| `2015` | Insufficient merchant balance | Not enough balance for refund |

### HTTP Error Codes

| Code | Description |
|------|-------------|
| `200` | Success |
| `400` | Bad request (validation error) |
| `401` | Unauthorized (no session) |
| `403` | Forbidden (no access to resource) |
| `404` | Resource not found |
| `500` | Internal server error |
| `503` | Service unavailable (bKash not configured) |

---

## Environment Variables

```bash
# Required
BKASH_MODE="sandbox"              # "sandbox" or "production"
BKASH_APP_KEY=""                  # From Merchant Portal
BKASH_APP_SECRET=""               # From Merchant Portal
BKASH_USERNAME=""                 # From Merchant Portal
BKASH_PASSWORD=""                 # From Merchant Portal

# Optional (for callbacks)
NEXTAUTH_URL="http://localhost:3000"
```

---

## Quick Start

### 1. Configure Environment

```bash
cp .env.example .env.local
# Edit .env.local and add bKash credentials
```

### 2. Use in API Route

```typescript
import { getBkashService } from '@/lib/services/bkash.service';

export async function POST(req: NextRequest) {
  const bkashService = getBkashService();
  
  const payment = await bkashService.createPayment({
    orderId: 'order123',
    amount: 1500.00,
    storeId: 'store123',
    callbackUrl: `${process.env.NEXTAUTH_URL}/api/payments/bkash/callback`
  });
  
  return NextResponse.json({ bkashURL: payment.bkashURL });
}
```

### 3. Use in Component

```typescript
import { BkashPaymentButton } from '@/components/bkash-payment-button';

export default function CheckoutPage() {
  return (
    <BkashPaymentButton 
      orderId="order123"
      amount={1500.50}
    />
  );
}
```

---

## Support Resources

- **Documentation**: [docs/BKASH_INTEGRATION_GUIDE.md](./BKASH_INTEGRATION_GUIDE.md)
- **bKash API Docs**: https://developer.bka.sh/
- **Merchant Portal**: https://merchant.bka.sh/
- **Support Email**: merchant.support@bka.sh

---

## Version

**Version**: 1.0.0  
**Last Updated**: 2025-12-11  
**API Version**: bKash Tokenized Checkout v1.2.0-beta
