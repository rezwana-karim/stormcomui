# Subscription Payment Failure Flow & Store Owner Impact

## Summary: What Happens When Payment Fails

When a store owner's subscription payment is due and they don't pay, the store goes through a **graceful degradation process**:

1. **Month 1**: Store fully operational ✅
2. **Month 2 (Payment Due)**: Payment attempt fails
   - Grace period starts (read-only mode during retry attempts)
3. **Grace Period** (7-14 days): Retry attempts continue
   - Store is in "read-only" mode
   - Owner can view everything but cannot create/edit
   - Notifications sent to owner
4. **After Grace Period**: EXPIRED status
   - Complete read-only mode (store locked down)
   - No new orders, products, or configurations allowed
5. **Final Stage**: SUSPENDED (if too long or admin action)
   - Fully blocked - no access at all

---

## Detailed Timeline & Store Owner Impact

### Phase 1: Active Subscription (Days 1-30)
**Status**: `ACTIVE` ✅  
**Store Access**: FULL - Everything works

```
Owner Actions Available:
✅ Create products
✅ Create orders
✅ View analytics
✅ Manage staff
✅ Process payments
✅ Upload inventory
✅ Customize store
```

**Behind the scenes:**
- `nextPaymentAt` is set to day 30
- Background job watches this date
- Owner receives email reminders at day 25, day 28, day 30

---

### Phase 2: Payment Due (Day 30)
**Timeline**: Subscription ends, payment is due  
**Background Job**: `processAutoRenewals()` triggers

```typescript
// System attempts to charge the owner's payment method
const result = await paymentGateway.charge({
  amount: subscription.currentPrice,
  gateway: subscription.paymentGateway,
  // ...
});
```

**Possible Outcomes:**

#### 2A: Payment Succeeds ✅
```
Day 30: Payment successful
↓
Status → ACTIVE (renewed)
currentPeriodEnd → Day 60
nextPaymentAt → Day 60
Owner continues normally
```

#### 2B: Payment Fails ❌
```
Day 30: Payment declined (card expired, insufficient funds, etc.)
↓
Status → GRACE_PERIOD
graceEndsAt → Day 37 (7 days for most plans)
failedPaymentCount → 1
Automatic retry scheduled
```

---

### Phase 3: Grace Period (Days 31-37)
**Status**: `GRACE_PERIOD` ⏳  
**Store Access**: **READ-ONLY** 🔒 (semi-blocked)

```
Owner Can:
✅ View products
✅ View orders
✅ View customers
✅ View analytics
✅ View invoices
✅ Manage staff (but limited)

Owner CANNOT:
❌ Create NEW products
❌ Create NEW orders
❌ Modify product pricing
❌ Add users
❌ Change settings
❌ Upload files (storage disabled)
```

**Middleware Enforcement** (`subscription/middleware.ts`):
```typescript
if (subscription.status === 'GRACE_PERIOD') {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)) {
    return NextResponse.json(
      { error: 'Subscription expired. Store is in read-only mode.' },
      { status: 402 }
    );
  }
}
```

**What Owner Sees**:
- Red banner at top of dashboard
- "Store in Read-Only Mode - Payment Due"
- All create/edit buttons disabled
- Cannot accept new orders
- Existing orders visible but not editable

**Automatic Retry Attempts** (`retryFailedPayments()`):
```
Attempt 1: 30 minutes after failure
Attempt 2: 6 hours after first attempt
Attempt 3: 24 hours after second attempt
```

**Notifications Sent**:
- Day 30: "Payment failed - retrying"
- Day 32: "Still attempting to charge payment method"
- Day 35: "Last chance: update payment method or store will be locked"

---

### Phase 4: Grace Period Expires (Day 37)
**If Payment Still Failed**:
```
Day 37: graceEndsAt reached
↓
processGracePeriodExpiry() process
↓
Status → EXPIRED
```

**At this point:**
- Automatic retry attempts STOP
- Grace period ends
- Subscription moves to permanent read-only

---

### Phase 5: Expired Status (Day 37+)
**Status**: `EXPIRED` 🔴  
**Store Access**: **READ-ONLY** (permanent until paid)

```
Owner Can:
✅ View products
✅ View orders
✅ View customers
✅ View analytics
✅ View invoices

Owner CANNOT:
❌ Create/edit/delete anything
❌ Accept any new orders
❌ Process payments
❌ Manage users
❌ Change settings
❌ Upload files
```

**Key Difference from Grace Period:**
- No automatic retry attempts
- No "this is temporary" message
- Must manually update payment method and renew subscription

