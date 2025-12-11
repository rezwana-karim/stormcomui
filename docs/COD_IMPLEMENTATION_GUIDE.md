# Cash on Delivery (COD) Implementation Guide

## Overview

This document provides comprehensive documentation for the Cash on Delivery (COD) payment feature implemented for the Bangladesh market.

## Features

### Customer-Facing Features
- **COD Payment Option**: Radio button selection in checkout with Bengali label "ক্যাশ অন ডেলিভারি"
- **Phone Validation**: Bangladesh phone number format validation (+880 or 01XXXXXXXXX)
- **COD Fee Calculation**: 
  - BDT 50 for orders < 500
  - Free for orders >= 500
- **Terms & Conditions**: Bengali/English checkbox acceptance
- **Order Confirmation Email**: Bilingual (Bengali + English) with delivery instructions

### Vendor-Facing Features
- **COD Order Badge**: Visual indicator for COD orders in dashboard
- **Collection Status Tracking**: PENDING → COLLECTED/FAILED
- **Mark as Collected**: Button to confirm cash collection
- **Delivery Failed**: Button to mark failed delivery with inventory restoration
- **Delivery Attempts Counter**: Shows attempts/3 with warnings

### Fraud Prevention
- **Phone Verification**: Valid Bangladesh number required
- **First-Time Customer Limit**: Max BDT 10,000 for first order
- **Repeat Offender Blocking**: Block after 2+ failed deliveries in 30 days
- **Order Eligibility Check**: Automatic validation before order creation

## Database Schema

### Order Model Extensions

```prisma
model Order {
  // ... existing fields ...
  
  // COD-specific fields
  codFee              Float?     // Cash on Delivery fee
  phoneVerified       Boolean @default(false)  // Phone verification status
  deliveryAttempts    Int @default(0)  // Number of delivery attempts
  codCollectionStatus String?    // PENDING, COLLECTED, FAILED, PARTIAL
  codCollectedAt      DateTime?  // When cash was collected
}
```

### Migration

Location: `prisma/migrations/20251211120000_add_cod_fields/migration.sql`

```sql
ALTER TABLE "Order" ADD COLUMN "codFee" DOUBLE PRECISION,
ADD COLUMN "phoneVerified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "deliveryAttempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "codCollectionStatus" TEXT,
ADD COLUMN "codCollectedAt" TIMESTAMP(3);
```

## API Endpoints

### Create COD Order

**POST** `/api/orders/cod`

Creates a new COD order with phone verification and fraud checks.

**Request Body:**
```json
{
  "storeId": "string",
  "customerEmail": "string",
  "customerName": "string",
  "customerPhone": "string",  // +880 or 01XXXXXXXXX format
  "shippingAddress": {
    "address": "string",
    "city": "string",
    "state": "string (optional)",
    "postalCode": "string",
    "country": "string"
  },
  "billingAddress": "string (optional)",
  "items": [
    {
      "productId": "string",
      "variantId": "string (optional)",
      "quantity": number
    }
  ],
  "subtotal": number,
  "taxAmount": number,
  "shippingAmount": number,
  "discountAmount": number,
  "codFee": number,
  "notes": "string (optional)",
  "locale": "en | bn (optional)",
  "idempotencyKey": "string (optional)"
}
```

**Response (Success):**
```json
{
  "success": true,
  "order": {
    "id": "string",
    "orderNumber": "string",
    "status": "PENDING",
    "totalAmount": number,
    "codFee": number,
    "estimatedDelivery": "ISO 8601 date"
  }
}
```

**Response (Error):**
```json
{
  "success": false,
  "error": "Error message",
  "details": [] // Validation errors if applicable
}
```

**Possible Errors:**
- "Invalid Bangladesh phone number format"
- "COD not available due to previous failed deliveries"
- "COD limit exceeded for first-time customers (max BDT 10,000)"
- "Insufficient stock for {product name}"

### Update COD Collection Status

**PUT** `/api/orders/[id]/cod-status`

