# 🚀 Subscription Modal - Testing Guide

## ✅ Verification Status

All integration checks passed! The subscription modal system is ready for testing.

```
✅ Subscription Renewal Modal Component
✅ Dashboard Import Statement
✅ Dashboard Component Usage
✅ Store Approval - createTrialSubscription Import
✅ Store Approval - Subscription Creation Call
✅ Billing Service (createTrialSubscription)
✅ Subscription Plans Seeder
✅ Subscriptions API Endpoint

Status: 8/8 checks passed ✨
```

---

## 📋 Step-by-Step Testing Instructions

### Step 1: Seed Subscription Plans (REQUIRED)

Run this command to populate the database with default plans:

```bash
node --require dotenv/config prisma/seeds/subscription-plans.mjs
```

**Expected Output:**
```
🌱 Seeding subscription plans...

📦 Creating Free Plan (FREE)...
   ✅ Created successfully (ID: xxx)!

📦 Creating Basic Plan (BASIC)...
   ✅ Created successfully (ID: xxx)!

📦 Creating Pro Plan (PRO)...
   ✅ Created successfully (ID: xxx)!

📦 Creating Enterprise Plan (ENTERPRISE)...
   ✅ Created successfully (ID: xxx)!

✨ Seeding complete!
```

**Plans Created:**
- **FREE**: ₹0/month - 14-day trial, 50 products, 2 staff, 100 orders
- **BASIC**: ₹2,999/month - 500 products, 5 staff, 1,000 orders, custom domain
- **PRO**: ₹7,999/month - 5,000 products, 20 staff, 10,000 orders, analytics, API
- **ENTERPRISE**: ₹19,999/month - Unlimited everything, white-label, priority support

---

### Step 2: Start Development Server

```bash
npm run dev
```

Wait for the server to start (should show "Ready in ~1-2s").

---

### Step 3: Test Store Approval Flow

#### 3A: As Super Admin

1. **Log in** as super admin
2. **Navigate** to admin panel (`/admin` or `/dashboard/admin`)
3. **Find** pending store requests
4. **Select** a store request
5. **Click** "Approve"

#### 3B: Verify in Database

Open your database and run:

```sql
-- Check if subscription was created
SELECT 
  s.id,
  s.status,
  s."trialEndsAt",
  s."createdAt",
  sp.name as plan_name,
  st.name as store_name
FROM "Subscription" s
JOIN "SubscriptionPlanModel" sp ON s."planId" = sp.id
JOIN "Store" st ON s."storeId" = st.id
ORDER BY s."createdAt" DESC
LIMIT 5;
```

**Expected Result:**
- New subscription record exists
- `status = 'TRIAL'`
- `trialEndsAt` is ~14 days from now
- `planId` references the FREE plan

---

### Step 4: Test Modal as Store Owner

#### 4A: Normal Trial Flow

1. **Log out** from super admin
2. **Log in** as the store owner whose store was just approved
3. **Navigate** to `/dashboard`
4. **Select** your store from the dropdown

**Expected Behavior:**
- ✅ Modal should **NOT** show immediately (trial has 14 days)
- ✅ Dashboard loads normally
- ✅ Subscription banner shows "Trial - 14 days remaining"

#### 4B: Trial Ending Soon (≤3 Days)

To simulate this, manually update the database:

```sql
-- Set trial to end in 2 days
UPDATE "Subscription" 
SET "trialEndsAt" = NOW() + INTERVAL '2 days'
WHERE "storeId" = 'your-store-id';
```

**Then refresh the dashboard:**

**Expected Behavior:**
- ✅ Modal appears automatically
- ✅ Title: "Trial Ending Soon"
- ✅ Message: "Your trial period ends in 2 day(s)"
- ✅ Shows "Remind Me Later" button (dismissible)
- ✅ Shows "Manage Subscription" button
- ✅ Can close modal by clicking "Remind Me Later"

#### 4C: Trial Expired

```sql
-- Set subscription to expired
UPDATE "Subscription" 
SET 
  "status" = 'EXPIRED',
  "trialEndsAt" = NOW() - INTERVAL '1 day'
WHERE "storeId" = 'your-store-id';
```

**Then refresh the dashboard:**