**API Behavior**:
```typescript
// Any write operation returns:
{
  "error": "Subscription expired. Store is in read-only mode. Renew to regain full access.",
  "code": "SUBSCRIPTION_EXPIRED",
  "status": 402
}
```

**Owner's Options**:
1. **Pay now** → Status returns to ACTIVE immediately
   - All write operations restored
   - New grace period starts on next billing date

2. **Upgrade plan** → Extends subscription + restores access
   - Charged pro-rated amount
   - No loss of data

3. **Continue reading** → Store remains locked indefinitely
   - Can view all historical data
   - Cannot operate store at all

---

### Phase 6: Suspended Status (Days 60+, Admin Action)
**Status**: `SUSPENDED` 🚫  
**Store Access**: **FULLY BLOCKED**

**Who triggers this:**
- Admin manually suspends for policy violations
- System auto-suspends after 60 days of non-payment (optional)
- Manual suspension if requested by owner

```
Owner Can:
❌ Access store dashboard
❌ View products
❌ View orders
❌ View anything

Store is completely locked down.
```

**Error Message**:
```json
{
  "error": "Store is suspended. Contact support for assistance.",
  "code": "STORE_SUSPENDED",
  "status": 403
}
```

**How to recover:**
- Contact support
- Make payment + negotiate
- Admin manually reactivates

---

## Visual Timeline

```
Month 1: Fully Operational ✅
Days 1-30: Status = ACTIVE
  • Store works normally
  • All features available
  • No restrictions

Day 30: Payment Due 💳
  • System attempts charge
  • If fails → enters grace period

Days 31-37: Grace Period ⏳
Status = GRACE_PERIOD
  • Store in read-only mode
  • Automatic retry attempts: 3
  • Notifications sent
  • Owner has 7 days to fix

Day 37: Grace Expires ⏰
  • If still unpaid → EXPIRED status
  • Automatic retries STOP

Days 38+: Permanent Read-Only 🔴
Status = EXPIRED
  • Store locked indefinitely
  • Only manual payment can restore
  • No automatic retries
  • All write operations blocked

Days 60+: Suspended 🚫
Status = SUSPENDED (optional, admin action)
  • Complete access denial
  • Even read access blocked
  • Must contact support to recover
```

---

## What Owner Receives at Each Stage

### Notification Types

#### Day 28: Early Warning (5 days before)
```
Subject: Your StormCom subscription expires in 5 days

Your subscription expires on March 2, 2026. Make sure your payment 
method is updated to avoid any service interruption.

Current Plan: Pro - Monthly ($99/month)
Expires: March 2, 2026 at 11:59 PM

→ Update Payment Method
→ Upgrade Plan
```

#### Day 30: Final Reminder (0 days)
```
Subject: Your StormCom subscription expires TODAY

Your subscription expires TODAY. Your store will enter read-only mode 
if payment fails.

→ Update Payment Method Now
```

#### Day 30 (if fails): Payment Failed
```
Subject: ⚠️ Payment Failed - Your Store Access is Limited

Your payment failed. We're retrying automatically. You can also:
1. Update your payment method
2. Contact support

Grace Period: 7 days remaining
Payment Attempts: 3 automatic retries scheduled
```

#### Day 35: Last Chance
```
Subject: ⚠️ URGENT: Update Payment or Store Will Be Locked

Your store will be completely locked in 2 days if payment is not made.

→ Update Payment Method IMMEDIATELY
→ Choose Different Plan
→ Contact Support
```

#### Day 37: Expired
```
Subject: 🔴 Your Store is Now Locked

Your store is now in read-only mode. You can view data but cannot 
operate your store.

To restore full access:
1. Update payment method and renew subscription
2. Contact support for assistance

→ Renew Subscription
```

---

## Database State Changes

### Subscription Table: Payment Success Path

```
Day 1: Initial Signup
{
  status: 'TRIAL',
  trialEndsAt: '2026-02-18',
  currentPeriodStart: null,
  currentPeriodEnd: null,
  nextPaymentAt: '2026-02-18',
  graceEndsAt: null,
  failedPaymentCount: 0
}

Day 14: Trial Converts
{
  status: 'ACTIVE',
  currentPeriodStart: '2026-03-04',
  currentPeriodEnd: '2026-04-04',
  nextPaymentAt: '2026-04-04',
  graceEndsAt: null,
  failedPaymentCount: 0
}

Day 35: Auto-Renewal Success
{
  status: 'ACTIVE',
  currentPeriodStart: '2026-04-04',
  currentPeriodEnd: '2026-05-04',
  nextPaymentAt: '2026-05-04',
  graceEndsAt: null,
  failedPaymentCount: 0
}
```

### Subscription Table: Payment Failure Path

