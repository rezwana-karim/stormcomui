# SSLCommerz Sandbox Test Cards & Credentials

## Test Merchant Credentials (Already Configured ✅)

```env
SSLCOMMERZ_STORE_ID=testbox
SSLCOMMERZ_STORE_PASSWORD=qwerty
SSLCOMMERZ_IS_SANDBOX=true
```

## Test Card Numbers

### VISA Cards
| Card Number | Expiry | CVV | Result |
|---|---|---|---|
| 4111 1111 1111 1111 | Any future date (MM/YY) | Any 3 digits | ✅ Success |
| 4012 8888 8888 8888 | Any future date (MM/YY) | Any 3 digits | ✅ Success |

### MasterCard
| Card Number | Expiry | CVV | Result |
|---|---|---|---|
| 5555 5555 5555 4444 | Any future date (MM/YY) | Any 3 digits | ✅ Success |
| 5123 4567 8910 1234 | Any future date (MM/YY) | Any 3 digits | ✅ Success |

### AmEx
| Card Number | Expiry | CVV | Result |
|---|---|---|---|
| 3782 822463 10005 | Any future date (MM/YY) | Any 4 digits | ✅ Success |

## How to Test Payment Flow

### Step 1: Start Dev Server
```bash
npm run dev
```
App will be at `http://localhost:3000`

### Step 2: Navigate to Subscriptions
```
http://localhost:3000/dashboard/subscriptions
```

### Step 3: Upgrade to Paid Plan
1. Click "Upgrade to Pro" (79 BDT/mo) or any paid plan
2. Select billing cycle (Monthly or Yearly)
3. Click "Upgrade Now"

### Step 4: SSLCommerz Payment Form
You'll be redirected to SSLCommerz sandbox payment gateway.

Enter test card details:
- **Card Number**: `4111 1111 1111 1111` (or any from table above)
- **Expiry Date**: Any future date (e.g., `12/27`)
- **CVV**: Any 3 digits (e.g., `123`)
- **Cardholder Name**: Any name (e.g., `Test User`)

### Step 5: Confirm Payment
- Click "Submit" or "Pay Now"
- SSLCommerz will process instantly in sandbox
- You'll be redirected back with success/failure message

### Expected Result
```
✅ Payment successful
✅ Subscription upgraded to Pro
✅ Status: ACTIVE
✅ Next billing date: Shows date
```

## Testing Different Scenarios

### Scenario 1: Successful Payment ✅
- Use: `4111 1111 1111 1111`
- Result: Payment succeeds, subscription upgrades

### Scenario 2: Test with MasterCard ✅
- Use: `5555 5555 5555 4444`
- Result: Payment succeeds with MasterCard

### Scenario 3: Downgrade After Upgrade
- After successful upgrade
- Visit subscriptions page
- Click on "Downgrade to Basic"
- Process repeats

## Verify Payment in Database

After testing payment, verify in database:

```bash
# Check subscription was updated
node check-subscription-plans.mjs

# Check payment was logged
sqlite3 # or psql for PostgreSQL
SELECT * FROM payments ORDER BY createdAt DESC LIMIT 1;
SELECT * FROM invoices ORDER BY createdAt DESC LIMIT 1;
```

## Webhook Testing

After payment, SSLCommerz sends webhook to:
```
POST http://localhost:3000/api/subscriptions/webhook
```

Webhook payload example:
```json
{
  "tranId": "SSLCOMxxxxxxxx",
  "storeName": "testbox",
  "amount": "79.00",
  "currency": "BDT",
  "status": "VALID",
  "storeAmount": "79.00"
}
```

The webhook automatically:
1. Verifies payment signature ✅
2. Updates subscription plan ✅
3. Changes status to ACTIVE ✅
4. Creates invoice ✅
5. Sends confirmation email ✅

## Dashboard After Successful Payment

You should see:

```
📊 Current Subscription
├─ Plan: Pro
├─ Status: ACTIVE
├─ Billing Cycle: Monthly
├─ Price: ৳79/month
├─ Next Payment: [Date 30 days from now]
└─ Auto-renew: Yes
```

## Common Issues During Testing

### Issue: Payment keeps showing "Processing"
**Solution**: Refresh page or check database directly:
```bash
psql $DATABASE_URL
SELECT * FROM subscriptions WHERE storeId = 'your-store-id';
```

### Issue: "Payment declined"
**Solution**: Use exact test card numbers from table above

### Issue: Payment gateway shows 502 error
**Solution**: 
1. Verify SSLCommerz credentials in `.env.local`
2. Restart dev server: `npm run dev`
3. Clear browser cache (Ctrl+Shift+Del)

### Issue: Webhook not received
**Solution**: 
1. Make sure dev server is running on `localhost:3000`
2. Check logs: `npm run dev` output
3. Check database: `SELECT * FROM subscription_logs ORDER BY createdAt DESC;`

## Testing Commands

```bash
# Verify configuration
node verify-sslcommerz.mjs

# Check current subscriptions
node check-subscription-plans.mjs

# Fix any missing subscriptions
node fix-missing-subscriptions.mjs

# End-to-end upgrade test (automated)
node test-subscription-upgrade.mjs
```

## Notes

- ✅ All test cards work in sandbox
- ✅ No real charges on test cards
- ✅ Payments process instantly in sandbox
- ✅ Use any future date for expiry
- ✅ Use any valid address for billing
- ⚠️ Test cards do NOT work in production
- ⚠️ Production requires real payment credentials

## Production Credentials

When deploying to production:
1. Request production credentials from SSLCommerz
2. Update environment variables:
   ```env
   SSLCOMMERZ_STORE_ID=your_real_store_id
   SSLCOMMERZ_STORE_PASSWORD=your_real_password
   SSLCOMMERZ_IS_SANDBOX=false  # ← Change to false
   ```
3. Real credit/debit cards will be charged

---

**Status**: ✅ Sandbox ready  
**Test Data**: Valid for all test scenarios  
**Last Updated**: February 16, 2026
