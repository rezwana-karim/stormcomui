# Payment Gateway Integration Plan
## Multi-Vendor SaaS E-commerce Platform (StormComUI)

**Generated**: December 20, 2025  
**Project**: StormCom - Multi-Tenant E-commerce Platform  
**Status**: Planning Phase  
**Timeline**: 8-12 weeks for complete implementation

---

## 📋 Executive Summary

This document outlines a comprehensive plan to integrate payment gateways into StormComUI, a multi-vendor SaaS e-commerce platform targeting the Bangladesh market. The system will support both international (Stripe) and local Bangladesh payment methods (bKash, Nagad, SSLCommerz) along with Cash on Delivery.

### Key Requirements
- **Multi-tenant**: Each vendor (store) can accept payments independently
- **Multi-gateway**: Support multiple payment providers simultaneously
- **Bangladesh-focused**: Priority on local payment methods (bKash, Nagad)
- **Global fallback**: Stripe for international transactions
- **Revenue splitting**: Platform commission on each transaction
- **Vendor payouts**: Automated settlement to vendor accounts
- **Security**: PCI compliance, encryption, audit trails
- **Idempotency**: Prevent duplicate charges

---

## 🎯 Supported Payment Methods

### Phase 1: Core Payments (Weeks 1-4)
1. **Stripe** - International credit/debit cards
2. **Cash on Delivery (COD)** - Bangladesh market essential
3. **Manual Bank Transfer** - Fallback option

### Phase 2: Bangladesh Gateways (Weeks 5-8)
4. **bKash** - Primary mobile banking (dominant in BD)
5. **Nagad** - Secondary mobile banking
6. **SSLCommerz** - Card payments + mobile banking aggregator

### Phase 3: Advanced (Weeks 9-12)
7. **Rocket** - Mobile banking
8. **Vendor-specific gateways** - Allow vendors to use their own merchant accounts
9. **International expansion** - PayPal, Razorpay (India)

---

## 🏗️ Architecture Overview

### System Components

```
┌─────────────────────────────────────────────────────────────────┐
│                     StormComUI Platform                          │
│                                                                   │
│  ┌──────────────┐      ┌──────────────┐      ┌──────────────┐  │
│  │   Storefront │      │   Dashboard  │      │  Admin Panel │  │
│  │  (Customer)  │      │   (Vendor)   │      │ (Super Admin)│  │
│  └──────┬───────┘      └──────┬───────┘      └──────┬───────┘  │
│         │                     │                      │           │
│         └─────────────────────┴──────────────────────┘           │
│                               │                                   │
│                    ┌──────────▼──────────┐                       │
│                    │  Payment Orchestrator│                       │
│                    │  (src/lib/payments/) │                       │
│                    └──────────┬──────────┘                       │
│                               │                                   │
│         ┌─────────────────────┼─────────────────────┐            │
│         │                     │                     │            │
│    ┌────▼────┐          ┌────▼────┐          ┌────▼────┐       │
│    │ Stripe  │          │ bKash   │          │ Nagad   │       │
│    │ Service │          │ Service │          │ Service │       │
│    └────┬────┘          └────┬────┘          └────┬────┘       │
│         │                     │                     │            │
└─────────┼─────────────────────┼─────────────────────┼───────────┘
          │                     │                     │
          │                     │                     │
     ┌────▼────┐           ┌────▼────┐          ┌────▼────┐
     │ Stripe  │           │  bKash  │          │  Nagad  │
     │   API   │           │   API   │          │   API   │
     └─────────┘           └─────────┘          └─────────┘
```

### Database Schema Enhancements