```
Day 30: Payment Due - Initial Failure
{
  status: 'GRACE_PERIOD',
  nextPaymentAt: '2026-04-04',
  graceEndsAt: '2026-04-11',  ← 7 days grace
  currentPeriodEnd: '2026-04-04',
  failedPaymentCount: 1,
  failedPaymentReasons: ['Card declined']
}

Day 37: Grace Period Expires - Still No Payment
{
  status: 'EXPIRED',
  nextPaymentAt: '2026-04-04',
  graceEndsAt: null,
  failedPaymentCount: 3,  ← All retries exhausted
  failedPaymentReasons: ['Card declined', 'Card expired', 'Insufficient funds']
}

Day 37+: Owner Makes Payment
{
  status: 'ACTIVE',  ← Restored!
  currentPeriodStart: '2026-04-11',  ← Restarts from payment date
  currentPeriodEnd: '2026-05-11',    ← Fresh month
  nextPaymentAt: '2026-05-11',
  graceEndsAt: null,
  failedPaymentCount: 0
}
```

---

## Store Data Status During Failure

### What's NOT Deleted:
✅ All products permanently saved  
✅ All orders permanently saved  
✅ All customers permanently saved  
✅ All analytics data retained  
✅ All staff records retained  
✅ All store configurations saved  

**NO DATA LOSS** - Everything is preserved, just not accessible for modification.

### What's Blocked:

**Write Operations (POST, PUT, PATCH, DELETE):**
```
❌ POST /api/products (cannot create)
❌ PUT /api/products/{id} (cannot edit)
❌ DELETE /api/products/{id} (cannot delete)
❌ POST /api/orders (cannot accept orders)
❌ PUT /api/settings (cannot change settings)
❌ POST /api/staff (cannot add users)
```

**Read Operations (GET):**
```
✅ GET /api/products (can view)
✅ GET /api/orders (can view)
✅ GET /api/customers (can view)
✅ GET /api/analytics (can view)
```

---

## Grace Period Retry Algorithm

### Retry Schedule

```typescript
// Exponential backoff
Attempt 1: Immediately at day 30
  ↓ (if fails)
Attempt 2: 1 hour later
  ↓ (if fails)
Attempt 3: 6 hours later
  ↓ (if fails)
Attempt 4: 24 hours later (day 31)
  ↓ (max retries reached)
Status → EXPIRED (day 37)
```

### Retry Logic

```typescript
export async function retryFailedPayments() {
  const failedPayments = await prisma.subPayment.findMany({
    where: {
      status: 'FAILED',
      retryCount: { lt: 3 },  // Max 3 retries
      nextRetryAt: { lte: now }
    }
  });

  for (const payment of failedPayments) {
    try {
      const result = await paymentGateway.charge(payment);
      
      if (result.status === 'success') {
        // Payment succeeded - restore ACTIVE status
        await prisma.subscription.update({
          where: { id: payment.subscriptionId },
          data: {
            status: 'ACTIVE',
            currentPeriodStart: now,
            currentPeriodEnd: calculateBillingPeriodEnd(now),
            failedPaymentCount: 0
          }
        });
      } else {
        // Retry failed - schedule next attempt
        const nextRetry = new Date(now.getTime() + getRetryDelay(payment.retryCount));
        await prisma.subPayment.update({
          where: { id: payment.id },
          data: {
            retryCount: { increment: 1 },
            nextRetryAt: nextRetry
          }
        });
      }
    } catch (error) {
      console.error('Retry error:', error);
    }
  }
}
```

---

## Recovery Options for Store Owner

### Option 1: Update Payment Method (Simplest)
```
Timeline: Immediate
Cost: $99 (for Pro Monthly)
Result: Charge applied immediately
Status: Restored to ACTIVE (same day)
Data Loss: None
Downtime: 0 minutes
```

**Steps:**
1. Go to Subscriptions → Billing
2. Update debit/credit card
3. Click "Retry Payment"
4. Store restored in seconds

### Option 2: Upgrade Plan
```
Timeline: Immediate
Cost: Pro-rated difference
Result: New plan active immediately
Status: Restored to ACTIVE
Data Loss: None
Features: Enhanced from new plan
```

**Example:**
- Was on: Pro ($99/month)
- Monthly remaining: $80
- Upgrades to: Enterprise ($299/month)
- Charged: $219 ($299 - $80 credit)
- New plan active immediately

### Option 3: Downgrade Plan (To Reduce Cost)
```
Timeline: At next renewal
Cost: Lower price
Result: Downgrade applies on next billing date
Status: Stays active
Data Loss: May lose features if downgrading too far
```

