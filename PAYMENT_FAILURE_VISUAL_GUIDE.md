# What Happens When Payment Fails - Visual Summary

## Quick Answer

**If a store owner pays 1 month and doesn't pay after:**

```
Month 1: Fully Operational ✅
Day 30: Payment due
  ↓
Payment FAILS ❌
  ↓
Days 31-37: GRACE PERIOD ⏳
  • Store in READ-ONLY mode
  • Can view products/orders BUT cannot create/edit
  • Automatic retry attempts happen 3 times
  • Owner gets urgent notifications
  • Owner has chance to fix payment method
  ↓
Day 37: Grace expires
  ↓
Day 38+: EXPIRED 🔴
  • Store LOCKED indefinitely
  • Still READ-ONLY but NO auto-retries
  • Stays locked until owner pays manually
  ↓
If payment still not made after ~60 days:
  ↓
SUSPENDED 🚫
  • Complete access denied
  • Store fully blocked
  • Must contact support
```

---

## Status Comparison

### 1️⃣ ACTIVE (Days 1-30)
**Owner's Store**: ✅ **FULLY WORKING**

```
Dashboard view:
┌─────────────────────────────────────┐
│ 🟢 Store Active                     │
│ Pro Plan - $99/month                │
│                                     │
│ Features Available:                 │
│ ✅ Create products                  │
│ ✅ Create orders                    │
│ ✅ View analytics                   │
│ ✅ Manage staff                     │
│ ✅ Upload inventory                 │
│                                     │
│ Next billing: April 4               │
└─────────────────────────────────────┘

All buttons work:
[Create Product] [New Order] [Settings] [Staff]
```

**Store Customers Can**:
- Browse products
- Place orders
- Checkout with payment
- View order history
- Leave reviews

---

### 2️⃣ GRACE_PERIOD (Days 31-37)
**Owner's Store**: � **FULL ACCESS** (With Payment Reminder)

```
Dashboard view:
┌─────────────────────────────────────┐
│ ⚠️  GRACE PERIOD - PAY NOW!         │
│ Pro Plan - $99/month                │
│ Days remaining: 5                   │
│                                     │
│ Features Available:                 │
│ ✅ View products                    │
│ ❌ Create products (LOCKED)         │
│ ✅ View orders                      │
│ ❌ Accept orders (LOCKED)           │
│ ✅ View analytics                   │
│ ❌ Manage staff (LOCKED)            │
│                                     │
│ [Update Payment Method] ← RED BUTTON│
│ [Upgrade Plan]                      │
└─────────────────────────────────────┘

All buttons work normally:
[Create Product ✓] [New Order ✓] [Settings ✓] [Staff ✓]

Popup reminder shows after login:
"⚠️ Payment Due - Grace Period Active"
```

**Store Customers See**:
- Store appears "Under Maintenance"
- Cannot place new orders
- Existing orders still visible
- Cannot proceed to checkout

**Behind the scenes**:
- Automatic retry attempts: 1st at hour 1, 2nd at hour 6, 3rd at day 1
- Owner gets emails: Day 30, Day 32, Day 35 (URGENT)
- System waiting for payment method to be fixed

---

### 3️⃣ EXPIRED (Day 37+)
**Owner's Store**: 🔴 **PERMANENTLY LOCKED** (UNTIL PAID)

```
Dashboard view:
┌─────────────────────────────────────┐
│ 🔴 SUBSCRIPTION EXPIRED             │
│ Pro Plan - $99/month                │
│                                     │
│ Your store is locked. No write      │
│ operations allowed.                 │
│                                     │
│ Features Available:                 │
│ ✅ View products                    │
│ ❌ Create/Edit products (LOCKED)    │
│ ✅ View orders                      │
│ ❌ Accept orders (LOCKED)           │
│ ✅ View analytics                   │
│ ❌ Change settings (LOCKED)         │
│                                     │
│ [Renew Subscription] ← BIG BUTTON   │
│ [Contact Support]                   │
│ [View Payment History]              │
└─────────────────────────────────────┘

All action buttons disabled:
[Create Product ✗] [New Order ✗] [Settings ✗] [Staff ✗]
```