```prisma
// Already exists in schema.prisma - enhanced version

enum PaymentGateway {
  STRIPE
  SSLCOMMERZ
  BKASH
  NAGAD
  ROCKET
  MANUAL
}

enum PaymentMethod {
  CREDIT_CARD
  DEBIT_CARD
  MOBILE_BANKING
  BANK_TRANSFER
  CASH_ON_DELIVERY
}

enum PaymentStatus {
  PENDING
  AUTHORIZED
  PAID
  FAILED
  REFUNDED
  DISPUTED
}

// NEW: Payment Configuration (per store)
model PaymentConfiguration {
  id        String   @id @default(cuid())
  storeId   String
  store     Store    @relation(fields: [storeId], references: [id], onDelete: Cascade)
  
  // Gateway settings
  gateway   PaymentGateway
  isActive  Boolean  @default(false)
  isDefault Boolean  @default(false) // Default gateway for this store
  
  // API credentials (encrypted)
  apiKey         String?  // Encrypted
  apiSecret      String?  // Encrypted
  merchantId     String?
  webhookSecret  String?  // Encrypted
  
  // Configuration (JSON)
  config         String?  // JSON: {mode: "sandbox|live", currency: "BDT", etc.}
  
  // Platform commission
  platformFeePercent Float   @default(3.0) // 3% platform fee
  platformFeeFixed   Float   @default(0)   // Fixed fee per transaction
  
  // Limits
  minAmount      Float?
  maxAmount      Float?
  
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt
  
  @@unique([storeId, gateway])
  @@index([storeId, isActive])
  @@map("payment_configurations")
}

// Enhanced Order model with payment tracking
model Order {
  // ... existing fields ...
  
  paymentMethod  PaymentMethod?
  paymentGateway PaymentGateway?
  paymentStatus  PaymentStatus @default(PENDING)
  
  // Stripe specific
  stripePaymentIntentId String? @unique
  stripeCustomerId      String?
  
  // bKash/Nagad specific
  bkashPaymentId        String? @unique
  nagadPaymentId        String? @unique
  
  // Financial tracking
  platformFee           Float?  // Platform commission
  vendorPayout          Float?  // Amount to be paid to vendor
  
  // Payment attempts (relation)
  paymentAttempts       PaymentAttempt[]
  
  // ... rest of existing fields ...
}

// Enhanced: Track all payment attempts for audit
model PaymentAttempt {
  id        String   @id @default(cuid())
  orderId   String
  order     Order    @relation(fields: [orderId], references: [id], onDelete: Cascade)
  
  provider  PaymentGateway
  status    PaymentAttemptStatus @default(PENDING)
  
  amount    Float // Amount in smallest currency unit (paisa for BDT)
  currency  String @default("BDT")
  
  // External payment gateway IDs
  stripePaymentIntentId String? @unique
  bkashPaymentId        String? @unique
  nagadPaymentId        String? @unique
  sslcommerzTransactionId String? @unique
  
  // Response data
  gatewayResponse String? // JSON response from gateway
  errorCode       String?
  errorMessage    String?
  
  // Metadata
  metadata  String? // JSON for additional info
  ipAddress String?
  userAgent String?
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  @@index([orderId, status])
  @@index([stripePaymentIntentId])
  @@index([bkashPaymentId])
  @@index([nagadPaymentId])
  @@map("payment_attempts")
}

enum PaymentAttemptStatus {
  PENDING
  SUCCEEDED
  FAILED
  REFUNDED
  PARTIALLY_REFUNDED
}

// NEW: Vendor Payout tracking
model VendorPayout {
  id        String   @id @default(cuid())
  storeId   String
  store     Store    @relation(fields: [storeId], references: [id], onDelete: Cascade)
  
  // Payout details
  amount            Float
  currency          String @default("BDT")
  platformFee       Float
  netAmount         Float  // Amount after platform fee
  
  // Period covered
  startDate         DateTime
  endDate           DateTime
  
  // Orders included
  orderIds          String  // JSON array of order IDs
  orderCount        Int
  
  // Payout method
  payoutMethod      String  // "bank_transfer", "bkash", "mobile_banking"
  bankAccount       String? // Encrypted bank details
  mobileNumber      String?
  
  // Status tracking
  status            PayoutStatus @default(PENDING)
  processedAt       DateTime?
  failureReason     String?
  
  // External reference
  transactionId     String?  // Bank transaction ID
  receiptUrl        String?
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  @@index([storeId, status, createdAt])
  @@index([status, processedAt])
  @@map("vendor_payouts")
}

enum PayoutStatus {
  PENDING
  PROCESSING
  COMPLETED
  FAILED
  CANCELLED
}

// NEW: Platform Revenue tracking
model PlatformRevenue {
  id        String   @id @default(cuid())
  
  // Source
  orderId   String   @unique
  order     Order    @relation(fields: [orderId], references: [id], onDelete: Cascade)
  storeId   String
  
  // Revenue breakdown
  orderTotal        Float
  platformFeePercent Float
  platformFeeFixed   Float
  platformFeeTotal   Float
  vendorPayout       Float
  
  // Payment gateway fees
  gatewayFee        Float?
  gatewayFeePercent Float?
  
  // Net platform revenue
  netRevenue        Float
  
  // Reconciliation
  isReconciled      Boolean @default(false)
  reconciledAt      DateTime?
  
  createdAt DateTime @default(now())
  
  @@index([storeId, createdAt])
  @@index([createdAt])
  @@index([isReconciled, createdAt])
  @@map("platform_revenue")
}
```

---

## 💻 Implementation Plan

### Week 1-2: Foundation & Database

#### Task 1.1: Update Database Schema
**File**: `prisma/schema.prisma`

Add new models:
- `PaymentConfiguration`
- Enhanced `PaymentAttempt`
- `VendorPayout`
- `PlatformRevenue`

**Commands**:
```bash
# Update schema.prisma with new models
export $(cat .env.local | xargs) && npm run prisma:migrate:dev --name add_payment_models

# Generate Prisma Client
npm run prisma:generate
```

#### Task 1.2: Create Payment Service Layer
**Files to create**:

1. **`src/lib/payments/payment-orchestrator.ts`** - Main payment router
2. **`src/lib/payments/payment-config.service.ts`** - Manage gateway configs
3. **`src/lib/payments/encryption.service.ts`** - Encrypt API keys
4. **`src/lib/payments/types.ts`** - Shared TypeScript types

#### Task 1.3: Environment Variables
**File**: `.env.local` (add new variables)