Updates the collection status of a COD order (vendor only).

**Request Body:**
```json
{
  "status": "COLLECTED | FAILED",
  "collectedAmount": number (optional),
  "failureReason": "string (optional)",
  "notes": "string (optional)"
}
```

**Response (Success):**
```json
{
  "success": true,
  "order": {
    "id": "string",
    "orderNumber": "string",
    "status": "DELIVERED | CANCELED",
    "paymentStatus": "PAID | FAILED",
    "codCollectionStatus": "COLLECTED | FAILED",
    "codCollectedAt": "ISO 8601 date | null"
  }
}
```

**Authorization:** Requires vendor access (organization membership or staff assignment).

## Frontend Components

### COD Payment Component

**Location:** `src/components/checkout/cod-payment.tsx`

**Props:**
```typescript
interface CODPaymentProps {
  subtotal: number;
  shipping: number;
  tax: number;
  onOrderPlaced?: (orderId: string) => void;
}
```

**Features:**
- Phone number input with Bangladesh validation
- Real-time phone validation feedback
- COD fee calculation display
- Terms & conditions checkbox (Bengali/English)
- Order breakdown (subtotal + shipping + tax + COD fee)
- "Place Order" button (disabled until valid)

### COD Collection Actions Component

**Location:** `src/components/orders/cod-collection-actions.tsx`

**Props:**
```typescript
interface CODCollectionActionsProps {
  orderId: string;
  orderNumber: string;
  amount: number;
  codFee: number;
  currentStatus: 'PENDING' | 'COLLECTED' | 'FAILED';
  deliveryAttempts?: number;
  onStatusUpdate?: () => void;
}
```

**Features:**
- Visual status badges (green for collected, red for failed)
- COD amount display with fee breakdown
- Delivery attempts warning (shows X/3)
- Mark as Collected button with confirmation dialog
- Delivery Failed button with notes input
- Automatic inventory restoration on failure

### Payment Method Step Update

**Location:** `src/components/checkout/payment-method-step.tsx`

**Changes:**
- Added COD radio option with Banknote icon
- Conditional rendering of COD payment component
- Integrated with existing checkout flow

## Backend Services

### COD Service

**Location:** `src/lib/services/cod.service.ts`

**Main Methods:**

#### `validateBangladeshPhone(phone: string): boolean`
Validates phone number against Bangladesh format.
- Format: `+880` or `880` or `0` + `1` + `[3-9]` + 8 digits
- Example valid: +8801712345678, 01712345678

#### `calculateCODFee(subtotal: number): number`
Calculates COD fee based on order subtotal.
- Returns 50 if subtotal < 500
- Returns 0 if subtotal >= 500

#### `checkCODEligibility(customerEmail: string, totalAmount: number)`
Checks if customer is eligible for COD.
- Blocks customers with 2+ failed deliveries in last 30 days
- Limits first-time customers to BDT 10,000
- Returns `{ eligible: boolean, reason?: string }`

#### `createCODOrder(input: CreateCODOrderInput)`
Creates COD order with full transaction safety.
- Validates phone number
- Checks COD eligibility
- Validates stock availability
- Reserves inventory immediately
- Generates order number (ORD-YYYYMMDD-XXXX)
- Sends confirmation email
- Returns created order

#### `updateCollectionStatus(update: CODCollectionUpdate)`
Updates COD collection status.
- On COLLECTED: Marks order as DELIVERED, payment as PAID
- On FAILED: Cancels order, restores inventory, logs restoration
- Requires vendor authorization

#### `getPendingCollections(storeId: string)`
Gets all pending COD orders for a store.

## Email Templates

### COD Confirmation Email

**Location:** `src/lib/email-templates.ts` (function `codConfirmationEmail`)

**Template Function:**
```typescript
codConfirmationEmail({
  customerName: string,
  orderNumber: string,
  orderTotal: string,
  codFee: string,
  orderItems: Array<{ name: string; quantity: number; price: string }>,
  shippingAddress: { address, city, state?, postalCode, country },
  estimatedDelivery: string,
  storeName: string,
  locale?: 'en' | 'bn',
  appUrl?: string,
}): string
```