**Store Customers See**:
- Store appears "Closed"
- Cannot view products (if very strict)
- Cannot place orders at all
- Payment gateway disconnected

**Behind the scenes**:
- NO automatic retry attempts
- Store locked indefinitely (until owner pays)
- Data preserved (nothing deleted)
- Read-only access allowed

---

### 4️⃣ SUSPENDED (Day 60+ or admin action)
**Owner's Store**: 🚫 **COMPLETELY BLOCKED**

```
Dashboard view:
┌─────────────────────────────────────┐
│ 🚫 STORE SUSPENDED                  │
│                                     │
│ Your store has been suspended.      │
│ Please contact support for help.    │
│                                     │
│ Reason: Unpaid subscription (60+d)  │
│ Suspended on: April 20, 2026        │
│                                     │
│ [Contact Support] ← ONLY BUTTON     │
└─────────────────────────────────────┘

No access to anything - even viewing is blocked
```

**Store Customers See**:
- 404 - Store not found
- Cannot access store at all

---

## What Customers Lose Access To

### When Store Enters GRACE_PERIOD (Days 31-37)

```
Before (Works):          After (Blocked):
✅ Browse products       ❌ Browse blocked during checkout
✅ Add to cart           ✅ Can browse (read-only)
✅ Checkout              ❌ CANNOT CHECKOUT
✅ Pay                   ❌ Payment blocked
✅ Complete order        ❌ CANNOT COMPLETE ORDER
✅ View past orders      ✅ Can view (read-only)
✅ Track shipment        ✅ Can track (read-only)
✅ Leave review          ❌ Reviews blocked
```

**Business Impact**: Lost sales during grace period

### When Store EXPIRES (Day 37+)

```
All write operations blocked:
❌ Browse products (may be blocked)
❌ Add to cart
❌ Checkout
❌ Pay
❌ Place order
❌ Leave review
❌ Even contact store (may be blocked)

Only read-only possible:
✅ View old orders (if allowed)
✅ View past analytics (if allowed)
```

**Business Impact**: Complete shutdown of sales

---

## Email Notifications Timeline

```
Day 28: "5 Days Until Expiration"
┌──────────────────────────────────────┐
│ Subject: Your subscription expires    │
│ in 5 days                            │
│                                      │
│ Hi Store Owner,                      │
│                                      │
│ Your subscription expires on April 3 │
│ Make sure your payment method is     │
│ updated to avoid interruption.       │
│                                      │
│ Current Plan: Pro ($99/month)        │
│ Expires: April 3, 2026               │
│                                      │
│ [Update Payment] [Upgrade]           │
└──────────────────────────────────────┘

Day 30: "Expires TODAY"
┌──────────────────────────────────────┐
│ Subject: ⏰ Your subscription        │
│ expires TODAY                        │
│                                      │
│ Your store access expires TODAY.     │
│ Update your payment method now!      │
│                                      │
│ Expires: TODAY at 11:59 PM           │
│                                      │
│ [Update Payment NOW] [Upgrade]       │
└──────────────────────────────────────┘

Day 30 (If payment fails): "⚠️ Payment Failed"
┌──────────────────────────────────────┐
│ Subject: ⚠️ Payment Failed -         │
│ Store Limited to Read-Only           │
│                                      │
│ Your payment failed. We're retrying  │
│ automatically 3 more times.          │
│                                      │
│ You have 7 days to fix this.         │
│ Grace Period: 7 days remaining       │
│ Payment Attempts: 3 auto-retries     │
│                                      │
│ [Update Payment] [Upgrade]           │
│ [Contact Support]                    │
└──────────────────────────────────────┘

Day 35: "URGENT: Last Chance"
┌──────────────────────────────────────┐
│ Subject: 🚨 URGENT: Your store      │
│ will be locked in 2 DAYS             │
│                                      │
│ Your payment is still outstanding.   │
│ Your store will be completely        │
│ locked in 2 days.                    │
│                                      │
│ Grace Period: 2 days remaining       │
│                                      │
│ [Update Payment IMMEDIATELY]         │
│ [Choose Different Plan]              │
│ [Contact Support URGENTLY]           │
└──────────────────────────────────────┘

Day 37: "Store Locked"
┌──────────────────────────────────────┐
│ Subject: 🔴 Your Store is          │
│ Now Locked                           │
│                                      │
│ Your store is now in read-only mode. │
│ You can view data but cannot operate │
│ your store.                          │
│                                      │
│ To restore access:                   │
│ 1. Update payment & renew            │
│ 2. Choose different plan             │
│ 3. Contact support                   │
│                                      │
│ [Renew Subscription]                 │
│ [Upgrade Plan]                       │
│ [Contact Support]                    │
└──────────────────────────────────────┘
```

