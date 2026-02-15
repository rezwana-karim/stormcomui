# SSLCommerz Quick Start - Immediate Actions Required

## ⚡ Quick Actions (Do This First!)

### 1. Run Database Migration (CRITICAL)
```powershell
# Windows PowerShell
cd f:\codestorm\stormcomui

# Set environment variable
$env:DATABASE_URL = "postgres://62f4097df5e872956ef3438a631f543fae4d5d42215bd0826950ab47ae13d1d8:sk_C9LGde4N8GzIwZvatfrYp@db.prisma.io:5432/postgres?sslmode=require"

# Generate Prisma Client
npm run prisma:generate

# Create migration
npx prisma migrate dev --name add_sslcommerz_payment_support

# Alternative: Use environment file
$content = Get-Content .env.local | ForEach-Object {
    if ($_ -match '^DATABASE_URL=') {
        $env:DATABASE_URL = $_.Split('=', 2)[1].Trim('"')
    }
}
npm run prisma:migrate:dev -- --name add_sslcommerz_payment_support
```

### 2. Start Dev Server
```powershell
npm run dev
```

### 3. Configure SSLCommerz
1. Open: http://localhost:3000/dashboard/settings/payments
2. Click "Configure SSLCommerz"
3. Enter:
   - **Store ID**: `codes69458c0f36077`
   - **Store Password**: `codes69458c0f36077@ssl`
4. Save and enable

---

## 🎯 Testing Payment Flow

### Quick Test Integration

Add to your checkout page (`src/app/checkout/page.tsx` or similar):

```typescript
import { SSLCommerzPayment } from '@/components/checkout/sslcommerz-payment';

// Inside your checkout component:
<SSLCommerzPayment
  orderId="test_order_123"
  amount={5000}  // 50.00 BDT in paisa (smallest unit)
  currency="BDT"
  customerEmail="test@example.com"
  customerName="Test Customer"
  customerPhone="01712345678"
  organizationId={yourOrgId}
  storeId={yourStoreId}
/>
```

### Test Card Numbers (SSLCommerz Sandbox)
- Any valid card format works in sandbox
- Example: `4111111111111111`
- CVV: Any 3 digits
- Expiry: Any future date

---

## 📁 Files Created

### Backend Services
- ✅ `src/lib/payments/types.ts` - Type definitions
- ✅ `src/lib/payments/providers/sslcommerz.service.ts` - SSLCommerz service
- ✅ `src/lib/payments/payment-orchestrator.ts` - Payment router

### API Routes
- ✅ `src/app/api/webhooks/sslcommerz/success/route.ts`
- ✅ `src/app/api/webhooks/sslcommerz/fail/route.ts`
- ✅ `src/app/api/webhooks/sslcommerz/cancel/route.ts`
- ✅ `src/app/api/webhooks/sslcommerz/ipn/route.ts`
- ✅ `src/app/api/payments/sslcommerz/initiate/route.ts`
- ✅ `src/app/api/payments/configurations/route.ts`
- ✅ `src/app/api/payments/configurations/toggle/route.ts`

### UI Components
- ✅ `src/components/checkout/sslcommerz-payment.tsx`
- ✅ `src/app/dashboard/settings/payments/page.tsx`
- ✅ `src/app/checkout/success/page.tsx`
- ✅ `src/app/checkout/failure/page.tsx`

### Database
- ✅ Enhanced `PaymentAttempt` model
- ✅ New `PaymentConfiguration` model
- ✅ New `PlatformRevenue` model
- ✅ New `PaymentMethod` enum

---

## 🔑 SSLCommerz Credentials (Sandbox)

```
Store ID: codes69458c0f36077
Store Password: codes69458c0f36077@ssl
Merchant Panel: https://sandbox.sslcommerz.com/manage/
Session API: https://sandbox.sslcommerz.com/gwprocess/v3/api.php
Validation API: https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php
```

---

## 🐛 Common Issues & Solutions

### Issue: "Database migration failed"
**Solution**: 
```powershell
# Check current migration status
npx prisma migrate status

# If stuck, reset (DEV ONLY!)
npx prisma migrate reset

# Then run migration again
npx prisma migrate dev --name add_sslcommerz_payment_support
```

### Issue: "Module not found: Can't resolve '@/lib/payments'"
**Solution**: 
```powershell
# Rebuild TypeScript
npm run build

# Or restart dev server
# Ctrl+C to stop, then:
npm run dev
```

### Issue: "Webhook not receiving callbacks"
**Solution**: 
- For local testing, use ngrok or localtunnel
- Update `NEXT_PUBLIC_APP_URL` in `.env.local`
- Webhooks require public URL (doesn't work with localhost)

---

## 📊 Database Schema Changes

### PaymentAttempt (Enhanced)
```prisma
model PaymentAttempt {
  id                      String   @id @default(cuid())
  orderId                 String
  gateway                 PaymentGateway
  method                  PaymentMethod
  status                  PaymentAttemptStatus
  amount                  Int
  currency                String
  sslcommerzTransactionId String?  @unique  // NEW
  paidAt                  DateTime?         // NEW
  errorMessage            String?           // NEW
  metadata                Json?             // CHANGED from String
  // ... other fields
}
```

### PaymentConfiguration (New)
```prisma
model PaymentConfiguration {
  id             String   @id @default(cuid())
  organizationId String
  gateway        PaymentGateway
  isActive       Boolean
  isTestMode     Boolean
  config         Json     // Encrypted gateway credentials
  platformFeePercent Float @default(0.03)
  platformFeeFixed   Int   @default(0)
  // ... timestamps
}
```

### PlatformRevenue (New)
```prisma
model PlatformRevenue {
  id             String   @id @default(cuid())
  orderId        String
  organizationId String
  amount         Int      // Fee amount
  feeType        String   @default("TRANSACTION")
  currency       String   @default("BDT")
  status         String   @default("COLLECTED")
  metadata       Json?
  // ... timestamps
}
```

---

## 🚀 Next Immediate Steps

1. ✅ **Migration Complete** → Test payments
2. ⏳ **Configure Gateway** → Dashboard settings
3. ⏳ **Test Sandbox** → Complete test transaction
4. ⏳ **Verify Database** → Check PaymentAttempt records
5. ⏳ **Check Logs** → Review webhook callbacks

---

## 📖 Full Documentation

See [SSLCOMMERZ_IMPLEMENTATION_COMPLETE.md](./SSLCOMMERZ_IMPLEMENTATION_COMPLETE.md) for:
- Complete API documentation
- Security features
- Production deployment checklist
- Troubleshooting guide
- Payment flow diagrams

---

**Ready to Test!** 🎉

Run migration → Start server → Configure gateway → Test payment