**Features:**
- Bilingual support (Bengali and English)
- Order details with line items
- Payment instructions
- COD fee breakdown
- Estimated delivery date
- Support contact information
- Responsive HTML design

**Send Function:**
```typescript
// src/lib/email-service.ts
sendCODConfirmationEmail(
  to: string,
  orderData: { /* same as template props */ }
): Promise<SendEmailResult>
```

## Usage Examples

### Customer Placing COD Order

```typescript
// In checkout page
import { CODPayment } from '@/components/checkout/cod-payment';

<CODPayment
  subtotal={99.98}
  shipping={10.00}
  tax={8.80}
  onOrderPlaced={(orderId) => {
    router.push(`/order/${orderId}/success`);
  }}
/>
```

### Vendor Managing COD Orders

```typescript
// In order detail page
import { CODCollectionActions } from '@/components/orders/cod-collection-actions';

{order.paymentMethod === 'CASH_ON_DELIVERY' && (
  <CODCollectionActions
    orderId={order.id}
    orderNumber={order.orderNumber}
    amount={order.totalAmount - order.codFee}
    codFee={order.codFee}
    currentStatus={order.codCollectionStatus}
    deliveryAttempts={order.deliveryAttempts}
    onStatusUpdate={() => {
      // Refresh order data
      refetch();
    }}
  />
)}
```

### Creating COD Order Programmatically

```typescript
import { CODService } from '@/lib/services/cod.service';

// Check eligibility first
const eligibility = await CODService.checkCODEligibility(
  customerEmail,
  totalAmount
);

if (!eligibility.eligible) {
  throw new Error(eligibility.reason);
}

// Calculate COD fee
const codFee = CODService.calculateCODFee(subtotal);

// Create order
const order = await CODService.createCODOrder({
  storeId,
  userId,
  customerEmail,
  customerName,
  customerPhone: '+8801712345678',
  shippingAddress: {
    address: '123 Main St',
    city: 'Dhaka',
    postalCode: '1000',
    country: 'Bangladesh',
  },
  items: [
    { productId: 'prod_123', quantity: 2 },
  ],
  subtotal: 450,
  taxAmount: 0,
  shippingAmount: 60,
  discountAmount: 0,
  codFee: 50,
  locale: 'bn',
});
```

## Configuration

### COD Fee Rules

Current implementation:
- Orders < BDT 500: BDT 50 fee
- Orders >= BDT 500: Free

To change, update `CODService.calculateCODFee()` in `src/lib/services/cod.service.ts`:

```typescript
static calculateCODFee(subtotal: number): number {
  // Customize fee structure here
  if (subtotal < 500) return 50;
  if (subtotal < 1000) return 30;
  return 0; // Free for orders >= 1000
}
```

### Fraud Prevention Limits

Current limits (in `CODService.checkCODEligibility()`):
- Failed delivery threshold: 2 orders in 30 days
- First-time customer limit: BDT 10,000

To change:
```typescript
// Update these lines in checkCODEligibility()
if (failedCODOrders >= 2) { // Change threshold here
  return { eligible: false, reason: '...' };
}

if (isFirstTime && totalAmount > 10000) { // Change limit here (in BDT)
  return { eligible: false, reason: '...' };
}
```

### Phone Validation Regex

Current regex: `/^(\+880|880|0)?1[3-9]\d{8}$/`

Matches:
- +8801712345678
- 8801712345678
- 01712345678

To change, update in `CODService.validateBangladeshPhone()`.

## Testing

### Manual Testing Checklist

1. **Order Creation**
   - [ ] Create COD order with valid phone
   - [ ] Verify COD fee calculated correctly
   - [ ] Confirm email sent (check console logs)
   - [ ] Verify inventory reserved