---

## Real-World Example Scenarios

### Scenario 1: Happy Path (Payment Succeeds)
```
Feb 18: Owner signs up for Pro plan
        (14-day FREE trial)
        ✅ Store fully operational

Mar 4:  Trial converts to ACTIVE subscription
        • Status: ACTIVE
        • First charge: $99
        • Payment: SUCCESS ✅
        ✅ Store fully operational

Apr 4:  Next billing day
        • Auto-renewal triggered
        • System charges card: $99
        • Payment: SUCCESS ✅
        • Status: ACTIVE (renewed)
        ✅ Store fully operational

May 4:  Auto-renewal continues
        • New month starts
        ✅ Store fully operational

Result: Owner operating store uninterrupted for 2+ months
```

### Scenario 2: Payment Failure → Grace Period → Recovery
```
Feb 18: Owner signs up for Pro plan
        ✅ All good

Apr 4:  Next billing day
        • System charges card: $99
        • Payment FAILS ❌ (card expired)
        • Status: GRACE_PERIOD
        • Grace ends: Apr 11 (7 days)
        • Retries scheduled: 3
        ⏳ Store enters read-only mode
        
Day 1 (Apr 4): Email sent
        "Payment failed - we're retrying"

Day 2 (Apr 5): Owner sees notification on dashboard
        Updates card with better method

Apr 5 (12:30 AM): Auto-retry #1
        • System charges card: $99
        • Payment: SUCCESS ✅
        • Status: ACTIVE (restored!)
        • New period: Apr 5 - May 5
        ✅ Store back to fully operational

Result: 12-hour downtime in read-only mode
        Owner regains full access within 24 hours
```

### Scenario 3: Worst Case (Non-payment → Expiration → Suspension)
```
Feb 18: Owner signs up
        ✅ Store operational

Mar 4:  Trial converts
        ✅ Store operational

Apr 4:  Billing day
        • System charges: $99
        • Payment FAILS ❌ (insufficient funds)
        • Status: GRACE_PERIOD
        • Grace ends: Apr 11
        ⏳ Read-only mode

Apr 4-11: Retry attempts (3x) - ALL FAIL ❌
        • Owner busy, doesn't update card
        • Owner gets emails but ignores
        • Auto-retries exhausted

Apr 11: Grace period expires
        • Status: EXPIRED 🔴
        • Store: PERMANENTLY READ-ONLY
        🔴 Locked until manually paid

Apr 11-May 11: Store closed for entire month
        • Can't accept orders
        • Can't add products
        • Customers see "closed" sign
        • Lost revenue: ~$2,000 in orders

May 11: Owner finally notices
        • Updates payment method
        • Makes payment: $99 + late fee ($20)
        • Status: ACTIVE (restored)
        ✅ Store back online (37 days later!)

May 12-June 12: New billing month
        ✅ Store operational

Result: 37 days downtime
        Lost sales, late fees, reputation damage
        Could have been prevented with 1 email click
```