```bash
# Stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# bKash (Sandbox)
BKASH_BASE_URL=https://checkout.sandbox.bka.sh/v1.2.0-beta
BKASH_APP_KEY=your_app_key
BKASH_APP_SECRET=your_app_secret
BKASH_USERNAME=your_username
BKASH_PASSWORD=your_password

# Nagad (Sandbox)
NAGAD_BASE_URL=https://sandbox.mynagad.com/remote-payment-gateway-1.0/api/dfs
NAGAD_MERCHANT_ID=your_merchant_id
NAGAD_MERCHANT_PRIVATE_KEY=your_private_key
NAGAD_PGW_PUBLIC_KEY=nagad_public_key

# SSLCommerz
SSLCOMMERZ_STORE_ID=your_store_id
SSLCOMMERZ_STORE_PASSWORD=your_password
SSLCOMMERZ_IS_SANDBOX=true

# Encryption (for storing vendor API keys)
ENCRYPTION_KEY=generate_32_byte_random_string
```

---

### Week 3-4: Stripe Integration (International Payments)

#### Task 2.1: Stripe Service
**File**: `src/lib/payments/providers/stripe.service.ts`

```typescript
import Stripe from 'stripe';
import { prisma } from '@/lib/prisma';

export class StripeService {
  private stripe: Stripe;

  constructor(apiKey?: string) {
    this.stripe = new Stripe(apiKey || process.env.STRIPE_SECRET_KEY!, {
      apiVersion: '2024-11-20.acacia',
      typescript: true,
    });
  }

  /**
   * Create a payment intent for an order
   */
  async createPaymentIntent(params: {
    orderId: string;
    amount: number;
    currency: string;
    customerId?: string;
    metadata?: Record<string, string>;
  }) {
    const { orderId, amount, currency, customerId, metadata } = params;

    try {
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency: currency.toLowerCase(),
        customer: customerId,
        metadata: {
          orderId,
          platform: 'stormcom',
          ...metadata,
        },
        automatic_payment_methods: { enabled: true },
      });

      // Log payment attempt
      await prisma.paymentAttempt.create({
        data: {
          orderId,
          provider: 'STRIPE',
          status: 'PENDING',
          amount: amount * 100,
          currency,
          stripePaymentIntentId: paymentIntent.id,
          metadata: JSON.stringify({ clientSecret: paymentIntent.client_secret }),
        },
      });

      return paymentIntent;
    } catch (error) {
      // Log failed attempt
      await this.logFailedAttempt(orderId, error);
      throw error;
    }
  }

  /**
   * Confirm a payment intent
   */
  async confirmPayment(paymentIntentId: string) {
    return await this.stripe.paymentIntents.confirm(paymentIntentId);
  }

  /**
   * Refund a payment
   */
  async refundPayment(params: {
    paymentIntentId: string;
    amount?: number;
    reason?: string;
  }) {
    const { paymentIntentId, amount, reason } = params;

    const refund = await this.stripe.refunds.create({
      payment_intent: paymentIntentId,
      amount: amount ? Math.round(amount * 100) : undefined,
      reason: reason as Stripe.RefundCreateParams.Reason,
    });

    return refund;
  }

  /**
   * Create a customer
   */
  async createCustomer(params: {
    email: string;
    name?: string;
    metadata?: Record<string, string>;
  }) {
    return await this.stripe.customers.create({
      email: params.email,
      name: params.name,
      metadata: params.metadata,
    });
  }

  /**
   * Create checkout session (alternative flow)
   */
  async createCheckoutSession(params: {
    orderId: string;
    lineItems: Array<{ name: string; amount: number; quantity: number }>;
    successUrl: string;
    cancelUrl: string;
  }) {
    const { orderId, lineItems, successUrl, cancelUrl } = params;

    const session = await this.stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: lineItems.map(item => ({
        price_data: {
          currency: 'usd',
          product_data: { name: item.name },
          unit_amount: Math.round(item.amount * 100),
        },
        quantity: item.quantity,
      })),
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: { orderId },
    });

    return session;
  }

  /**
   * Log failed payment attempt
   */
  private async logFailedAttempt(orderId: string, error: any) {
    await prisma.paymentAttempt.create({
      data: {
        orderId,
        provider: 'STRIPE',
        status: 'FAILED',
        amount: 0,
        currency: 'USD',
        errorCode: error.code,
        errorMessage: error.message,
        gatewayResponse: JSON.stringify(error),
      },
    });
  }
}
```

