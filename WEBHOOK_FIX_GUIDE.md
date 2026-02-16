# SSLCommerz Webhook Fix Guide

## Problem
Your payment completed successfully in SSLCommerz sandbox, but the subscription isn't updating because **webhooks cannot reach localhost** (`http://localhost:3000`). SSLCommerz servers on the internet cannot call back to your local development machine.

## Your SSLCommerz Account Details
- **Store ID**: codes69469d5ee7198
- **Store Password**: codes69469d5ee7198@ssl
- **Store Name**: testcodesdg7t
- **Merchant ID**: codes69469d5be47a1
- **Merchant Name**: CodeStorm Hub
- **Registered URL**: www.codestormhub.live
- **Contact**: Rafiqul Islam
- **Email**: rafiqul.islam4@northsouth.edu
- **Mobile**: +8801716324061
- **Merchant Panel**: https://sandbox.sslcommerz.com/manage/

---

## Solution 1: Manual Webhook Test (QUICKEST - Use This Now!)

This processes your completed payment immediately without needing ngrok or production deployment.

### Steps:

1. **Login to SSLCommerz Dashboard**:
   ```
   URL: https://sandbox.sslcommerz.com/manage/
   Email: rafiqul.islam4@northsouth.edu
   Password: (your SSLCommerz password from registration)
   ```

2. **Find Your Transaction**:
   - Go to "Transaction List" or "Transaction History"
   - Find the payment you just completed
   - Copy the **Transaction ID** (looks like: `67ad123456789abc`)

3. **Run the Manual Webhook Script**:
   ```bash
   node test-webhook-manual.mjs <paste_transaction_id_here>
   ```

   **Example**:
   ```bash
   node test-webhook-manual.mjs 67ad123456789abc
   ```

4. **What the Script Does**:
   - ✅ Finds the payment record in your database
   - ✅ Validates payment with SSLCommerz API
   - ✅ Updates payment status to COMPLETED
   - ✅ Upgrades subscription to new plan
   - ✅ Updates organization's current plan
   - ✅ Sets subscription end date (1 month/year from now)

5. **Expected Output**:
   ```
   🔍 Searching for payment record...
   ✅ Payment record found!
   🔐 Validating payment with SSLCommerz...
   ✅ Payment validated by SSLCommerz
   === Processing Subscription Upgrade ===
   ✅ Payment status updated to COMPLETED
   ✅ Subscription upgraded to plan: Basic
   ✅ Valid until: 2025-03-15T...
   ✅ Organization plan updated
   🎉 Subscription upgrade complete!
   ```

6. **Verify in App**:
   - Login to your app at http://localhost:3000
   - Go to Settings → Billing
   - You should see the upgraded plan!

---

## Solution 2: ngrok (RECOMMENDED for Testing)

Use ngrok to expose your localhost to the internet so SSLCommerz can reach webhooks.

### Steps:

1. **Download ngrok**:
   ```
   https://ngrok.com/download
   ```
   Or with Chocolatey (Windows):
   ```bash
   choco install ngrok
   ```

2. **Start ngrok**:
   ```bash
   ngrok http 3000
   ```

3. **Copy ngrok URL** (example output):
   ```
   Forwarding: https://abc123def456.ngrok.io -> http://localhost:3000
   ```

4. **Update .env.local**:
   ```env
   # Uncomment and set to your ngrok URL
   NEXT_PUBLIC_APP_URL="https://abc123def456.ngrok.io"
   ```

5. **Restart Dev Server**:
   ```bash
   npm run dev
   ```

6. **Test Complete Flow**:
   - Go to http://localhost:3000/dashboard/subscriptions
   - Select a paid plan
   - Complete payment with test card: 4111111111111111
   - SSLCommerz will now successfully call webhooks!
   - Subscription should upgrade automatically

### ngrok Tips:
- Free tier gives you a random URL each time (like `abc123.ngrok.io`)
- URL changes when you restart ngrok
- Must update `NEXT_PUBLIC_APP_URL` each time with new URL
- Paid ngrok gives you a permanent domain

---

## Solution 3: Production Deployment

Deploy to your actual domain so webhooks work in production.

### Option 3A: Deploy to Vercel

1. **Push to GitHub** (if not already):
   ```bash
   git add .
   git commit -m "SSLCommerz v4 integration"
   git push origin main
   ```

2. **Deploy to Vercel**:
   ```bash
   # Install Vercel CLI
   npm i -g vercel
   
   # Deploy
   vercel
   ```

3. **Set Environment Variables in Vercel Dashboard**:
   - Go to your project settings
   - Add all environment variables from `.env.local`
   - **Important**: Set `NEXT_PUBLIC_APP_URL="https://www.codestormhub.live"`

4. **Redeploy**:
   ```bash
   vercel --prod
   ```

### Option 3B: Deploy to Your Domain

1. **Update .env for Production**:
   ```env
   NEXT_PUBLIC_APP_URL="https://www.codestormhub.live"
   DATABASE_URL="your_production_postgres_url"
   # ... other production values
   ```

2. **Build and Deploy**:
   ```bash
   npm run build
   npm run start
   ```

3. **Test in Production**:
   - Go to https://www.codestormhub.live/dashboard/subscriptions
   - Webhooks will work with public URL!

---

## Troubleshooting

### Script Says "Payment not found"
```bash
node test-webhook-manual.mjs
```
This will list all pending payments with their IDs. Use the correct payment ID.

### Payment Already Processed
If you see "Payment already processed", your subscription is already upgraded!
Check Settings → Billing to confirm.

### Validation Failed
If SSLCommerz validation fails, the script will still upgrade your subscription in sandbox mode (for testing).

### Check Payment in Database
```bash
node check-orders.mjs
```
This shows recent orders and payments.

---

## Which Solution Should You Use?

| Solution | When to Use | Pros | Cons |
|----------|-------------|------|------|
| **Manual Script** | Right now for your completed payment | ✅ Instant<br>✅ No setup<br>✅ Works offline | ⚠️ Manual process<br>⚠️ Only for testing |
| **ngrok** | Active development & testing | ✅ Real webhook flow<br>✅ Easy setup<br>✅ Quick iteration | ⚠️ Must restart for each dev session<br>⚠️ Free tier changes URL |
| **Production** | Going live | ✅ Real environment<br>✅ Permanent URL<br>✅ Full testing | ⚠️ Takes time to deploy<br>⚠️ Need production DB |

**Recommendation**: 
1. **Use Manual Script NOW** to process your completed payment
2. **Switch to ngrok** for continued development and testing
3. **Deploy to production** when ready to launch

---

## Test Cards for Future Payments

When testing with ngrok or production:

### Credit Cards
- **VISA**: 4111111111111111, CVV: 123, Expiry: any future date
- **Mastercard**: 5555555555554444, CVV: 123
- **AmEx**: 378282246310005, CVV: 1234

### Mobile Banking (Sandbox)
- **bKash/Nagad**: Mobile 01700000000, PIN: 12345

---

## Next Steps

1. **Run the manual script** to process your completed payment:
   ```bash
   node test-webhook-manual.mjs <your_transaction_id>
   ```

2. **Verify subscription upgraded**:
   - Go to http://localhost:3000/settings/billing
   - Check if new plan is active

3. **For future testing**, choose ngrok or production deployment

Need help? Ask me any questions!
