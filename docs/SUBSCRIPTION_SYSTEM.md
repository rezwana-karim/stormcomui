# Subscription Management System

> Production-grade, multi-tenant subscription billing for StormCom SaaS eCommerce.

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Database Schema](#database-schema)
- [Subscription State Machine](#subscription-state-machine)
- [Payment Gateway Abstraction](#payment-gateway-abstraction)
- [API Reference](#api-reference)
  - [Store Owner APIs](#store-owner-apis)
  - [Webhook API](#webhook-api)
  - [Cron API](#cron-api)
  - [Superadmin APIs](#superadmin-apis)
- [Feature Enforcement](#feature-enforcement)
- [Background Jobs](#background-jobs)
- [Notification System](#notification-system)
- [UI Components](#ui-components)
- [Environment Variables](#environment-variables)
- [Deployment Checklist](#deployment-checklist)

---

## Architecture Overview

```
┌────────────────────────────────────────────────────────────────┐
│                        UI Layer                                │
│  Store Owner: Banner · Plans · Billing · Cancel                │
│  Superadmin:  Revenue · Subscriptions · Plan CRUD              │
├────────────────────────────────────────────────────────────────┤
│                      API Routes (11)                           │
│  /api/subscriptions/*  /api/billing/*  /api/webhook/*          │
│  /api/cron/*           /api/admin/*                            │
├────────────────────────────────────────────────────────────────┤
│                    Service Layer                               │
│  billing-service · feature-enforcer · state-machine            │
│  payment-gateway · notification-service · cron-jobs            │
│  analytics · middleware                                        │
├────────────────────────────────────────────────────────────────┤
│                   Data Layer (Prisma)                          │
│  SubscriptionPlanModel · Subscription · SubscriptionLog        │
│  SubPayment · Invoice · InvoiceItem                            │
└────────────────────────────────────────────────────────────────┘
```

### Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| State machine over boolean flags | Prevents invalid state transitions, audit-friendly |
| Strategy pattern for payment gateways | Swap providers without touching billing logic |
| Plan-model separation from tier enum | Flexible pricing without schema migrations |
| Soft-delete on plans | Preserves historical subscription references |
| 1:1 Store ↔ Subscription | Each store has exactly one subscription |

---

## Database Schema

### Models

#### `SubscriptionPlanModel`
Configurable plan definitions. Soft-deletable.

| Field | Type | Description |
|-------|------|-------------|
| `id` | CUID | Primary key |
| `name` | String | Display name (e.g., "Pro") |
| `slug` | String | URL-safe unique identifier |
| `tier` | SubscriptionPlanTier | FREE, BASIC, PRO, ENTERPRISE, CUSTOM |
| `monthlyPrice` | Int | Price in BDT (smallest unit) |
| `yearlyPrice` | Int | Annual price in BDT |
| `maxProducts` | Int | -1 = unlimited |
| `maxStaff` | Int | -1 = unlimited |
| `maxOrders` | Int | -1 = unlimited |
| `storageLimitMb` | Int | Storage quota |
| `trialDays` | Int | Default trial period |
| `posEnabled` | Boolean | POS feature flag |
| `accountingEnabled` | Boolean | Accounting feature flag |
| `customDomainEnabled` | Boolean | Custom domain support |
| `apiAccessEnabled` | Boolean | API access flag |
| `isActive` | Boolean | Available for new subscriptions |
| `isPublic` | Boolean | Visible on pricing page |
| `deletedAt` | DateTime? | Soft delete timestamp |

#### `Subscription`
Active subscription state per store (1:1 with Store).

| Field | Type | Description |
|-------|------|-------------|
| `storeId` | String @unique | Links to Store |
| `planId` | String | Current plan |
| `status` | SubscriptionStatus | Current lifecycle state |
| `billingCycle` | BillingCycle | MONTHLY or YEARLY |
| `currentPeriodStart` | DateTime | Billing period start |
| `currentPeriodEnd` | DateTime | Billing period end |
| `trialEndsAt` | DateTime? | Trial deadline |
| `cancelledAt` | DateTime? | When cancellation was requested |
| `cancelAtPeriodEnd` | Boolean | Scheduled cancellation flag |
| `gracePeriodEndsAt` | DateTime? | Grace period deadline |
| `scheduledDowngradePlanId` | String? | Pending downgrade target |

#### `SubPayment`
Individual payment transactions.

#### `Invoice` / `InvoiceItem`
Generated invoices with line items.

#### `SubscriptionLog`
Immutable audit trail of all state changes.

### Enums

```prisma
enum SubscriptionPlanTier { FREE  BASIC  PRO  ENTERPRISE  CUSTOM }
enum SubscriptionStatus   { TRIAL  ACTIVE  GRACE_PERIOD  PAST_DUE  EXPIRED  SUSPENDED  CANCELLED }
enum BillingCycle          { MONTHLY  YEARLY }
enum SubPaymentStatus      { PENDING  SUCCESS  FAILED  REFUNDED }
enum SubscriptionChangeType { CREATED  UPGRADED  DOWNGRADED  RENEWED  CANCELLED  EXPIRED  SUSPENDED  REACTIVATED  PAYMENT_RECEIVED  PAYMENT_FAILED  TRIAL_STARTED  TRIAL_ENDED  GRACE_PERIOD_STARTED }
```

---

## Subscription State Machine

### Valid Transitions

```
TRIAL ──────→ ACTIVE (payment received)
TRIAL ──────→ EXPIRED (trial ended, no payment)
TRIAL ──────→ CANCELLED (user cancelled during trial)

ACTIVE ─────→ ACTIVE (renewed / upgraded / downgraded)
ACTIVE ─────→ PAST_DUE (payment failed)
ACTIVE ─────→ CANCELLED (user cancelled)

PAST_DUE ───→ ACTIVE (payment recovered)
PAST_DUE ───→ GRACE_PERIOD (grace period started)
PAST_DUE ───→ SUSPENDED (admin action)

GRACE_PERIOD → ACTIVE (payment recovered)
GRACE_PERIOD → EXPIRED (grace period ended)
GRACE_PERIOD → SUSPENDED (admin action)

EXPIRED ────→ ACTIVE (reactivated with payment)
SUSPENDED ──→ ACTIVE (admin reactivated)
CANCELLED ──→ ACTIVE (re-subscribed)
```

### Access Control by Status

| Status | Store Access | Data | Actions |
|--------|-------------|------|---------|
| TRIAL | Full | Read/Write | All features per plan limits |
| ACTIVE | Full | Read/Write | All features per plan limits |
| GRACE_PERIOD | Read-only | Read | View only, upgrade/pay |
| PAST_DUE | Read-only | Read | Pay outstanding balance |
| EXPIRED | Blocked | Read (admin) | Re-subscribe |
| SUSPENDED | Blocked | Read (admin) | Contact support |
| CANCELLED | Blocked | Read (admin) | Re-subscribe |

---

## Payment Gateway Abstraction

Strategy pattern implementation at `src/lib/subscription/payment-gateway.ts`.

### Supported Gateways

| Gateway | Type | Status |
|---------|------|--------|
| Stripe | International | Scaffold ready |
| SSLCommerz | Bangladesh | Scaffold ready |
| bKash | Mobile banking | Scaffold ready |
| Manual | Bank transfer | Fully implemented |

### Interface

```typescript
interface PaymentGateway {
  createCheckoutSession(request: PaymentCheckoutRequest): Promise<PaymentGatewayResult>;
  verifyWebhook(payload: unknown, signature: string): Promise<boolean>;
  processRefund(transactionId: string, amount: number): Promise<boolean>;
}
```

### Adding a New Gateway

1. Implement the `PaymentGateway` interface
2. Register it: `registerGateway('your-gateway', new YourGateway())`
3. Add the gateway name to the checkout request schema

---

## API Reference

### Store Owner APIs

#### `GET /api/subscriptions/current`
Returns dashboard data for the current store's subscription.

**Auth:** Required (session)  
**Response:**
```json
{
  "subscription": { "status": "ACTIVE", "plan": {...}, "currentPeriodEnd": "..." },
  "usage": { "products": 42, "staff": 3, "orders": 150 },
  "limits": { "maxProducts": 1000, "maxStaff": 10, "maxOrders": 5000 }
}
```

#### `POST /api/subscriptions/upgrade`
Upgrade to a higher plan with payment processing.

**Auth:** Required  
**Body:**
```json
{
  "planId": "cuid",
  "billingCycle": "MONTHLY" | "YEARLY",
  "gateway": "stripe" | "sslcommerz" | "bkash" | "manual",
  "returnUrl": "https://..." // optional
}
```

**Response:** `{ checkoutUrl: "..." }` for redirect gateways, or `{ subscription: {...} }` for instant.

#### `POST /api/subscriptions/downgrade`
Schedule a downgrade at the end of current billing period.

**Body:** `{ "planId": "cuid" }`

#### `GET /api/subscriptions/plans`
List all active, public plans. **No auth required.**

#### `PATCH /api/subscriptions/cancel`
Cancel the current subscription.

**Body:** `{ "immediately": false, "reason": "Too expensive" }`

#### `GET /api/billing/history?page=1&limit=10`
Paginated invoice history for the current store.

---

### Webhook API

#### `POST /api/webhook/payment`
Receives payment gateway webhooks. **No session auth** — secured by signature verification.

**Body:**
```json
{
  "gateway": "stripe",
  "event": "payment_intent.succeeded",
  "transactionId": "pi_xxx",
  "status": "SUCCESS" | "FAILED" | "REFUNDED",
  "amount": 2490,
  "currency": "BDT",
  "signature": "hmac_signature"
}
```

---

### Cron API

#### `POST /api/cron/subscriptions`
Runs all background subscription jobs. Secured by `CRON_SECRET` header.

**Header:** `x-cron-secret: <CRON_SECRET env var>`

**Jobs executed:**
1. Process expired trials → EXPIRED
2. Process expiring subscriptions → notification
3. Process grace period expiry → EXPIRED
4. Send expiry reminders (7d, 3d, 1d)
5. Retry failed payments
6. Process scheduled downgrades
7. Process auto-renewals

**Deployment:** Set up an external cron (e.g., Vercel Cron, GitHub Actions, or crontab) to call this endpoint every hour:
```bash
curl -X POST https://your-app.com/api/cron/subscriptions \
  -H "x-cron-secret: $CRON_SECRET"
```

---

### Superadmin APIs

All superadmin endpoints require `isSuperAdmin: true` on the user record.

#### `GET /api/admin/subscriptions`
List all subscriptions with filtering.

**Query params:** `status`, `search`, `page`, `limit`

#### `POST /api/admin/subscriptions`
Perform admin actions on subscriptions.

**Body (discriminated union):**
```json
// Extend
{ "action": "extend", "subscriptionId": "...", "days": 30, "reason": "..." }

// Suspend
{ "action": "suspend", "subscriptionId": "...", "reason": "..." }

// Reactivate
{ "action": "reactivate", "subscriptionId": "...", "reason": "..." }
```

#### `GET /api/admin/plans` / `POST /api/admin/plans`
List all plans or create a new plan.

#### `GET|PATCH|DELETE /api/admin/plans/[id]`
CRUD operations on individual plans. DELETE is soft-delete (fails if active subscriptions exist).

#### `GET /api/admin/revenue`
Revenue analytics: MRR, ARR, churn rate, status breakdown, monthly trends.

#### `GET /api/admin/subscriptions/export?type=subscriptions|payments`
CSV export of subscription or payment data.

---

## Feature Enforcement

Located at `src/lib/subscription/feature-enforcer.ts`.

### Usage Checks

```typescript
import { canCreateProduct, canAddStaff, canCreateOrder } from '@/lib/subscription';

// Returns { allowed: boolean; current: number; limit: number; message?: string }
const result = await canCreateProduct(storeId);
if (!result.allowed) {
  return NextResponse.json({ error: result.message }, { status: 403 });
}
```

### Middleware Guards

```typescript
import { withSubscriptionCheck, withFeatureGate } from '@/lib/subscription';

// Block access if subscription is expired/suspended
export const GET = withSubscriptionCheck(async (req) => { ... });

// Block if store can't use the feature
export const POST = withFeatureGate('canCreateProduct', async (req) => { ... });
```

---

## Background Jobs

Located at `src/lib/subscription/cron-jobs.ts`. All jobs are idempotent.

| Job | Frequency | Description |
|-----|-----------|-------------|
| `processExpiredTrials` | Hourly | Move ended trials to EXPIRED |
| `processExpiringSubscriptions` | Hourly | Flag subscriptions ending within 7 days |
| `processGracePeriodExpiry` | Hourly | Expire grace periods that have ended |
| `sendExpiryReminders` | Daily | Email reminders at 7d, 3d, 1d before expiry |
| `retryFailedPayments` | Every 6h | Retry PENDING payments (max 3 attempts) |
| `processScheduledDowngrades` | Hourly | Execute downgrades scheduled for current period end |
| `processAutoRenewals` | Hourly | Renew active subscriptions at period end |

---

## Notification System

Located at `src/lib/subscription/notification-service.ts`.

### Channels

| Channel | Implementation |
|---------|---------------|
| In-App | Database notification record |
| Email | Resend API integration |
| SMS | Placeholder (plug in Twilio/MessageBird) |

### Events

- `notifyExpiryWarning` — 7d, 3d, 1d before expiry
- `notifyGracePeriod` — Grace period started
- `notifyPaymentSuccess` / `notifyPaymentFailure` — Payment outcomes
- `notifySubscriptionExpired` — Subscription expired
- `notifySubscriptionSuspended` — Admin suspended

---

## UI Components

### Store Owner (`src/components/subscription/`)

| Component | Description |
|-----------|-------------|
| `subscription-banner.tsx` | Status display, usage meters, warnings |
| `plan-selector.tsx` | Plan cards with billing toggle, upgrade flow |
| `billing-history.tsx` | Paginated invoice table |
| `cancel-dialog.tsx` | Cancellation with reason and immediate option |

### Superadmin (`src/components/subscription/admin/`)

| Component | Description |
|-----------|-------------|
| `revenue-overview.tsx` | MRR/ARR, churn, status breakdown, bar chart |
| `subscriptions-table.tsx` | Filterable table with admin actions |
| `plan-management.tsx` | Full CRUD for subscription plans |

### Pages

| Route | Description |
|-------|-------------|
| `/dashboard/subscriptions` | Store owner subscription management |
| `/dashboard/admin/subscriptions` | Superadmin dashboard (tabs: overview, subscriptions, plans) |

---

## Environment Variables

Add these to `.env.local`:

```bash
# Required for cron endpoint security
CRON_SECRET="your-random-secret-32-chars"

# Payment gateways (add as needed)
STRIPE_SECRET_KEY="sk_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
SSLCOMMERZ_STORE_ID="..."
SSLCOMMERZ_STORE_PASSWORD="..."
BKASH_APP_KEY="..."
BKASH_APP_SECRET="..."
```

---

## Deployment Checklist

- [ ] Run `npx prisma migrate dev` to create subscription tables
- [ ] Run seed to populate default plans: `npx prisma db seed`
- [ ] Set `CRON_SECRET` environment variable
- [ ] Configure payment gateway credentials
- [ ] Set up cron job to hit `/api/cron/subscriptions` hourly
- [ ] Configure webhook URLs in payment gateway dashboards
- [ ] Verify superadmin user has `isSuperAdmin: true`
- [ ] Add `/dashboard/admin/subscriptions/:path*` to `middleware.ts` matcher if not already covered

---

## File Index

```
src/lib/subscription/
├── index.ts              # Barrel exports
├── types.ts              # TypeScript interfaces
├── state-machine.ts      # Transition logic, access control
├── feature-enforcer.ts   # Usage limits, feature gates
├── payment-gateway.ts    # Strategy pattern for payments
├── billing-service.ts    # Core business logic (upgrade, cancel, etc.)
├── notification-service.ts  # Multi-channel notifications
├── cron-jobs.ts          # Background job definitions
├── middleware.ts         # Subscription-aware route guards
└── analytics.ts          # Revenue analytics, export

src/app/api/
├── subscriptions/
│   ├── current/route.ts
│   ├── upgrade/route.ts
│   ├── downgrade/route.ts
│   ├── plans/route.ts
│   └── cancel/route.ts
├── billing/history/route.ts
├── webhook/payment/route.ts
├── cron/subscriptions/route.ts
└── admin/
    ├── subscriptions/route.ts
    ├── subscriptions/export/route.ts
    ├── plans/route.ts
    ├── plans/[id]/route.ts
    └── revenue/route.ts

src/components/subscription/
├── subscription-banner.tsx
├── plan-selector.tsx
├── billing-history.tsx
├── cancel-dialog.tsx
└── admin/
    ├── revenue-overview.tsx
    ├── subscriptions-table.tsx
    └── plan-management.tsx

src/app/dashboard/
├── subscriptions/page.tsx       # Store owner page
└── admin/subscriptions/page.tsx # Superadmin page
```