#### Task 2.2: Stripe Webhook Handler
**File**: `src/app/api/webhooks/stripe/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { prisma } from '@/lib/prisma';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-11-20.acacia',
});

export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = req.headers.get('stripe-signature')!;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err: any) {
    console.error('Webhook signature verification failed:', err.message);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  // Handle different event types
  switch (event.type) {
    case 'payment_intent.succeeded':
      await handlePaymentSuccess(event.data.object as Stripe.PaymentIntent);
      break;

    case 'payment_intent.payment_failed':
      await handlePaymentFailure(event.data.object as Stripe.PaymentIntent);
      break;

    case 'charge.refunded':
      await handleRefund(event.data.object as Stripe.Charge);
      break;

    case 'charge.dispute.created':
      await handleDispute(event.data.object as Stripe.Dispute);
      break;

    default:
      console.log(`Unhandled event type: ${event.type}`);
  }

  return NextResponse.json({ received: true });
}

async function handlePaymentSuccess(paymentIntent: Stripe.PaymentIntent) {
  const orderId = paymentIntent.metadata.orderId;

  await prisma.$transaction(async (tx) => {
    // Update order status
    const order = await tx.order.update({
      where: { id: orderId },
      data: {
        paymentStatus: 'PAID',
        status: 'PROCESSING',
        stripePaymentIntentId: paymentIntent.id,
      },
      include: { store: true },
    });

    // Update payment attempt
    await tx.paymentAttempt.updateMany({
      where: { stripePaymentIntentId: paymentIntent.id },
      data: { status: 'SUCCEEDED' },
    });

    // Calculate platform fee
    const platformFeePercent = 3.0; // 3% platform fee
    const platformFee = (order.totalAmount * platformFeePercent) / 100;
    const vendorPayout = order.totalAmount - platformFee;

    // Update order with financial data
    await tx.order.update({
      where: { id: orderId },
      data: { platformFee, vendorPayout },
    });

    // Record platform revenue
    await tx.platformRevenue.create({
      data: {
        orderId,
        storeId: order.storeId,
        orderTotal: order.totalAmount,
        platformFeePercent,
        platformFeeFixed: 0,
        platformFeeTotal: platformFee,
        vendorPayout,
        gatewayFee: paymentIntent.charges.data[0]?.balance_transaction as any,
        netRevenue: platformFee,
      },
    });
  });

  // TODO: Send order confirmation email
}

async function handlePaymentFailure(paymentIntent: Stripe.PaymentIntent) {
  const orderId = paymentIntent.metadata.orderId;

  await prisma.order.update({
    where: { id: orderId },
    data: {
      paymentStatus: 'FAILED',
      status: 'PAYMENT_FAILED',
    },
  });

  await prisma.paymentAttempt.updateMany({
    where: { stripePaymentIntentId: paymentIntent.id },
    data: {
      status: 'FAILED',
      errorMessage: paymentIntent.last_payment_error?.message,
    },
  });
}

async function handleRefund(charge: Stripe.Charge) {
  // Find order by payment intent
  const order = await prisma.order.findFirst({
    where: { stripePaymentIntentId: charge.payment_intent as string },
  });

  if (order) {
    await prisma.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: 'REFUNDED',
        status: 'REFUNDED',
      },
    });
  }
}

async function handleDispute(dispute: Stripe.Dispute) {
  const charge = await stripe.charges.retrieve(dispute.charge as string);
  const order = await prisma.order.findFirst({
    where: { stripePaymentIntentId: charge.payment_intent as string },
  });

  if (order) {
    await prisma.order.update({
      where: { id: order.id },
      data: { paymentStatus: 'DISPUTED' },
    });

    // TODO: Notify vendor about dispute
  }
}
```

#### Task 2.3: Stripe Checkout Component
**File**: `src/components/checkout/stripe-checkout.tsx`

```typescript
'use client';

import { useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';
import { Button } from '@/components/ui/button';

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);

function CheckoutForm({ clientSecret, orderId }: { clientSecret: string; orderId: string }) {
  const stripe = useStripe();
  const elements = useElements();
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) return;

    setIsLoading(true);
    setErrorMessage(null);

    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/orders/${orderId}/success`,
      },
    });

    if (error) {
      setErrorMessage(error.message || 'Payment failed');
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <PaymentElement />
      {errorMessage && (
        <div className="text-sm text-red-600">{errorMessage}</div>
      )}
      <Button type="submit" disabled={!stripe || isLoading} className="w-full">
        {isLoading ? 'Processing...' : 'Pay Now'}
      </Button>
    </form>
  );
}

export function StripeCheckout({ clientSecret, orderId }: { clientSecret: string; orderId: string }) {
  return (
    <Elements stripe={stripePromise} options={{ clientSecret }}>
      <CheckoutForm clientSecret={clientSecret} orderId={orderId} />
    </Elements>
  );
}
```

---

### Week 5-6: bKash Integration (Bangladesh Mobile Banking)

#### Task 3.1: bKash Service
**File**: `src/lib/payments/providers/bkash.service.ts`

```typescript
import { prisma } from '@/lib/prisma';

interface BkashConfig {
  baseURL: string;
  appKey: string;
  appSecret: string;
  username: string;
  password: string;
}

export class BkashService {
  private config: BkashConfig;
  private token: string | null = null;
  private tokenExpiry: Date | null = null;

  constructor(config?: Partial<BkashConfig>) {
    this.config = {
      baseURL: config?.baseURL || process.env.BKASH_BASE_URL!,
      appKey: config?.appKey || process.env.BKASH_APP_KEY!,
      appSecret: config?.appSecret || process.env.BKASH_APP_SECRET!,
      username: config?.username || process.env.BKASH_USERNAME!,
      password: config?.password || process.env.BKASH_PASSWORD!,
    };
  }