### Scenario 4: Complete Blocks (Suspension)
```
Apr 4:  Payment fails
        Status: GRACE_PERIOD

Apr 11: Grace expires
        Status: EXPIRED

Apr 11-June 10: Owner ignores emails (~60 days)
        Store remains locked
        Status: EXPIRED

June 10: Admin system auto-suspends for policy
        • Status: SUSPENDED
        🚫 Complete blocks

Owner can no longer:
        ❌ Access dashboard
        ❌ View orders
        ❌ View products
        ❌ Even read data

Owner must:
        • Contact support
        • Pay overdue amount
        • Pay late fees
        • Negotiate reactivation
        2-3 business days to restore

Result: Complete outage + support paperwork
```

---

## Owner Recovery Actions at Each Stage

### During GRACE_PERIOD (Days 31-37)
```
Fastest recovery: Update payment method (5 minutes)

Steps:
1. Go to Billing Settings
2. Add or update credit card
3. Click "Retry Payment Now"
4. Payment processes
5. Status: ACTIVE (immediate)

Cost: $99 (normal billing)
Downtime: ~1 minute after retry
Data loss: None

Alternative: Upgrade to higher plan
- Choose Enterprise ($299/month)
- Pro-rated amount charged
- New plan active immediately
- Higher status = no payment issues
```

### During EXPIRED (Day 37+, Indefinite)
```
Must manually renew (auto-retries stopped)

Steps:
1. Click "Renew Subscription" button
2. Confirm plan and payment method
3. Payment charged: $99 (+ any late fees)
4. Status: ACTIVE (restored)
5. New billing period starts

Cost: $99-120 (depending on late fees)
Downtime: ~1-5 minutes after payment
Data loss: None

Alternative: Downgrade to lower plan
- Choose Basic ($49/month) if budget constraint
- Payment charged: $49
- Reduced features but store operational
- Re-upgrade later when finances recover

Note: If unpaid >30 days, may include late fees
```

### During SUSPENDED (Day 60+, Admin Action)
```
Must contact support (automatic recovery impossible)

Steps:
1. Email support@stormcom.com with:
   - Store name
   - Owner email
   - Payment issue explanation
   - Payment method (new or updated)
2. Support team reviews
3. If approved:
   - Charges payment
   - Manually reactivates store
   - Sends confirmation email
4. Status: ACTIVE

Cost: $99-150 (depending on fees/negotiation)
Downtime: 24-48 hours (support review time)
Data loss: None (data archived but recoverable)

Timeline: Support response is 24-48 hours
          Not immediate restoration
```

---

## Key Takeaway for Store Owners

```
┌────────────────────────────────────────────┐
│ PAYMENT FAILURE IMPACT LEVELS              │
├────────────────────────────────────────────┤
│  Days 1-30: ACTIVE          ✅ No impact   │
│  Days 31-37: GRACE_PERIOD  ⏳ Limited      │
│  Days 37+: EXPIRED         🔴 Severe       │
│  Days 60+: SUSPENDED       🚫 Complete     │
└────────────────────────────────────────────┘

Best practice:
→ Update payment method 1-2 days BEFORE billing
→ Respond immediately to payment failure emails
→ Never ignore grace period warnings
→ Contact support if genuine issue exists

Result:
✅ No downtime
✅ Continuous sales
✅ Happy customers
✅ Reputation maintained
```

---

**Duration Summary**:
- ✅ **ACTIVE** (Full): Days 1-30 (one month)
- ⏳ **GRACE PERIOD** (Read-only): Days 31-37 (7 days)
- 🔴 **EXPIRED** (Locked): Days 37+ indefinite (until paid)
- 🚫 **SUSPENDED** (Blocked): Days 60+ (admin action or auto)

**Every day of non-payment costs the store lost revenue, customer disappointment, and reputation damage.**
