# Payment Gateway Integration - Quick Start Guide
## StormComUI Multi-Vendor SaaS Platform

**Last Updated**: December 20, 2025  
**Target Audience**: Development Team  
**Estimated Time**: 12 weeks

---

## 🎯 Project Overview

**Goal**: Integrate multiple payment gateways (Stripe, bKash, Nagad, COD) into StormComUI to enable multi-vendor SaaS payment processing.

**Key Features**:
- ✅ Multi-gateway support (Stripe, bKash, Nagad, SSLCommerz, COD)
- ✅ Multi-tenant (each vendor configures their own gateways)
- ✅ Platform commission (3% fee per transaction)
- ✅ Automated vendor payouts
- ✅ External API for third-party integration
- ✅ Comprehensive dashboard UI

---

## 📚 Documentation Index

This payment integration project includes 4 comprehensive documents:

### 1. **Main Integration Plan** 
📄 [`PAYMENT_GATEWAY_INTEGRATION_PLAN.md`](./PAYMENT_GATEWAY_INTEGRATION_PLAN.md)
- Complete technical architecture
- Database schema updates
- Week-by-week implementation plan
- Code examples for all payment services
- Security checklist
- Testing strategy

### 2. **Dashboard UI Guide**
📄 [`PAYMENT_DASHBOARD_UI_GUIDE.md`](./PAYMENT_DASHBOARD_UI_GUIDE.md)
- UI mockups and layouts
- Component library requirements
- Vendor dashboard components
- Customer checkout flow
- Super admin revenue dashboard
- Mobile responsiveness

### 3. **External API Documentation**
📄 [`PAYMENT_API_DOCUMENTATION.md`](./PAYMENT_API_DOCUMENTATION.md)
- REST API endpoints
- Authentication & API keys
- Webhook integration
- OpenAPI specification
- SDKs and code examples
- Error handling

### 4. **This Quick Start Guide**
📄 You are here!
- Quick reference for getting started
- Environment setup
- Development workflow
- Common tasks

---

## ⚡ Quick Start (First 2 Weeks)

### Week 1: Environment Setup

#### Step 1: Update Database Schema
```bash
# 1. Backup your database first
pg_dump $DATABASE_URL > backup.sql

# 2. Open prisma/schema.prisma and add new models
# (See PAYMENT_GATEWAY_INTEGRATION_PLAN.md for full schema)

# Key models to add:
# - PaymentConfiguration
# - Enhanced PaymentAttempt
# - VendorPayout
# - PlatformRevenue

# 3. Create and run migration
export $(cat .env.local | xargs)
npm run prisma:migrate:dev --name add_payment_models

# 4. Generate Prisma Client
npm run prisma:generate
```

#### Step 2: Install Dependencies
```bash
# Payment gateway SDKs
npm install stripe@latest

# Already installed (check package.json):
# - @stripe/stripe-js
# - @stripe/react-stripe-js
# - zustand (for cart state)
```

#### Step 3: Environment Variables
Add to `.env.local`:
```bash
# Stripe (Get from https://dashboard.stripe.com)
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# bKash Sandbox (Apply at https://developer.bka.sh)
BKASH_BASE_URL=https://checkout.sandbox.bka.sh/v1.2.0-beta
BKASH_APP_KEY=your_app_key
BKASH_APP_SECRET=your_app_secret
BKASH_USERNAME=your_username
BKASH_PASSWORD=your_password

# Nagad Sandbox (Apply at https://developer.nagad.com.bd)
NAGAD_BASE_URL=https://sandbox.mynagad.com/remote-payment-gateway-1.0/api/dfs
NAGAD_MERCHANT_ID=your_merchant_id
NAGAD_MERCHANT_PRIVATE_KEY=your_private_key
NAGAD_PGW_PUBLIC_KEY=nagad_public_key

# Encryption (for storing vendor API keys)
ENCRYPTION_KEY=$(openssl rand -hex 32)
```

#### Step 4: Create Project Structure
```bash
mkdir -p src/lib/payments/providers
mkdir -p src/components/checkout
mkdir -p src/app/api/webhooks/stripe
mkdir -p src/app/api/webhooks/bkash
mkdir -p src/app/dashboard/settings/payments
mkdir -p src/app/api/v1/payments
```

---

### Week 2: Stripe Integration (MVP)

#### Step 1: Create Stripe Service
Create `src/lib/payments/providers/stripe.service.ts`:
```typescript
import Stripe from 'stripe';

export class StripeService {
  private stripe: Stripe;

  constructor(apiKey?: string) {
    this.stripe = new Stripe(apiKey || process.env.STRIPE_SECRET_KEY!, {
      apiVersion: '2024-11-20.acacia',
    });
  }

  async createPaymentIntent(params: {
    orderId: string;
    amount: number;
    currency: string;
  }) {
    return await this.stripe.paymentIntents.create({
      amount: Math.round(params.amount * 100),
      currency: params.currency.toLowerCase(),
      metadata: { orderId: params.orderId },
    });
  }
}
```

