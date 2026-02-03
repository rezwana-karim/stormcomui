# Quick Fix Reference Guide

## 🚨 Priority 1: Fix 403 Error (DONE ✅)

**Files Modified:**
- `src/app/api/integrations/route.ts`
- `src/app/api/integrations/[id]/route.ts`

**Changes:**
```typescript
// Before (causing 403)
{ permission: 'admin:integrations:read' }

// After (fixed)
{ permission: 'integrations:read' }
```

**Testing:**
```bash
# Local
curl http://localhost:3000/api/integrations

# Production (after deployment)
curl https://www.codestormhub.live/api/integrations
```

---

## 🔍 Priority 2: Dialog Accessibility Audit

### Find All Dialogs
```bash
# PowerShell
Get-ChildItem -Path src -Recurse -Filter "*dialog*.tsx" | Select-Object FullName

# Or manually check these files:
src/components/search-dialog.tsx
src/components/orders/refund-dialog.tsx
src/components/orders/cancel-order-dialog.tsx
src/components/product/bulk-import-dialog.tsx
src/components/reviews/review-detail-dialog.tsx
src/components/reviews/delete-review-dialog.tsx
src/components/product/product-export-dialog.tsx
src/components/webhooks/create-webhook-dialog.tsx
src/components/integrations/connect-integration-dialog.tsx
src/components/create-category-dialog.tsx
src/components/create-brand-dialog.tsx
src/components/emails/preview-email-dialog.tsx
src/components/emails/edit-email-template-dialog.tsx
src/components/coupons/create-coupon-dialog.tsx
src/components/customers/delete-customer-dialog.tsx
src/components/customers/customer-dialog.tsx
src/components/customers/customer-detail-dialog.tsx
src/components/admin/activity-detail-dialog.tsx
src/components/inventory/inventory-history-dialog.tsx
src/components/inventory/bulk-import-dialog.tsx
```

### Check Each Dialog For:
```typescript
// ✅ Good - Has both Title and Description
<DialogContent>
  <DialogHeader>
    <DialogTitle>Dialog Title</DialogTitle>
    <DialogDescription>Description text</DialogDescription>
  </DialogHeader>
</DialogContent>

// ⚠️ Warning - Missing Description (add it)
<DialogContent>
  <DialogHeader>
    <DialogTitle>Dialog Title</DialogTitle>
    {/* Add DialogDescription here */}
  </DialogHeader>
</DialogContent>

// ❌ Error - Missing Title (must add)
<DialogContent>
  {/* Missing DialogHeader, DialogTitle, and DialogDescription */}
</DialogContent>
```

### Quick Fix Template
```typescript
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

// If title should be hidden
<DialogHeader>
  <VisuallyHidden>
    <DialogTitle>Descriptive Title</DialogTitle>
  </VisuallyHidden>
  <DialogDescription>
    What this dialog does
  </DialogDescription>
</DialogHeader>

// Or use sr-only class
<DialogDescription className="sr-only">
  Screen reader only description
</DialogDescription>
```

---

## 📊 Priority 3: Production Monitoring

### Health Check Endpoint (CREATED ✅)
```bash
# Check system health
curl https://www.codestormhub.live/api/health

# Expected response
{
  "status": "healthy",
  "checks": {
    "database": { "status": "healthy" },
    "auth": { "status": "healthy" },
    "env": { "status": "healthy" }
  }
}
```

### Vercel Logs
```bash
# View recent logs
vercel logs https://www.codestormhub.live --limit=50

# Follow live logs
vercel logs https://www.codestormhub.live --follow

# Filter by function
vercel logs https://www.codestormhub.live --limit=50 --function=api/integrations
```

### Add Logging to Critical Paths
```typescript
import { apiLogger } from '@/lib/logger';

// In API routes
export const GET = apiHandler(
  { permission: 'products:read' },
  async (request: NextRequest) => {
    apiLogger.info({ path: '/api/products' }, 'API request started');
    
    try {
      const products = await prisma.product.findMany();
      apiLogger.info({ count: products.length }, 'Products fetched');
      return createSuccessResponse({ data: products });
    } catch (error) {
      apiLogger.error({ error }, 'Failed to fetch products');
      throw error;
    }
  }
);
```

---

## 🔧 Deployment Checklist

### Before Deploying
- [ ] Run `npm run type-check` (must pass)
- [ ] Run `npm run lint` (must pass)
- [ ] Run `npm run build` (must complete)
- [ ] Test locally with `npm run dev`
- [ ] Review changes with `git diff`

### Deploy to Production
```bash
# Option 1: Push to Git (auto-deploy)
git add .
git commit -m "fix: correct API permissions and add health check"
git push origin main

# Option 2: Manual deploy
vercel --prod
```

### After Deployment
- [ ] Check Vercel deployment status
- [ ] Test `/api/health` endpoint
- [ ] Test `/api/integrations` endpoint
- [ ] Check Vercel logs for errors
- [ ] Verify no 403 errors in logs

---

## 🐛 Debugging Commands

### Local Development
```bash
# Start dev server
npm run dev

# Build production locally
npm run build

# Check types
npm run type-check

# Lint code
npm run lint

# Reset database (CAREFUL!)
npm run prisma:reset
```

### Production Debugging
```bash
# Check deployment status
vercel ls

# View environment variables
vercel env ls

# Pull environment variables
vercel env pull .env.production

# Check logs with filters
vercel logs --limit=100 --since=30m

# Stream logs
vercel logs --follow
```

### Database Debugging
```bash
# Generate Prisma client
npm run prisma:generate

# Check migrations
npx prisma migrate status

# View database in Prisma Studio
npm run prisma:studio
```

---

## 📝 Common Issues & Solutions

### Issue: "Permission denied" on API route
**Solution:** Check permission name matches `src/lib/permissions.ts`
```typescript
// Wrong
{ permission: 'admin:integrations:read' }

// Correct
{ permission: 'integrations:read' }
```

### Issue: Dialog accessibility warning
**Solution:** Add DialogTitle and DialogDescription
```typescript
<DialogHeader>
  <DialogTitle>Title</DialogTitle>
  <DialogDescription>Description</DialogDescription>
</DialogHeader>
```

### Issue: 500 error on API route
**Solution:** Check Vercel logs
```bash
vercel logs --limit=50 --function=api/your-route
```

### Issue: Environment variables not working
**Solution:** Verify in Vercel dashboard
1. Go to Project Settings → Environment Variables
2. Ensure all variables are set for "Production"
3. Redeploy after changes

### Issue: Database connection failed
**Solution:** Check DATABASE_URL
```bash
# Verify connection string format
postgresql://user:password@host:5432/database?sslmode=require
```

---

## 📚 Documentation References

- [PRODUCTION_ISSUES_SOLUTIONS.md](./PRODUCTION_ISSUES_SOLUTIONS.md) - Full guide
- [Next.js 16 Docs](https://nextjs.org/docs)
- [Vercel Logs](https://vercel.com/docs/observability/logs)
- [Radix UI Dialog](https://www.radix-ui.com/primitives/docs/components/dialog)

---

**Last Updated:** January 18, 2026  
**Next Review:** After deploying fixes
