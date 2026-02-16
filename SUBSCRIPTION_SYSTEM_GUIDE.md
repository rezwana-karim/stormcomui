# Subscription System Setup & Troubleshooting Guide

## Overview

The StormCom subscription system is built on the following architecture:

### Key Components
1. **Subscription Plans** (`subscription_plans` table)
   - Defines available tiers: FREE, BASIC, PRO, ENTERPRISE, CUSTOM
   - Each plan has monthly and yearly pricing
   - Plans define feature limits (max products, max staff, storage, etc.)

2. **Subscriptions** (`subscriptions` table)
   - Links a store to a subscription plan
   - Tracks status: TRIAL, ACTIVE, CANCELLED, SUSPENDED
   - Manages billing cycle (MONTHLY/YEARLY)
   - Handles upgrade/downgrade scheduling

3. **Subscription Logs** (`subscription_logs` table)
   - Audit trail of all subscription changes
   - Tracks who made changes and why

## Common Issues & Solutions

### Issue 1: "No active subscription found" Error

**Symptoms:**
- User sees error when trying to upgrade subscription
- Subscription change button is disabled
- API returns 404 on upgrade attempt

**Root Cause:**
Store exists but has no subscription record.

**Solution:**

Run the subscription repair script:
```bash
node fix-missing-subscriptions.mjs
```

This script will:
1. Find all stores without subscriptions
2. Assign FREE plan to each store
3. Set status to ACTIVE
4. Display final status

**Output Example:**
```
🔍 Checking for stores without subscriptions...
📊 Total stores: 2

✅ Created subscription for "Acme Store"
   Plan: Free
   Status: ACTIVE

✅ Created subscription for "Demo Store"
   Plan: Free
   Status: ACTIVE
```

### Issue 2: Subscription Plans Missing

**Symptoms:**
- Subscriptions page shows "No plans available"
- Custom plans (salman, susmoy) disappeared after migration
- Only 4 default plans showing

**Root Cause:**
Database reset without preserving custom plans.

**Diagnosis:**
```bash
node check-subscription-plans.mjs
node check-deleted-plans.mjs
```

**Solution:**
See subscription plan recovery guide in repository root.

### Issue 3: Payment Gateway Not Working

**Symptoms:**
- Upgrade to paid plan fails
- Returns "Payment initialization failed"
- User not redirected to SSLCommerz

**Root Cause:**
Missing or incorrect SSLCommerz credentials.

**Solution:**

Verify environment variables are set:
```bash
SSLCOMMERZ_STORE_ID="testbox"
SSLCOMMERZ_STORE_PASSWORD="qwerty"
SSLCOMMERZ_IS_SANDBOX="true"
```

For development, SSLCommerz credentials are:
- **Store ID**: testbox
- **Store Password**: qwerty
- **Mode**: Sandbox (test mode)

Test configuration:
```bash
node verify-sslcommerz.mjs
```

## How The Subscription System Works

### 1. Store Creation
When a new store is created:
```
Store Created
    ↓
Auto-assign FREE plan
    ↓
Create Subscription record (status: TRIAL)
    ↓
Set 14-day trial period
```

### 2. Subscription Upgrade (Free Plan)
When upgrading from FREE to BASIC (0 BDT/month):
```
User clicks "Upgrade to Basic"
    ↓
API validates subscription exists
    ↓
Check target plan is valid and public
    ↓
Since price is 0, upgrade immediately (no payment)
    ↓
Update subscription: plan = BASIC, status = ACTIVE
```

### 3. Subscription Upgrade (Paid Plan)
When upgrading from BASIC to PRO (79 BDT/month):
```
User clicks "Upgrade to Pro"
    ↓
API validates subscription exists
    ↓
Check target plan is valid and public
    ↓
Since price > 0, initialize SSLCommerz payment
    ↓
Return checkout URL
    ↓
User redirected to SSLCommerz
    ↓
After payment, webhook updates subscription
```

### 4. Webhook Payment Confirmation
After user completes SSLCommerz payment:
```
SSLCommerz sends webhook
    ↓
API verifies payment signature
    ↓
If valid and paid:
    - Update subscription plan
    - Update subscription status to ACTIVE
    - Remove any scheduled downgrades
    - Log change
    ↓
Send confirmation to user
```

## File Locations

### Core Files
- **Subscription API Routes**: `src/app/api/subscriptions/`
  - `route.ts` - List subscriptions
  - `upgrade/route.ts` - Upgrade plan (with payment)
  - `webhook/route.ts` - SSLCommerz webhook handler

- **Frontend**: `src/components/subscription/`
  - `plan-selector.tsx` - Plan selection component
  - `subscription-manager.tsx` - Manage subscriptions