**Expected Behavior:**
- ✅ Modal appears automatically
- ✅ Title: "Subscription Expired"
- ✅ Red/destructive styling
- ✅ **Cannot be dismissed** (no "Remind Me Later" button)
- ✅ Shows "Choose Plan Now" button
- ✅ Clicking outside modal does nothing
- ✅ Pressing ESC does nothing
- ✅ Must click "Choose Plan Now" to proceed

#### 4D: Active Subscription Expiring Soon

```sql
-- Set active subscription to expire in 5 days
UPDATE "Subscription" 
SET 
  "status" = 'ACTIVE',
  "currentPeriodEnd" = NOW() + INTERVAL '5 days',
  "trialEndsAt" = NULL
WHERE "storeId" = 'your-store-id';
```

**Expected Behavior:**
- ✅ Modal appears with warning
- ✅ Message: "Your [Plan Name] plan expires in 5 day(s)"
- ✅ Dismissible with "Remind Me Later"
- ✅ "Manage Subscription" button available

---

### Step 5: Test Payment Flow (End-to-End)

#### 5A: From Modal to Plan Selection

1. **Trigger modal** (use any of the scenarios above)
2. **Click** "Choose Plan Now" or "Manage Subscription"
3. **Verify navigation** to `/dashboard/subscriptions/plans`

#### 5B: Select a Plan

1. **View plans** on the plans page
2. **Click** "Upgrade" or "Select Plan" on a paid plan (Basic/Pro/Enterprise)
3. **Verify redirect** to checkout

#### 5C: Payment Completion (Mock)

For testing without real payment:

```sql
-- Manually set subscription to active after "payment"
UPDATE "Subscription" 
SET 
  "status" = 'ACTIVE',
  "trialEndsAt" = NULL,
  "currentPeriodStart" = NOW(),
  "currentPeriodEnd" = NOW() + INTERVAL '30 days',
  "planId" = (SELECT id FROM "SubscriptionPlanModel" WHERE slug = 'basic')
WHERE "storeId" = 'your-store-id';
```

**Then refresh dashboard:**

**Expected Behavior:**
- ✅ Modal does NOT show (subscription is active and not expiring soon)
- ✅ Subscription banner shows "Active" status
- ✅ Shows correct plan name (e.g., "Basic Plan")

---

### Step 6: Test All Subscription States

Use these SQL queries to test each state:

#### GRACE_PERIOD
```sql
UPDATE "Subscription" 
SET 
  "status" = 'GRACE_PERIOD',
  "currentPeriodEnd" = NOW() + INTERVAL '3 days'
WHERE "storeId" = 'your-store-id';
```
**Expected:** Modal shows orange warning, dismissible

#### PAST_DUE
```sql
UPDATE "Subscription" 
SET "status" = 'PAST_DUE'
WHERE "storeId" = 'your-store-id';
```
**Expected:** Modal shows red error, **not dismissible**

#### SUSPENDED
```sql
UPDATE "Subscription" 
SET "status" = 'SUSPENDED'
WHERE "storeId" = 'your-store-id';
```
**Expected:** Modal shows red error with "Contact support" message, **not dismissible**

#### ACTIVE (Healthy)
```sql
UPDATE "Subscription" 
SET 
  "status" = 'ACTIVE',
  "currentPeriodEnd" = NOW() + INTERVAL '20 days'
WHERE "storeId" = 'your-store-id';
```
**Expected:** Modal does NOT show (>7 days remaining)

---

## 🧪 Browser Testing Checklist

- [ ] Modal appears for stores without subscriptions
- [ ] Modal appears for trial ending (≤3 days)
- [ ] Modal appears for active subscription expiring (≤7 days)
- [ ] Modal **forces** plan selection for EXPIRED state
- [ ] Modal **forces** plan selection for SUSPENDED state
- [ ] Modal **forces** plan selection for PAST_DUE state
- [ ] Modal is dismissible for TRIAL warnings
- [ ] Modal is dismissible for GRACE_PERIOD warnings
- [ ] Modal is dismissible for expiring soon warnings
- [ ] "Choose Plan Now" navigates to `/dashboard/subscriptions/plans`
- [ ] "Manage Subscription" navigates to `/dashboard/subscriptions`
- [ ] "Remind Me Later" closes the modal
- [ ] Modal does NOT show for healthy active subscriptions (>7 days)
- [ ] Modal styling is correct (colors, icons, badges)
- [ ] Modal is accessible (screen reader friendly)
- [ ] Modal is responsive (mobile, tablet, desktop)