#### Step 2: Create Webhook Handler
Create `src/app/api/webhooks/stripe/route.ts`:
```typescript
import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { prisma } from '@/lib/prisma';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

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
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  if (event.type === 'payment_intent.succeeded') {
    const paymentIntent = event.data.object as Stripe.PaymentIntent;
    const orderId = paymentIntent.metadata.orderId;

    await prisma.order.update({
      where: { id: orderId },
      data: { paymentStatus: 'PAID', status: 'PROCESSING' },
    });
  }

  return NextResponse.json({ received: true });
}
```

#### Step 3: Test Stripe Integration
```bash
# 1. Start dev server
npm run dev

# 2. In another terminal, start Stripe CLI webhook forwarding
stripe listen --forward-to localhost:3000/api/webhooks/stripe

# 3. Test payment
stripe trigger payment_intent.succeeded
```

---

## 🔧 Common Development Tasks

### Add a New Payment Gateway

1. **Create Service Class**
```bash
# Example: Adding Nagad
touch src/lib/payments/providers/nagad.service.ts
```

2. **Implement Interface**
```typescript
export class NagadService {
  async createPayment(params) { /* ... */ }
  async executePayment(paymentId) { /* ... */ }
  async refundPayment(params) { /* ... */ }
}
```

3. **Add to Payment Orchestrator**
```typescript
// src/lib/payments/payment-orchestrator.ts
case 'NAGAD':
  return await this.processNagadPayment(params);
```

4. **Create Webhook Handler**
```bash
mkdir -p src/app/api/webhooks/nagad
touch src/app/api/webhooks/nagad/route.ts
```

---

### Configure Payment Gateway for Store

**Vendor Dashboard Flow**:
1. Go to `/dashboard/settings/payments`
2. Click "Connect [Gateway]"
3. Enter API credentials
4. Test connection
5. Activate gateway

**Database Query**:
```typescript
await prisma.paymentConfiguration.create({
  data: {
    storeId: 'store_123',
    gateway: 'STRIPE',
    isActive: true,
    isDefault: true,
    apiKey: encryptedApiKey,
    platformFeePercent: 3.0,
  },
});
```

---

### Process a Payment

```typescript
import { PaymentOrchestrator } from '@/lib/payments/payment-orchestrator';

const result = await PaymentOrchestrator.createPayment({
  orderId: 'cm123456',
  storeId: 'store_123',
  amount: 2600,
  currency: 'BDT',
  gateway: 'STRIPE',
  method: 'CREDIT_CARD',
});

if (result.type === 'stripe') {
  // Use client secret in frontend
  return { clientSecret: result.clientSecret };
} else if (result.type === 'bkash') {
  // Redirect to bKash URL
  return { redirectURL: result.redirectURL };
}
```

---

### Calculate Platform Fee

```typescript
import { PaymentOrchestrator } from '@/lib/payments/payment-orchestrator';

const { platformFee, vendorPayout } = PaymentOrchestrator.calculatePlatformFee({
  amount: 2600,
  feePercent: 3.0,
  feeFixed: 0,
});

console.log(platformFee); // 78 (3% of 2600)
console.log(vendorPayout); // 2522 (2600 - 78)
```

---

### Create Vendor Payout

```typescript
await prisma.vendorPayout.create({
  data: {
    storeId: 'store_123',
    amount: 47575,
    currency: 'BDT',
    platformFee: 1425,
    netAmount: 46150,
    startDate: new Date('2025-12-01'),
    endDate: new Date('2025-12-31'),
    orderIds: JSON.stringify(['order1', 'order2', 'order3']),
    orderCount: 3,
    payoutMethod: 'bkash',
    mobileNumber: '01712345678',
    status: 'PENDING',
  },
});
```

---

## 🧪 Testing Checklist

### Unit Tests
```bash
# Run tests
npm test

# Test files to create:
# - src/lib/payments/__tests__/stripe.service.test.ts
# - src/lib/payments/__tests__/bkash.service.test.ts
# - src/lib/payments/__tests__/payment-orchestrator.test.ts
```

### Integration Tests
```bash
# Stripe sandbox
# Use test card: 4242 4242 4242 4242

# bKash sandbox
# Use test number: 01712345678
```

### E2E Tests (Playwright)
```bash
npx playwright test tests/checkout-flow.spec.ts
```

---

## 📊 Monitoring & Observability