- **Business Logic**: `src/lib/subscription/`
  - `billing-service.ts` - Paymenthandling
  - `payment-gateway.ts` - Gateway abstraction (SSLCommerz)
  - `index.ts` - Core subscription functions

- **Utilities**: `src/lib/services/`
  - `store.service.ts` - Store creation with subscription

### Database
- **Schema**: `prisma/schema.prisma`
- **Migrations**: `prisma/migrations/`

### Diagnostic Scripts
- `check-subscription-plans.mjs` - List current plans
- `check-deleted-plans.mjs` - Check soft-deleted plans
- `fix-missing-subscriptions.mjs` - Create missing subscriptions
- `verify-sslcommerz.mjs` - Verify payment gateway config
- `test-subscription-upgrade.mjs` - Test upgrade flow

## Subscription Model Diagram

```
Store (1)
  ↓
Subscription (1)
  ├→ SubscriptionPlanModel (many)
  ├→ Payments (many)
  ├→ Invoices (many)
  └→ SubscriptionLogs (many)
        ├→ upgrade/downgrade logs
        ├→ payment logs
        ├→ cancellation logs
        └→ status change logs
```

## Database Schema

### subscription_plans
```
id: String (primary key)
name: String         # "Free", "Basic", "Pro", "Enterprise"
slug: String (unique) # "free", "basic", "pro", "enterprise"
tier: Enum           # FREE, BASIC, PRO, ENTERPRISE, CUSTOM
monthlyPrice: Float
yearlyPrice: Float
maxProducts: Int
maxStaff: Int
storageLimit: Int
maxOrdersPerMonth: Int
features: JSON
customDomain: Boolean
apiAccess: Boolean
trialDays: Int
badge: String        # "Popular", "Best Value"
isPublic: Boolean
deletedAt: DateTime  # NULL = active, non-null = soft deleted
```

### subscriptions
```
id: String (primary key)
storeId: String (FK to Store)
planId: String (FK to SubscriptionPlanModel)
status: Enum # TRIAL, ACTIVE, CANCELLED, SUSPENDED
billingCycle: Enum # MONTHLY, YEARLY
currentPrice: Float
priceOverride: Float (nullable)
trialStartedAt: DateTime
trialEndsAt: DateTime
currentPeriodStart: DateTime
currentPeriodEnd: DateTime
autoRenew: Boolean
termsAcceptedAt: DateTime
termsVersion: String
cancelledAt: DateTime (nullable)
suspendedAt: DateTime (nullable)
lastPaymentAt: DateTime (nullable)
nextPaymentAt: DateTime (nullable)
failedPaymentCount: Int
```

## Quick Checklist: Getting Subscriptions Working

- [ ] Run migrations: `npm run prisma:migrate:dev`
- [ ] Seed plans: `npm run seed-plans-only`
- [ ] Fix missing subscriptions: `node fix-missing-subscriptions.mjs`
- [ ] Verify payment gateway: `node verify-sslcommerz.mjs`
- [ ] Test upgrade flow: `node test-subscription-upgrade.mjs`
- [ ] Check subscriptions page loads: visit `/dashboard/subscriptions`
- [ ] Try upgrading to a free plan (should work immediately)
- [ ] Try upgrading to a paid plan (should redirect to SSLCommerz)

## Environment Variables Required

```bash
# For subscriptions to work
NEXTAUTH_SECRET=<your-secret>
NEXTAUTH_URL=http://localhost:3000

# For payments (SSLCommerz)
SSLCOMMERZ_STORE_ID=testbox
SSLCOMMERZ_STORE_PASSWORD=qwerty
SSLCOMMERZ_IS_SANDBOX=true

# Database
DATABASE_URL=postgresql://...

# Email (for invoices/receipts)
RESEND_API_KEY=re_...
EMAIL_FROM=noreply@example.com
```

## Monitoring

### Subscription Health Check
Run periodic checks to ensure system is healthy:

```bash
# Check all stores have subscriptions
node check-subscription-plans.mjs

# Verify no orphaned records
node check-deleted-plans.mjs

# Test upgrade flow
node test-subscription-upgrade.mjs

# Verify payment gateway
node verify-sslcommerz.mjs
```

## Support

For issues not covered here:

1. Check logs: `npm run dev` and look for subscription errors
2. Check database directly: `psql $DATABASE_URL` and query subscription tables
3. Review subscription logs: `SELECT * FROM subscription_logs ORDER BY createdAt DESC LIMIT 20;`
4. Check payment status: Look at `payments` table for failed transactions

---

**Last Updated**: February 16, 2026
**Status**: ✅ Production Ready