  /**
   * Authenticate and get access token
   */
  async authenticate(): Promise<string> {
    // Return cached token if still valid
    if (this.token && this.tokenExpiry && this.tokenExpiry > new Date()) {
      return this.token;
    }

    const response = await fetch(`${this.config.baseURL}/checkout/token/grant`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        username: this.config.username,
        password: this.config.password,
      },
      body: JSON.stringify({
        app_key: this.config.appKey,
        app_secret: this.config.appSecret,
      }),
    });

    if (!response.ok) {
      throw new Error('bKash authentication failed');
    }

    const data = await response.json();
    this.token = data.id_token;
    this.tokenExpiry = new Date(Date.now() + 3600 * 1000); // 1 hour expiry

    return this.token;
  }

  /**
   * Create a payment
   */
  async createPayment(params: {
    orderId: string;
    amount: number;
    currency?: string;
    callbackURL: string;
  }) {
    const { orderId, amount, currency = 'BDT', callbackURL } = params;

    const token = await this.authenticate();

    const response = await fetch(`${this.config.baseURL}/checkout/payment/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: token,
        'X-APP-Key': this.config.appKey,
      },
      body: JSON.stringify({
        mode: '0011', // Checkout mode
        payerReference: orderId.substring(0, 50),
        callbackURL,
        amount: amount.toFixed(2),
        currency,
        intent: 'sale',
        merchantInvoiceNumber: orderId,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.errorMessage || 'bKash payment creation failed');
    }

    const data = await response.json();

    // Log payment attempt
    await prisma.paymentAttempt.create({
      data: {
        orderId,
        provider: 'BKASH',
        status: 'PENDING',
        amount: amount * 100,
        currency,
        bkashPaymentId: data.paymentID,
        gatewayResponse: JSON.stringify(data),
      },
    });

    return {
      paymentId: data.paymentID,
      bkashURL: data.bkashURL,
      statusCode: data.statusCode,
      statusMessage: data.statusMessage,
    };
  }

  /**
   * Execute a payment after customer authorization
   */
  async executePayment(paymentId: string) {
    const token = await this.authenticate();

    const response = await fetch(`${this.config.baseURL}/checkout/payment/execute/${paymentId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: token,
        'X-APP-Key': this.config.appKey,
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.errorMessage || 'bKash payment execution failed');
    }

    const data = await response.json();

    // Update payment attempt
    await prisma.paymentAttempt.updateMany({
      where: { bkashPaymentId: paymentId },
      data: {
        status: data.statusCode === '0000' ? 'SUCCEEDED' : 'FAILED',
        gatewayResponse: JSON.stringify(data),
      },
    });

    return data;
  }

  /**
   * Query payment status
   */
  async queryPayment(paymentId: string) {
    const token = await this.authenticate();

    const response = await fetch(`${this.config.baseURL}/checkout/payment/query/${paymentId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: token,
        'X-APP-Key': this.config.appKey,
      },
    });

    if (!response.ok) {
      throw new Error('bKash payment query failed');
    }

    return await response.json();
  }

  /**
   * Refund a payment
   */
  async refundPayment(params: {
    paymentId: string;
    transactionId: string;
    amount: number;
    reason?: string;
  }) {
    const { paymentId, transactionId, amount, reason } = params;
    const token = await this.authenticate();

    const response = await fetch(`${this.config.baseURL}/checkout/payment/refund`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: token,
        'X-APP-Key': this.config.appKey,
      },
      body: JSON.stringify({
        paymentID: paymentId,
        trxID: transactionId,
        amount: amount.toFixed(2),
        reason: reason || 'Customer refund request',
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.errorMessage || 'bKash refund failed');
    }

    return await response.json();
  }
}
```

#### Task 3.2: bKash Callback Handler
**File**: `src/app/api/webhooks/bkash/callback/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { BkashService } from '@/lib/payments/providers/bkash.service';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const paymentId = searchParams.get('paymentID');
  const status = searchParams.get('status');

  if (!paymentId) {
    return NextResponse.json({ error: 'Missing paymentID' }, { status: 400 });
  }

  try {
    const bkashService = new BkashService();

    if (status === 'success') {
      // Execute the payment
      const result = await bkashService.executePayment(paymentId);

      if (result.statusCode === '0000') {
        // Find the order
        const paymentAttempt = await prisma.paymentAttempt.findFirst({
          where: { bkashPaymentId: paymentId },
          include: { order: true },
        });

        if (paymentAttempt) {
          // Update order status
          await prisma.order.update({
            where: { id: paymentAttempt.orderId },
            data: {
              paymentStatus: 'PAID',
              status: 'PROCESSING',
              bkashPaymentId: paymentId,
            },
          });

          // Redirect to success page
          return NextResponse.redirect(
            new URL(`/orders/${paymentAttempt.orderId}/success`, req.url)
          );
        }
      }
    } else if (status === 'cancel') {
      // Payment canceled by user
      const paymentAttempt = await prisma.paymentAttempt.findFirst({
        where: { bkashPaymentId: paymentId },
      });

      if (paymentAttempt) {
        await prisma.paymentAttempt.update({
          where: { id: paymentAttempt.id },
          data: { status: 'FAILED', errorMessage: 'Payment canceled by user' },
        });

        return NextResponse.redirect(
          new URL(`/orders/${paymentAttempt.orderId}/failed`, req.url)
        );
      }
    }

    return NextResponse.json({ error: 'Payment processing failed' }, { status: 400 });
  } catch (error: any) {
    console.error('bKash callback error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

---

### Week 7-8: Payment Orchestrator & Multi-Gateway Support

#### Task 4.1: Payment Orchestrator
**File**: `src/lib/payments/payment-orchestrator.ts`

```typescript
import { PaymentGateway, PaymentMethod } from '@prisma/client';
import { StripeService } from './providers/stripe.service';
import { BkashService } from './providers/bkash.service';
import { NagadService } from './providers/nagad.service';
import { prisma } from '@/lib/prisma';

export interface CreatePaymentParams {
  orderId: string;
  storeId: string;
  amount: number;
  currency: string;
  gateway: PaymentGateway;
  method: PaymentMethod;
  callbackURL?: string;
  customerId?: string;
}

export class PaymentOrchestrator {
  /**
   * Create a payment with the specified gateway
   */
  static async createPayment(params: CreatePaymentParams) {
    const { orderId, storeId, amount, currency, gateway, method, callbackURL, customerId } = params;

    // Verify payment configuration exists for this store
    const config = await prisma.paymentConfiguration.findFirst({
      where: {
        storeId,
        gateway,
        isActive: true,
      },
    });

    if (!config) {
      throw new Error(`Payment gateway ${gateway} not configured for this store`);
    }

    // Route to appropriate payment service
    switch (gateway) {
      case 'STRIPE':
        return await this.processStripePayment({ orderId, amount, currency, customerId });

      case 'BKASH':
        return await this.processBkashPayment({ orderId, amount, currency, callbackURL: callbackURL! });

      case 'NAGAD':
        return await this.processNagadPayment({ orderId, amount, currency, callbackURL: callbackURL! });

      case 'MANUAL':
        return await this.processManualPayment({ orderId, amount, currency });

      default:
        throw new Error(`Unsupported payment gateway: ${gateway}`);
    }
  }

  /**
   * Process Stripe payment
   */
  private static async processStripePayment(params: {
    orderId: string;
    amount: number;
    currency: string;
    customerId?: string;
  }) {
    const stripeService = new StripeService();
    const paymentIntent = await stripeService.createPaymentIntent(params);

    return {
      type: 'stripe',
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
    };
  }

  /**
   * Process bKash payment
   */
  private static async processBkashPayment(params: {
    orderId: string;
    amount: number;
    currency: string;
    callbackURL: string;
  }) {
    const bkashService = new BkashService();
    const result = await bkashService.createPayment(params);

    return {
      type: 'bkash',
      paymentId: result.paymentId,
      redirectURL: result.bkashURL,
    };
  }

  /**
   * Process Nagad payment
   */
  private static async processNagadPayment(params: {
    orderId: string;
    amount: number;
    currency: string;
    callbackURL: string;
  }) {
    const nagadService = new NagadService();
    const result = await nagadService.createPayment(params);

    return {
      type: 'nagad',
      paymentId: result.paymentId,
      redirectURL: result.redirectURL,
    };
  }

  /**
   * Process manual payment (bank transfer, COD)
   */
  private static async processManualPayment(params: {
    orderId: string;
    amount: number;
    currency: string;
  }) {
    // Create pending payment attempt
    await prisma.paymentAttempt.create({
      data: {
        orderId: params.orderId,
        provider: 'MANUAL',
        status: 'PENDING',
        amount: params.amount * 100,
        currency: params.currency,
      },
    });

    return {
      type: 'manual',
      status: 'pending_confirmation',
      message: 'Payment will be confirmed manually',
    };
  }

  /**
   * Get available payment methods for a store
   */
  static async getAvailablePaymentMethods(storeId: string) {
    const configs = await prisma.paymentConfiguration.findMany({
      where: {
        storeId,
        isActive: true,
      },
      select: {
        gateway: true,
        isDefault: true,
        minAmount: true,
        maxAmount: true,
      },
    });

    return configs.map(config => ({
      gateway: config.gateway,
      isDefault: config.isDefault,
      minAmount: config.minAmount,
      maxAmount: config.maxAmount,
    }));
  }

  /**
   * Calculate platform fee
   */
  static calculatePlatformFee(params: {
    amount: number;
    feePercent: number;
    feeFixed: number;
  }): { platformFee: number; vendorPayout: number } {
    const { amount, feePercent, feeFixed } = params;
    const platformFee = (amount * feePercent) / 100 + feeFixed;
    const vendorPayout = amount - platformFee;

    return { platformFee, vendorPayout };
  }
}
```

---

### Week 9-10: Dashboard UI Integration

#### Task 5.1: Payment Settings Page
**File**: `src/app/dashboard/settings/payments/page.tsx`

```typescript
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { PaymentConfigForm } from '@/components/dashboard/payment-config-form';
import { redirect } from 'next/navigation';

export default async function PaymentSettingsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/login');

  // Get user's store
  const store = await prisma.store.findFirst({
    where: {
      organization: {
        memberships: {
          some: { userId: session.user.id },
        },
      },
    },
    include: {
      paymentConfigurations: true,
    },
  });

  if (!store) {
    return <div>No store found</div>;
  }

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-8">Payment Settings</h1>
      
      <div className="space-y-8">
        {/* Stripe Configuration */}
        <PaymentConfigForm
          storeId={store.id}
          gateway="STRIPE"
          existingConfig={store.paymentConfigurations.find(c => c.gateway === 'STRIPE')}
        />

        {/* bKash Configuration */}
        <PaymentConfigForm
          storeId={store.id}
          gateway="BKASH"
          existingConfig={store.paymentConfigurations.find(c => c.gateway === 'BKASH')}
        />

        {/* Nagad Configuration */}
        <PaymentConfigForm
          storeId={store.id}
          gateway="NAGAD"
          existingConfig={store.paymentConfigurations.find(c => c.gateway === 'NAGAD')}
        />
      </div>
    </div>
  );
}
```

#### Task 5.2: Checkout Flow Update
**File**: `src/app/store/[storeSlug]/checkout/page.tsx`

```typescript
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { StripeCheckout } from '@/components/checkout/stripe-checkout';
import { PaymentGateway } from '@prisma/client';