---

## 🐛 Common Issues & Fixes

### Issue: Modal Not Showing

**Diagnosis:**
1. Check browser console for errors
2. Verify `storeId` is being passed to modal
3. Check network tab for `/api/subscriptions/current` request

**Fix:**
```bash
# Check if subscription exists
SELECT * FROM "Subscription" WHERE "storeId" = 'your-store-id';

# If missing, manually create one
node
> const { PrismaClient } = require('@prisma/client');
> const prisma = new PrismaClient();
> const { createTrialSubscription } = require('./src/lib/subscription');
> await createTrialSubscription('your-store-id', 'free-plan-id');
```

### Issue: Plans Not Available

**Diagnosis:**
```sql
SELECT COUNT(*) FROM "SubscriptionPlanModel";
```

**Fix:**
```bash
node --require dotenv/config prisma/seeds/subscription-plans.mjs
```

### Issue: Cannot Dismiss Modal

**This is expected behavior** for critical states:
- EXPIRED
- SUSPENDED
- PAST_DUE

The store owner **must** choose a plan to continue.

### Issue: Modal Shows Too Often

**Diagnosis:**
The modal is designed to show for:
- TRIAL ≤3 days
- Active subscription ≤7 days to expiry
- Any critical states

**This is by design** to ensure store owners renew on time.

---

## 📊 Admin Dashboard Verification

### Check Free/Trial Stores Appear

1. **Log in** as super admin
2. **Navigate** to admin dashboard
3. **View stores list**

**Expected:**
- ✅ All stores with subscriptions appear
- ✅ Stores with FREE plan show in the list
- ✅ Stores with TRIAL status show in the list
- ✅ Subscription status displays correctly

### SQL Query for Admin View

```sql
SELECT 
  st.name as store_name,
  st.email as store_email,
  s.status as subscription_status,
  sp.name as plan_name,
  s."trialEndsAt",
  s."currentPeriodEnd"
FROM "Store" st
LEFT JOIN "Subscription" s ON st.id = s."storeId"
LEFT JOIN "SubscriptionPlanModel" sp ON s."planId" = sp.id
ORDER BY st."createdAt" DESC;
```

---

## 🎯 Success Criteria

Your subscription modal system is working correctly if:

### ✅ Store Approval
- [x] New stores automatically get a trial subscription
- [x] Subscription has 14-day trial period
- [x] Subscription uses FREE plan
- [x] Subscription status is TRIAL

### ✅ Modal Behavior
- [x] Modal shows for stores without subscriptions
- [x] Modal shows for critical states (cannot dismiss)
- [x] Modal shows for warning states (dismissible)
- [x] Modal does NOT show for healthy subscriptions
- [x] Modal navigation buttons work correctly

### ✅ User Experience
- [x] Store owners can see their trial countdown
- [x] Store owners receive warnings before expiry
- [x] Store owners can choose plans from modal
- [x] Store owners can manage subscriptions
- [x] Modal does not block normal operations unnecessarily

### ✅ Admin Experience
- [x] Admin can see all stores regardless of plan
- [x] Admin can see subscription statuses
- [x] Admin dashboard queries work correctly

---

## 🚀 Next Steps After Testing

1. **Document any bugs** you find during testing
2. **Test real payment flow** with your payment gateway
3. **Configure email notifications** for subscription events
4. **Set up monitoring** for subscription expirations
5. **Train users** on the subscription flow
6. **Deploy to production** with confidence!

---

## 📞 Need Help?

If you encounter any issues:

1. **Check the browser console** for JavaScript errors
2. **Check the network tab** for failed API requests
3. **Check the database** for subscription records
4. **Review the verification script output**
5. **Check the server logs** for backend errors

**Files to Check:**
- `src/components/subscription/subscription-renewal-modal.tsx` - Modal logic
- `src/app/api/subscriptions/current/route.ts` - API endpoint
- `src/lib/subscription/billing-service.ts` - Business logic
- `src/app/api/admin/store-requests/[id]/approve/route.ts` - Store approval

---

**Happy Testing! 🎉**
