# Abandoned Cart Recovery - Critical Fix Applied

## Problem Identified

**Root Cause**: Frontend cart using localStorage only with NO database synchronization

### Issues Found:
1. ❌ **No cart records in database** - Carts existed only in browser localStorage
2. ❌ **Missing session ID cookie** - `cart_session_id` cookie was never created
3. ❌ **Broken checkout initiation** - `/api/cart/checkout/initiate` failed due to missing cookie
4. ❌ **Abandonment detection not working** - No carts to detect because database was empty
5. ❌ **Recovery system idle** - No abandoned carts to send recovery messages for

### Why This Happened:
- Frontend `useCart()` Zustand store saved cart ONLY to localStorage
- No mechanism existed to sync localStorage → Database
- Backend abandonment cron (`/api/cron/detect-abandoned`) searches database for carts with `CHECKOUT_INITIATED` status
- Since no carts existed in DB, detection always returned 0 results

## Solution Implemented

### 1. Cart Session ID Management
**File**: `src/lib/utils/cart-session.ts`

Created utility functions to:
- Generate unique 32-character session IDs using `nanoid`
- Store session ID in secure cookie (`cart_session_id`) with 30-day expiry
- Retrieve existing session ID or create new one on first cart interaction
- Use SameSite=Lax for security

```typescript
// Auto-creates session ID on first call
const sessionId = getOrCreateCartSessionId();
```

### 2. Cart Sync API Endpoint
**File**: `src/app/api/cart/sync/route.ts`

Created `POST /api/cart/sync` endpoint that:
- Accepts localStorage cart data (items, quantities, prices)
- Creates or updates Cart record in database
- Fetches product details to populate CartItem records
- Calculates totals (subtotal, totalValue)
- Links cart to user if authenticated, otherwise uses session ID
- Handles IP address and user agent tracking

**Flow**:
```
Frontend localStorage → API → Database Cart + CartItems
```

### 3. React Cart Sync Hook
**File**: `src/hooks/use-cart-sync.ts`