**Example:**
- On Pro ($99/month)
- Downgrades to: Basic ($49/month)
- Savings: $50/month
- Takes effect: Next billing cycle

### Option 4: Contact Support (Last Resort)
```
Timeline: 24-48 hours
Cost: Negotiable
Result: Admin may extend grace period or apply credit
Status: Manually restored by support team
Data Loss: Possible if unresponsive
```

**When to use:**
- Payment method is outdated internationally
- Genuine hardship (job loss, emergency)
- Billing dispute
- System error

---

## Consequences for Store Owner

### Financial
- **Grace Period**: No additional charges (just retries)
- **After Expiration**: Late fees may apply (if configured)
- **Overdue Debt**: Accumulates daily
- **Collection**: After 90 days, may go to collections

### Operational
| Period | Impact | Loss |
|--------|---------|------|
| Days 1-30 | None | $0 |
| Days 31-37 | Reduced (read-only) | Lost sales (~estimated) |
| Days 38+ | Severely limited | Lost sales + reputation |
| Days 60+ | Completely blocked | Everything |

### Reputation
- Customers **cannot place orders** during grace period
- Customers see "Store Under Maintenance" message
- Search visibility may decrease
- Reviews/ratings frozen

### Data & Access
- **Grace Period (7 days)**: Data accessible for viewing only
- **After Expiration**: Locked indefinitely (until paid)
- **After 90 days**: May be archived/deleted (configurable)

---

## Owner Dashboard Indicators

### What Owner Sees During Different Statuses

#### ACTIVE Status
```
✅ Green checkmark next to store name
✅ "Subscription Active" badge
✅ "Next billing: April 4, 2026"
✅ All features available
✅ Full sync with payment processor
```

#### GRACE_PERIOD Status
```
⚠️ Yellow warning banner
⚠️ "Grace Period: 5 days remaining"
⚠️ "Store in read-only mode"
⚠️ "Payment processing failed - retrying automatically"
⚠️ "Create/edit buttons disabled"
→ "Update Payment Method" CTA (primary button)
```

#### EXPIRED Status
```
🔴 Red alert banner (prominent)
🔴 "Subscription Expired - Read-Only Mode"
🔴 "Last payment attempt: April 4, 2026"
❌ "Create/edit buttons disabled"
→ "Renew Subscription" CTA (large button)
→ "Contact Support" secondary button
```

#### SUSPENDED Status
```
🚫 Complete access denied
🚫 "Store Suspended - Contact Support"
❌ Cannot access dashboard at all
→ "Contact Support" (only available action)
```

---

## Preventing Payment Failures

### Best Practices for Store Owners

1. **Update Payment Methods Regularly**
   - Don't let cards expire
   - Update after moving banks
   - Test cards annually

2. **Enable Notifications**
   - Get email alerts 5 days before
   - Get SMS if possible
   - Add backup email address

3. **Multiple Payment Methods**
   - Add backup credit card
   - Use ACH/Direct Debit (most reliable)
   - Rotate payment methods

4. **Sufficient Funds**
   - Keep account balance sufficient
   - Avoid living paycheck to paycheck
   - Plan for billing date

5. **Review Billing Regularly**
   - Check invoices monthly
   - Confirm charges are correct
   - Report disputes immediately

---

## Summary Table

| Status | Duration | Store Access | Write Operations | Auto-Retry | Can Recover |
|--------|----------|--------------|------------------|-----------|------------|
| TRIAL | 7-30 days | Full ✅ | Yes ✅ | N/A | Yes (upgrade) |
| ACTIVE | 30-365 days | Full ✅ | Yes ✅ | N/A | N/A (ongoing) |
| GRACE_PERIOD | 7-14 days | Read-only 🔒 | No ❌ | Yes (3x) | Yes (update card) |
| EXPIRED | Until paid | Read-only 🔒 | No ❌ | No ❌ | Yes (payment) |
| SUSPENDED | Until admin | Blocked 🚫 | No ❌ | No ❌ | Contact support |

---

## System Code References

### Key Files
- `src/lib/subscription/cron-jobs.ts` - Automated processes
- `src/lib/subscription/middleware.ts` - Access enforcement
- `src/lib/subscription/state-machine.ts` - Status transitions
- `src/lib/subscription/billing-service.ts` - Payment calculations
- `src/lib/subscription/notification-service.ts` - Email alerts

### API Endpoints
```
POST /api/subscription/upgrade - Change plans
POST /api/subscription/renew - Manual renewal
POST /api/subscription/cancel - Cancel subscription
GET /api/subscription/status - Check status
POST /api/payment/webhook - Payment notifications
```

---

**Last Updated:** February 18, 2026