### Key Metrics to Track
- Payment success rate (target: >98%)
- Average payment processing time
- Failed payment reasons
- Gateway uptime
- Platform revenue
- Vendor payout processing time

### Logging
```typescript
// Log all payment attempts
await prisma.paymentAttempt.create({
  data: {
    orderId,
    provider: 'STRIPE',
    status: 'PENDING',
    amount: amount * 100,
    currency,
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
  },
});
```

### Error Tracking (Sentry)
```bash
npm install @sentry/nextjs

# Configure in next.config.ts
```

---

## 🔐 Security Best Practices

### 1. Never Log Sensitive Data
```typescript
// ❌ BAD
console.log('API Key:', apiKey);

// ✅ GOOD
console.log('API Key:', apiKey.substring(0, 7) + '...');
```

### 2. Encrypt API Keys at Rest
```typescript
import crypto from 'crypto';

const algorithm = 'aes-256-gcm';
const key = Buffer.from(process.env.ENCRYPTION_KEY!, 'hex');

export function encrypt(text: string): string {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(algorithm, key, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');
  return `${iv.toString('hex')}:${authTag}:${encrypted}`;
}

export function decrypt(encrypted: string): string {
  const [ivHex, authTagHex, encryptedText] = encrypted.split(':');
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  const decipher = crypto.createDecipheriv(algorithm, key, iv);
  decipher.setAuthTag(authTag);
  let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}
```

### 3. Verify Webhook Signatures
```typescript
// Always verify webhook signatures before processing
const signature = req.headers.get('stripe-signature');
const event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
```

### 4. Use HTTPS Only
```typescript
// middleware.ts
if (req.headers.get('x-forwarded-proto') !== 'https') {
  return NextResponse.redirect(`https://${req.headers.get('host')}${req.url}`);
}
```

---

## 🚀 Deployment Checklist

### Pre-Production
- [ ] All payment gateways tested in sandbox
- [ ] Webhook handlers tested with replay attacks
- [ ] Platform fee calculations verified
- [ ] Vendor payout logic tested
- [ ] Error handling complete
- [ ] Logging and monitoring set up
- [ ] Security audit completed

### Production
- [ ] Switch to production API keys
- [ ] Update webhook URLs
- [ ] Enable rate limiting
- [ ] Set up alerting (payment failures, high refund rate)
- [ ] Train support team on payment issues
- [ ] Create runbook for common problems

### Post-Launch
- [ ] Monitor payment success rate (target: >98%)
- [ ] Check webhook delivery rate (target: 100%)
- [ ] Review failed payment reasons
- [ ] Optimize checkout conversion
- [ ] Gather vendor feedback

---

## 📞 Support & Resources

### Getting Help
- **Technical Documentation**: See the 3 main docs in this folder
- **Code Examples**: Check `src/lib/payments/` for working examples
- **API Reference**: See `PAYMENT_API_DOCUMENTATION.md`

### External Resources
- **Stripe Docs**: https://stripe.com/docs
- **bKash Developer Portal**: https://developer.bka.sh
- **Nagad Developer Portal**: https://developer.nagad.com.bd
- **SSLCommerz Docs**: https://developer.sslcommerz.com

### Team Contacts
- **Backend Lead**: [Name]
- **Frontend Lead**: [Name]
- **DevOps**: [Name]
- **Product Manager**: [Name]

---

## 🎯 Next Steps

### This Week
1. ✅ Read this quick start guide
2. ⬜ Review main integration plan
3. ⬜ Set up development environment
4. ⬜ Create Stripe test account
5. ⬜ Apply for bKash sandbox access

### Next 2 Weeks
1. ⬜ Implement Stripe service
2. ⬜ Create webhook handlers
3. ⬜ Build payment orchestrator
4. ⬜ Add payment settings UI
5. ⬜ Test end-to-end checkout flow

### First Month
1. ⬜ Complete Stripe + COD integration
2. ⬜ Deploy to staging environment
3. ⬜ Conduct security audit
4. ⬜ Train 5-10 beta vendors
5. ⬜ Gather feedback and iterate

---

## 📋 Project Milestones

| Week | Milestone | Status |
|------|-----------|--------|
| 1-2 | Database schema + Stripe MVP | 🟡 In Progress |
| 3-4 | Stripe complete + Dashboard UI | ⬜ Not Started |
| 5-6 | bKash integration | ⬜ Not Started |
| 7-8 | Nagad + Payment orchestrator | ⬜ Not Started |
| 9-10 | Vendor dashboard complete | ⬜ Not Started |
| 11-12 | External API + Polish | ⬜ Not Started |

---

**Good luck with the integration! 🚀**

**Document Owner**: StormCom Engineering Team  
**Last Updated**: December 20, 2025  
**Version**: 1.0