Created `useCartSync()` hook that:
- Ensures cart session ID cookie exists
- Debounces cart changes (1000ms default)
- Auto-syncs cart with database when items change
- Supports manual sync via `syncNow()`
- Prevents redundant syncs by comparing cart snapshots
- Handles sync failures gracefully (logs warning, doesn't block UI)

**Features**:
- `syncOnMount`: Sync immediately when component mounts
- `syncInterval`: Optional periodic sync (e.g., every 30s)
- `debounceDelay`: Debounce rapid changes

### 4. Checkout Page Integration
**File**: `src/app/store/[slug]/checkout/page.tsx`

Updated checkout page to:
- Call `useCartSync(storeSlug, { syncOnMount: true, debounceDelay: 500 })`
- Sync cart to database BEFORE checkout initiation
- Generate session ID cookie on first load

**Execution Order**:
1. User navigates to checkout page
2. `useCartSync()` hook generates session ID cookie
3. Hook syncs localStorage cart → Database (creates Cart + CartItems)
4. Existing `/api/cart/checkout/initiate` call now succeeds (finds cart by session ID)
5. Cart status updated to `CHECKOUT_INITIATED` with timestamp

## How Abandonment Detection Works Now

### Complete Flow:

```
┌─────────────────────────────────────────────────────────────────┐
│ 1. USER ADDS ITEMS TO CART                                     │
│    - Items saved to localStorage (existing behavior)            │
│    - Session ID cookie NOT created yet (lazy initialization)    │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│ 2. USER NAVIGATES TO CHECKOUT                                   │
│    - useCartSync() hook activates                               │
│    - Generates cart_session_id cookie (if not exists)           │
│    - Syncs cart to database via POST /api/cart/sync            │
│      ✓ Cart record created with status='ACTIVE'                │
│      ✓ CartItems created with product details                   │
│    - Calls POST /api/cart/checkout/initiate                    │
│      ✓ Cart status → 'CHECKOUT_INITIATED'                      │
│      ✓ checkoutInitiatedAt timestamp set                        │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│ 3. USER ABANDONS CHECKOUT (Closes tab, gets distracted)        │
│    - Cart remains in database with CHECKOUT_INITIATED status    │
│    - checkoutInitiatedAt timestamp = when user entered checkout │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│ 4. CRON JOB DETECTS ABANDONMENT (runs every 5 mins)            │
│    - Endpoint: POST /api/cron/detect-abandoned                  │
│    - Service: AbandonmentDetectionService.detectAbandonedCarts()│
│    - Query: Find carts WHERE:                                   │
│        status = 'CHECKOUT_INITIATED' AND                        │
│        checkoutInitiatedAt < (now - 30 minutes)                 │
│    - Action: Update cart                                        │
│        status → 'ABANDONED'                                     │
│        abandonedAt → current timestamp                           │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│ 5. RECOVERY MESSAGES SENT (runs every 5-10 mins)               │
│    - Endpoint: POST /api/cron/send-recovery                     │
│    - Service: RecoveryOrchestrationService.processRecoveries()  │
│    - Finds: Abandoned carts eligible for recovery               │
│    - Sends: Facebook Messenger, Email, or SMS reminders        │
│    - Updates: Cart status → 'RECOVERY_SENT'                    │
└─────────────────────────────────────────────────────────────────┘
```

### Database Schema Used:

**Cart Table**:
```
id: cuid
sessionId: string (links to cookie)
userId: string? (if logged in)
storeId: string
status: CartStatus (ACTIVE → CHECKOUT_INITIATED → ABANDONED)
checkoutInitiatedAt: DateTime?
abandonedAt: DateTime?
totalValue: Float
items: CartItem[]
```

**CartItem Table**:
```
id: cuid
cartId: string (FK to Cart)
productId: string
variantId: string?
storeId: string
productName: string
sku: string
image: string?
price: Float
quantity: Int
subtotal: Float
```

## Testing the Fix

### Manual Test Steps:

1. **Start dev server**: `npm run dev`

2. **Clear existing data**:
   ```bash
   # Clear browser cookies and localStorage
   # Or open incognito/private window
   ```

3. **Simulate cart abandonment**:
   - Navigate to store: `http://localhost:3000/store/your-store-slug`
   - Add 2-3 products to cart
   - Click "Checkout" button
   - **DO NOT** complete the order
   - Close the tab or navigate away

4. **Verify cart in database**:
   ```bash
   node check-cart-statuses.js
   ```
   
   **Expected output**:
   ```
   Cart Status Distribution:
   CHECKOUT_INITIATED: 1
   
   Cart ID: abc123...
     Status: CHECKOUT_INITIATED
     Items: 3
     Created: 2026-02-04T10:00:00.000Z (0h ago)
     Updated: 2026-02-04T10:01:00.000Z (0h ago)
     Checkout Initiated: 2026-02-04T10:01:00.000Z
     ⏰ 2 minutes since checkout initiated
   ```

5. **Trigger abandonment detection** (simulate cron):
   ```bash
   # Wait 30+ minutes OR manually adjust checkoutInitiatedAt:
   node -e "const { PrismaClient } = require('@prisma/client'); const prisma = new PrismaClient(); (async () => { const carts = await prisma.cart.updateMany({ where: { status: 'CHECKOUT_INITIATED' }, data: { checkoutInitiatedAt: new Date(Date.now() - 35 * 60 * 1000) } }); console.log('Updated', carts.count, 'carts'); await prisma.$disconnect(); })();"
   
   # Then trigger detection:
   curl -X POST http://localhost:3000/api/cron/detect-abandoned \
     -H "Content-Type: application/json"
   ```

6. **Verify abandonment**:
   ```bash
   node check-cart-statuses.js
   ```
   
   **Expected output**:
   ```
   Cart Status Distribution:
   ABANDONED: 1
   
   Cart ID: abc123...
     Status: ABANDONED
     Checkout Initiated: 2026-02-04T10:01:00.000Z
     Abandoned: 2026-02-04T10:36:00.000Z ✓
   ```

### Automated Test Script:
```bash
# Create test script
node create-test-cart.js        # Creates cart with items
node test-checkout-initiate.js  # Marks as CHECKOUT_INITIATED
# Wait 30 mins or adjust timestamp
curl -X POST http://localhost:3000/api/cron/detect-abandoned
node check-cart-statuses.js    # Verify ABANDONED status
```

## Production Deployment Checklist

### 1. Environment Variables
Ensure `.env.production` has:
```env
DATABASE_URL="postgresql://..."
CRON_SECRET="your-secret-key-here"
NEXTAUTH_SECRET="..."
RESEND_API_KEY="..."
```

### 2. Vercel Configuration
Update `vercel.json` to add cron jobs:
```json
{
  "crons": [
    {
      "path": "/api/cron/detect-abandoned",
      "schedule": "*/5 * * * *"
    },
    {
      "path": "/api/cron/send-recovery",
      "schedule": "*/10 * * * *"
    }
  ]
}
```

### 3. Database Migration
Ensure all migrations are applied:
```bash
npx prisma migrate deploy
```

### 4. Recovery Configuration
Create recovery config for each store:
```sql
INSERT INTO vendor_recovery_configs (
  id, storeId, isEnabled, 
  abandonmentDelayMinutes, 
  enableMessenger, enableEmail
) VALUES (
  'cuid123', 'store-id', true, 
  30, 
  true, false
);
```

## Monitoring & Metrics

### Logs to Monitor:
```typescript
// Cart sync logs
[CartSync] Synced cart with database { itemCount: 3, sessionId: 'abc123...' }

// Detection logs
Abandonment detection cron completed { processed: 10, abandoned: 3, errors: 0 }

// Recovery logs
Recovery sending cron completed { sent: 2, failed: 0, retries: 1 }
```

### Key Metrics:
- **Cart Creation Rate**: Carts created per day
- **Abandonment Rate**: Abandoned / Total checkouts initiated
- **Detection Accuracy**: Carts detected within 35 mins of abandonment threshold
- **Recovery Rate**: Orders completed after recovery message sent
- **Sync Failures**: Failed `/api/cart/sync` calls

### Dashboard Queries:
```sql
-- Total abandoned carts (last 7 days)
SELECT COUNT(*) FROM carts 
WHERE status = 'ABANDONED' 
AND abandonedAt > NOW() - INTERVAL '7 days';

-- Abandonment rate
SELECT 
  COUNT(CASE WHEN status = 'ABANDONED' THEN 1 END) as abandoned,
  COUNT(*) as total,
  ROUND(COUNT(CASE WHEN status = 'ABANDONED' THEN 1 END)::numeric / COUNT(*) * 100, 2) as rate
FROM carts
WHERE checkoutInitiatedAt > NOW() - INTERVAL '7 days';

-- Recovery effectiveness
SELECT 
  COUNT(CASE WHEN status = 'RECOVERED' THEN 1 END) as recovered,
  COUNT(*) as abandoned,
  ROUND(COUNT(CASE WHEN status = 'RECOVERED' THEN 1 END)::numeric / COUNT(*) * 100, 2) as recovery_rate
FROM carts
WHERE status IN ('ABANDONED', 'RECOVERED', 'RECOVERY_SENT')
AND abandonedAt > NOW() - INTERVAL '30 days';
```

## Files Changed/Created

### New Files:
1. `src/lib/utils/cart-session.ts` - Session ID cookie management
2. `src/app/api/cart/sync/route.ts` - Cart synchronization API
3. `src/hooks/use-cart-sync.ts` - React hook for cart sync
4. `check-cart-statuses.js` - Diagnostic script for checking cart states
5. `ABANDONED_CART_FIX.md` - This documentation

### Modified Files:
1. `src/app/store/[slug]/checkout/page.tsx` - Added useCartSync() hook

### Existing Files (No changes needed - already working):
- `src/app/api/cron/detect-abandoned/route.ts` - Abandonment detection cron
- `src/app/api/cron/send-recovery/route.ts` - Recovery message sender
- `src/lib/services/cart/abandonment.service.ts` - Detection logic
- `src/lib/services/cart/cart.service.ts` - Cart CRUD operations

## Key Takeaways

### What Was Broken:
- Frontend cart existed ONLY in localStorage (never persisted to DB)
- Abandonment detection relied on database carts (found zero)

### What We Fixed:
- Added cart session ID generation and cookie management
- Created cart sync API to persist localStorage → Database
- Built React hook to automatically sync cart on checkout navigation
- Connected frontend cart flow to backend abandonment detection

### Critical Dependencies:
1. **Session ID Cookie**: Links frontend (localStorage) with backend (database)
2. **Cart Sync**: Bridges localStorage state to persistent database records
3. **Checkout Initiation**: Marks exact moment user enters checkout flow
4. **Cron Jobs**: Automated detection and recovery message sending

### Expected Behavior Now:
✅ User adds items → localStorage cart (instant, no DB calls)  
✅ User clicks checkout → Session ID created + Cart synced to DB  
✅ User abandons → Cart marked CHECKOUT_INITIATED in DB  
✅ After 30 mins → Cron detects and marks as ABANDONED  
✅ Recovery messages → Sent via Messenger/Email/SMS  
✅ Dashboard analytics → Shows real-time abandonment metrics  

---

**Status**: ✅ **FIXED AND READY FOR TESTING**  
**Next Steps**: Test in development, then deploy to production with cron configuration  
**Priority**: HIGH - This enables the entire cart recovery revenue stream  