export default function CheckoutPage({ params }: { params: { storeSlug: string } }) {
  const router = useRouter();
  const [selectedGateway, setSelectedGateway] = useState<PaymentGateway>('STRIPE');
  const [clientSecret, setClientSecret] = useState<string | null>(null);

  const handlePayment = async () => {
    const res = await fetch('/api/checkout/create-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        storeSlug: params.storeSlug,
        gateway: selectedGateway,
        // ... cart items, customer info, etc.
      }),
    });

    const data = await res.json();

    if (data.type === 'stripe') {
      setClientSecret(data.clientSecret);
    } else if (data.type === 'bkash' || data.type === 'nagad') {
      // Redirect to payment gateway
      window.location.href = data.redirectURL;
    }
  };

  return (
    <div className="container max-w-2xl mx-auto py-12">
      <h1 className="text-3xl font-bold mb-8">Checkout</h1>

      {/* Payment Method Selection */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold mb-4">Select Payment Method</h2>
        <RadioGroup value={selectedGateway} onValueChange={(v) => setSelectedGateway(v as PaymentGateway)}>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="STRIPE" id="stripe" />
            <label htmlFor="stripe">Credit/Debit Card (Stripe)</label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="BKASH" id="bkash" />
            <label htmlFor="bkash">bKash</label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="NAGAD" id="nagad" />
            <label htmlFor="nagad">Nagad</label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="MANUAL" id="cod" />
            <label htmlFor="cod">Cash on Delivery</label>
          </div>
        </RadioGroup>
      </div>

      {/* Stripe Payment Form */}
      {selectedGateway === 'STRIPE' && clientSecret && (
        <StripeCheckout clientSecret={clientSecret} orderId="..." />
      )}

      {/* Other Gateways */}
      {selectedGateway !== 'STRIPE' && (
        <Button onClick={handlePayment} className="w-full">
          Proceed to Payment
        </Button>
      )}
    </div>
  );
}
```

---

## 📱 External API for Third-Party Integration

### Week 11: REST API for External Systems

#### Task 6.1: OpenAPI Specification
**File**: `docs/payment-api-openapi.yaml`

```yaml
openapi: 3.0.0
info:
  title: StormCom Payment API
  version: 1.0.0
  description: External API for payment processing