2. **Phone Validation**
   - [ ] Test valid formats: +8801X, 01X, 8801X
   - [ ] Test invalid formats: 02X, 8901X, +1234
   - [ ] Verify error messages display

3. **Fraud Prevention**
   - [ ] Test first-time customer limit (try > BDT 10,000)
   - [ ] Create 2 failed deliveries, try 3rd order
   - [ ] Verify blocked message

4. **Collection Tracking**
   - [ ] Mark order as collected
   - [ ] Verify status updates to DELIVERED
   - [ ] Mark order as failed
   - [ ] Verify inventory restored

5. **Email Testing**
   - [ ] Check Bengali email rendering
   - [ ] Check English email rendering
   - [ ] Verify all order details present
   - [ ] Test estimated delivery date format

### Database Testing

```sql
-- Check COD orders
SELECT id, orderNumber, paymentMethod, codFee, phoneVerified, 
       codCollectionStatus, deliveryAttempts
FROM "Order"
WHERE paymentMethod = 'CASH_ON_DELIVERY'
ORDER BY createdAt DESC;

-- Check failed COD orders for a customer
SELECT COUNT(*) as failed_count
FROM "Order"
WHERE customerEmail = 'test@example.com'
  AND paymentMethod = 'CASH_ON_DELIVERY'
  AND status = 'CANCELED'
  AND codCollectionStatus = 'FAILED'
  AND createdAt >= NOW() - INTERVAL '30 days';

-- Check inventory logs for COD orders
SELECT il.*, o.orderNumber, o.status
FROM "InventoryLog" il
JOIN "Order" o ON il.orderId = o.id
WHERE o.paymentMethod = 'CASH_ON_DELIVERY'
ORDER BY il.createdAt DESC;
```

## Troubleshooting

### Common Issues

#### 1. "Phone verification required for COD orders"
**Cause:** Invalid phone number format  
**Solution:** Ensure phone matches Bangladesh format (+8801XXXXXXXXX or 01XXXXXXXXX)

#### 2. "COD not available due to previous failed deliveries"
**Cause:** Customer has 2+ failed deliveries in last 30 days  
**Solution:** Customer must wait or contact support

#### 3. "COD limit exceeded for first-time customers"
**Cause:** First order exceeds BDT 10,000  
**Solution:** Reduce order amount or use prepaid payment

#### 4. Email not sending
**Cause:** RESEND_API_KEY not set or invalid  
**Solution:** Set valid Resend API key in .env.local

#### 5. Inventory not restored on failed delivery
**Cause:** Transaction failed or error in update  
**Solution:** Check server logs, manually restore if needed

### Debug Logging

Enable debug logging:
```typescript
// In CODService methods
console.log('COD Order Creation:', {
  customerEmail,
  phone: validatedPhone,
  eligibility,
  codFee,
  totalAmount,
});
```

## Performance Considerations

- **Transaction Safety**: All order operations use Prisma transactions
- **Idempotency**: Duplicate orders prevented via idempotencyKey
- **Inventory Locking**: Inventory decremented in same transaction as order creation
- **Email Async**: Email sending doesn't block order creation (errors logged but not thrown)

## Security

- **SQL Injection**: Protected via Prisma parameterized queries
- **XSS**: Email templates use `escapeHtml()` for all user inputs
- **Authorization**: COD status updates require vendor access
- **Phone Validation**: Regex validation prevents invalid data
- **Fraud Prevention**: Multi-layer checks (phone, history, limits)

## Future Enhancements

Potential improvements:
1. SMS OTP verification for phone numbers
2. Courier integration (Pathao, Steadfast, RedX)
3. Partial payment support
4. COD analytics dashboard
5. Automated delivery reminders
6. Customer COD history page
7. Dynamic COD fee based on location
8. COD-specific discount restrictions
9. Real-time delivery tracking
10. COD commission tracking for vendors

## Support

For issues or questions:
- Check this documentation
- Review code comments in source files
- Check Prisma schema for data structure
- Test with example data before production use