servers:
  - url: https://api.codestormhub.live/v1

paths:
  /payments/create:
    post:
      summary: Create a payment
      security:
        - ApiKeyAuth: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                orderId:
                  type: string
                amount:
                  type: number
                currency:
                  type: string
                gateway:
                  type: string
                  enum: [STRIPE, BKASH, NAGAD]
      responses:
        '200':
          description: Payment created successfully
        '401':
          description: Unauthorized

  /payments/{paymentId}/status:
    get:
      summary: Get payment status
      parameters:
        - name: paymentId
          in: path
          required: true
          schema:
            type: string
      responses:
        '200':
          description: Payment status

components:
  securitySchemes:
    ApiKeyAuth:
      type: apiKey
      in: header
      name: X-API-Key
```

#### Task 6.2: API Key Management
**File**: `src/app/api/v1/payments/create/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { PaymentOrchestrator } from '@/lib/payments/payment-orchestrator';
import { verifyApiKey } from '@/lib/api-auth';

export async function POST(req: NextRequest) {
  // Verify API key
  const apiKey = req.headers.get('X-API-Key');
  const store = await verifyApiKey(apiKey);

  if (!store) {
    return NextResponse.json({ error: 'Invalid API key' }, { status: 401 });
  }

  const body = await req.json();

  try {
    const result = await PaymentOrchestrator.createPayment({
      ...body,
      storeId: store.id,
    });

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
```

---

## 📊 Analytics & Reporting

### Week 12: Financial Dashboard

#### Task 7.1: Revenue Dashboard
**File**: `src/app/dashboard/analytics/revenue/page.tsx`

Key metrics:
- Total revenue (by gateway)
- Platform fees collected
- Vendor payouts pending
- Transaction success rates
- Payment method distribution
- Refund/dispute rates

---

## 🔒 Security Checklist

### Critical Security Requirements

✅ **Encryption**
- All API keys encrypted at rest (AES-256)
- TLS 1.3 for all API communication
- Webhook signature verification

✅ **PCI Compliance**
- Never store card numbers
- Use Stripe.js for tokenization
- Pass PCI DSS Level 1 audit

✅ **Data Protection**
- Sensitive data encrypted in database
- API keys never logged
- Webhook payloads validated

✅ **Access Control**
- API key rotation
- Rate limiting (100 req/min per store)
- IP whitelisting for webhooks

✅ **Audit Trail**
- All payment attempts logged
- Failed transactions tracked
- Dispute history maintained

---

## 🧪 Testing Strategy

### Test Checklist

**Unit Tests**
- [ ] Payment service layer (each gateway)
- [ ] Encryption/decryption functions
- [ ] Platform fee calculations
- [ ] Webhook signature verification

**Integration Tests**
- [ ] Stripe payment flow (sandbox)
- [ ] bKash payment flow (sandbox)
- [ ] Nagad payment flow (sandbox)
- [ ] Refund processing
- [ ] Webhook handling

**End-to-End Tests**
- [ ] Complete checkout flow (Stripe)
- [ ] Complete checkout flow (bKash)
- [ ] Payment failure handling
- [ ] Duplicate payment prevention
- [ ] Multi-currency support

**Load Tests**
- [ ] 1000 concurrent checkouts
- [ ] Webhook processing (100/sec)
- [ ] Database transaction locking

---

## 📈 Rollout Plan

### Phase 1: Beta (Week 13-14)
- 10-20 test stores
- Stripe + COD only
- Monitor for issues
- Collect feedback

### Phase 2: Limited Launch (Week 15-16)
- 50-100 stores
- Add bKash support
- Enable vendor payouts
- Marketing push

### Phase 3: Full Launch (Week 17-18)
- All stores
- All payment gateways
- Full analytics
- External API access

---

## 💰 Cost Breakdown

### Infrastructure Costs (Monthly)

| Service | Cost | Purpose |
|---------|------|---------|
| **Vercel Pro** | $20 | Hosting + API routes |
| **Supabase/PostgreSQL** | $25 | Database |
| **Vercel Blob** | $10 | Receipt storage |
| **Resend (emails)** | $20 | Transaction emails |
| **Monitoring (Sentry)** | $26 | Error tracking |
| **Total** | **$101/mo** | |

### Payment Gateway Fees

| Gateway | Transaction Fee | Notes |
|---------|----------------|-------|
| **Stripe** | 2.9% + $0.30 | International cards |
| **bKash** | 1.85% | Mobile banking |
| **Nagad** | 1.99% | Mobile banking |
| **SSLCommerz** | 2.5% | Card payments |

### Revenue Model

**Platform Fee**: 3% per transaction (on top of gateway fees)

Example calculation:
- Order value: ৳1,000
- bKash fee (1.85%): ৳18.50
- Platform fee (3%): ৳30
- Vendor receives: ৳951.50
- Platform revenue: ৳30

---

## 📚 Documentation Deliverables

### 1. **Technical Documentation**
- [ ] API documentation (OpenAPI spec)
- [ ] Webhook integration guide
- [ ] Payment gateway setup guides
- [ ] Error handling reference

### 2. **User Documentation**
- [ ] Vendor payment setup guide (screenshots)
- [ ] Customer checkout guide
- [ ] Refund request process
- [ ] Dispute resolution guide

### 3. **Admin Documentation**
- [ ] Platform revenue tracking
- [ ] Vendor payout processing
- [ ] Failed payment investigation
- [ ] Fraud monitoring

---

## ⚠️ Risks & Mitigation

| Risk | Impact | Probability | Mitigation |
|------|--------|-------------|------------|
| **bKash approval delay** | High | High | Apply 6 weeks early, use SSLCommerz fallback |
| **Payment gateway downtime** | High | Medium | Multi-gateway support, queue failed payments |
| **Fraudulent transactions** | High | Medium | Fraud detection rules, manual review |
| **Currency conversion issues** | Medium | Low | Lock rates at checkout, use fixed BDT |
| **Webhook delivery failures** | High | Medium | Retry logic (3x), polling fallback |

---

## 🎯 Success Metrics

### Week 4 (Stripe MVP)
- ✅ Stripe payments working in sandbox
- ✅ 100% webhook delivery rate
- ✅ 5 test transactions completed

### Week 8 (bKash Integration)
- ✅ bKash payments working in sandbox
- ✅ Payment success rate >95%
- ✅ 20 test transactions (bKash + Stripe)

### Week 12 (Full Launch)
- ✅ 100+ stores using payments
- ✅ ৳10L+ processed volume
- ✅ <1% payment failure rate
- ✅ <0.1% refund rate

---

## 📞 Support & Maintenance

### Ongoing Tasks
- Monitor payment gateway uptime (99.9% SLA)
- Weekly reconciliation reports
- Monthly vendor payout runs
- Quarterly security audits
- Gateway API version upgrades

### Escalation Contacts
- **Stripe Issues**: support@stripe.com
- **bKash Issues**: merchantsupport@bka.sh
- **Nagad Issues**: support@nagad.com.bd

---

## ✅ Next Steps

### This Week
1. ✅ Review this plan with development team
2. ✅ Set up Stripe test account
3. ✅ Apply for bKash merchant account
4. ✅ Update database schema with payment models
5. ✅ Create project tracking board

### Next Week
1. ⬜ Implement Stripe service
2. ⬜ Create webhook handlers
3. ⬜ Build payment orchestrator
4. ⬜ Add payment settings UI

---

**Document Owner**: StormCom Engineering Team  
**Last Updated**: December 20, 2025  
**Next Review**: January 3, 2026  
**Version**: 1.0
