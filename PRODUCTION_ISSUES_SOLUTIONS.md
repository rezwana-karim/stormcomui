# Production Issues: Comprehensive Solutions Guide
**Next.js 16 + React 19 + Vercel Deployment**

## Table of Contents
1. [Zustand Deprecation Warning](#1-zustand-deprecation-warning)
2. [Dialog Accessibility Errors](#2-dialog-accessibility-errors)
3. [API 403 Error on /api/integrations](#3-api-403-error-on-apiintegrations)
4. [Generic Server Component Errors](#4-generic-server-component-errors)

---

## 1. Zustand Deprecation Warning

### ✅ Current Status: Already Fixed
Your codebase is already using the correct named import pattern:

**File:** `src/lib/stores/cart-store.ts` (Line 9)
```typescript
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
```

### Migration Guide (For Reference)

#### ❌ Deprecated Pattern (Pre-v4)
```typescript
import create from 'zustand'  // Default export - DEPRECATED
```

#### ✅ Correct Pattern (v4+)
```typescript
import { create } from 'zustand'  // Named export - CORRECT
```

### Your Current Implementation
**Zustand version:** 5.0.9 (latest stable)

**Cart Store Implementation:**
```typescript
// src/lib/stores/cart-store.ts
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export const useCart = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      storeSlug: null,
      // ... actions
    }),
    {
      name: 'cart-global-state',
      storage: createJSONStorage(() => {
        if (typeof window !== 'undefined') {
          return localStorage;
        }
        return {
          getItem: () => null,
          setItem: () => {},
          removeItem: () => {},
        };
      }),
      partialize: (state) => ({ storeSlug: state.storeSlug }),
    }
  )
);
```

### Next.js 16 App Router Best Practices

✅ **SSR Safety Pattern (Already Implemented)**
```typescript
storage: createJSONStorage(() => {
  if (typeof window !== 'undefined') {
    return localStorage;
  }
  // Return a no-op storage for SSR
  return {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
  };
}),
```

✅ **Selector Pattern for Performance (Already Used)**
```typescript
// In components
const addItem = useCart((state) => state.addItem);
const items = useCart((state) => state.items);
```

### Additional Recommendations

#### 1. Add Devtools Support (Optional)
```typescript
import { create } from 'zustand';
import { devtools, persist, createJSONStorage } from 'zustand/middleware';

export const useCart = create<CartStore>()(
  devtools(
    persist(
      (set, get) => ({ /* ... */ }),
      {
        name: 'cart-global-state',
        // ... storage config
      }
    ),
    { name: 'CartStore' }
  )
);
```

#### 2. TypeScript Strict Mode (Already Configured)
Your types are correctly defined with interfaces:
```typescript
interface CartState { /* ... */ }
interface CartActions { /* ... */ }
type CartStore = CartState & CartActions;
```

### Migration Checklist
- [x] Using named import `import { create } from 'zustand'`
- [x] Using middleware from `'zustand/middleware'`
- [x] SSR-safe storage implementation
- [x] TypeScript types properly defined
- [x] Selector pattern for performance
- [ ] Optional: Add devtools for debugging

---

## 2. Dialog Accessibility Errors

### Problem
shadcn/ui Dialog components require:
- `DialogTitle` for screen readers (mandatory)
- `DialogDescription` or `aria-describedby` (recommended)

### Affected Components
Based on codebase analysis, check these dialogs:

```bash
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

### Solution Patterns

#### Pattern 1: Standard Dialog with Title and Description
```typescript
<Dialog open={open} onOpenChange={onOpenChange}>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Create New Product</DialogTitle>
      <DialogDescription>
        Add a new product to your store inventory.
      </DialogDescription>
    </DialogHeader>
    {/* Dialog body */}
  </DialogContent>
</Dialog>
```

#### Pattern 2: Visually Hidden Title (For Design Constraints)
When design requires no visible title, use `VisuallyHidden`:

```typescript
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';

<Dialog open={open} onOpenChange={onOpenChange}>
  <DialogContent>
    <DialogHeader>
      <VisuallyHidden>
        <DialogTitle>Product Search</DialogTitle>
      </VisuallyHidden>
      <DialogDescription>
        Search for products, orders, or customers
      </DialogDescription>
    </DialogHeader>
    {/* Dialog body */}
  </DialogContent>
</Dialog>
```

#### Pattern 3: Custom aria-describedby (Advanced)
```typescript
<Dialog open={open} onOpenChange={onOpenChange}>
  <DialogContent aria-describedby="dialog-description">
    <DialogHeader>
      <DialogTitle>Confirm Deletion</DialogTitle>
      {/* No DialogDescription component */}
    </DialogHeader>
    <div id="dialog-description">
      This action cannot be undone. Are you sure?
    </div>
  </DialogContent>
</Dialog>
```

### Example Fix: search-dialog.tsx

**Before (Potentially Missing):**
```typescript
<CommandDialog open={open} onOpenChange={setOpen}>
  <CommandInput placeholder="Search..." />
  {/* ... content */}
</CommandDialog>
```

**After (Fixed):**
```typescript
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';

<CommandDialog open={open} onOpenChange={setOpen}>
  <VisuallyHidden>
    <DialogTitle>Search Dialog</DialogTitle>
  </VisuallyHidden>
  <DialogDescription className="sr-only">
    Search for products, orders, customers, or pages
  </DialogDescription>
  <CommandInput placeholder="Search..." />
  {/* ... content */}
</CommandDialog>
```

### Good Examples in Your Codebase

✅ **store-form-dialog.tsx** (Already Correct)
```typescript
<DialogHeader>
  <DialogTitle>Connect {integration.name}</DialogTitle>
  <DialogDescription>{integration.description}</DialogDescription>
</DialogHeader>
```

✅ **delete-store-dialog.tsx** (Uses AlertDialog - Correct)
```typescript
<AlertDialogHeader>
  <AlertDialogTitle>Are you sure?</AlertDialogTitle>
  <AlertDialogDescription>
    This will permanently delete <strong>{store.name}</strong>...
  </AlertDialogDescription>
</AlertDialogHeader>
```

### Automated Fix Script

```typescript
// scripts/fix-dialog-accessibility.ts
import { promises as fs } from 'fs';
import { glob } from 'glob';

async function fixDialogs() {
  const files = await glob('src/**/*dialog*.tsx');
  
  for (const file of files) {
    let content = await fs.readFile(file, 'utf-8');
    
    // Check if file has Dialog or CommandDialog
    if (!content.includes('Dialog')) continue;
    
    // Check if DialogTitle is missing
    const hasDialogTitle = content.includes('DialogTitle');
    const hasDialogDescription = content.includes('DialogDescription');
    
    if (!hasDialogTitle || !hasDialogDescription) {
      console.log(`⚠️  ${file} missing accessibility components`);
      // Add manual review flag
    }
  }
}

fixDialogs();
```

### Next Steps
1. Run ESLint with a11y plugin:
```bash
npm install --save-dev eslint-plugin-jsx-a11y
```

2. Add to `eslint.config.mjs`:
```javascript
import jsxA11y from 'eslint-plugin-jsx-a11y';

export default [
  {
    plugins: {
      'jsx-a11y': jsxA11y,
    },
    rules: {
      'jsx-a11y/dialog-has-title': 'error',
      'jsx-a11y/dialog-has-description': 'warn',
    },
  },
];
```

3. Run audit:
```bash
npm run lint
```

---

## 3. API 403 Error on /api/integrations

### Root Cause Analysis

**File:** `src/app/api/integrations/route.ts`

**Current Implementation:**
```typescript
export const GET = apiHandler(
  { permission: 'admin:integrations:read' },  // ← ISSUE HERE
  async (request: NextRequest) => {
    // ...
  }
);

export const POST = apiHandler(
  { permission: 'admin:integrations:create' },  // ← ISSUE HERE
  async (request: NextRequest) => {
    // ...
  }
);
```

### The Problem
The permission `admin:integrations:read` does NOT exist in your permission system.

**File:** `src/lib/permissions.ts`

Your permission definitions use different naming:
```typescript
ADMIN: [
  // ... other permissions
  'integrations:*',  // ✅ This exists
  // NOT 'admin:integrations:read' ❌
],
```

### Solution Options

#### Option 1: Fix Permission Names (Recommended)
Update the API routes to use the correct permission format:

```typescript
// src/app/api/integrations/route.ts

export const GET = apiHandler(
  { permission: 'integrations:read' },  // ✅ Fixed
  async (request: NextRequest) => {
    const { searchParams } = new URL(request.url);
    const connected = searchParams.get('connected');

    let integrations = mockIntegrations;
    if (connected === 'true') {
      integrations = integrations.filter((i) => i.connected);
    } else if (connected === 'false') {
      integrations = integrations.filter((i) => !i.connected);
    }

    return createSuccessResponse({
      data: integrations,
      meta: {
        total: integrations.length,
        connected: mockIntegrations.filter((i) => i.connected).length,
      },
    });
  }
);

export const POST = apiHandler(
  { permission: 'integrations:create' },  // ✅ Fixed
  async (request: NextRequest) => {
    const body = await request.json();
    const { type, settings } = connectIntegrationSchema.parse(body);

    const integration = {
      id: `int_${Date.now()}`,
      type,
      name: type.charAt(0).toUpperCase() + type.slice(1),
      connected: true,
      connectedAt: new Date().toISOString(),
      status: 'active',
      settings: settings || {},
    };

    return createSuccessResponse({
      message: 'Integration connected',
      data: integration,
    }, 201);
  }
);
```

**Also fix:** `src/app/api/integrations/[id]/route.ts`
```typescript
export const GET = apiHandler(
  { permission: 'integrations:read' },  // ✅ Fixed
  async (request: NextRequest, context) => { /* ... */ }
);

export const PATCH = apiHandler(
  { permission: 'integrations:update' },  // ✅ Fixed
  async (request: NextRequest, context) => { /* ... */ }
);

export const DELETE = apiHandler(
  { permission: 'integrations:delete' },  // ✅ Fixed
  async (request: NextRequest, context) => { /* ... */ }
);
```

#### Option 2: Add Missing Permissions (Alternative)
If you want to keep `admin:integrations:*` pattern, add to `permissions.ts`:

```typescript
// src/lib/permissions.ts

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  ADMIN: [
    // ... existing permissions
    'admin:integrations:read',
    'admin:integrations:create',
    'admin:integrations:update',
    'admin:integrations:delete',
  ],
  OWNER: [
    // ... existing permissions
    'admin:integrations:read',
    'admin:integrations:create',
    'admin:integrations:update',
    'admin:integrations:delete',
  ],
};
```

### Who Should Have Access?

Based on your permission model:
- ✅ `SUPER_ADMIN` - Has `'*'` (all permissions)
- ✅ `OWNER` - Has `'integrations:*'`
- ✅ `ADMIN` - Has `'integrations:*'`
- ❌ Other roles - NO access

### Testing the Fix

#### 1. Local Testing
```bash
# Start dev server
npm run dev

# In another terminal, test the endpoint
curl -X GET http://localhost:3000/api/integrations \
  -H "Cookie: next-auth.session-token=YOUR_SESSION_TOKEN"
```

#### 2. Production Testing (Vercel)
```bash
# Check Vercel logs
vercel logs https://www.codestormhub.live --follow=false --limit=50

# Look for:
# ✅ "Permission check passed: integrations:read"
# ❌ "Permission denied: admin:integrations:read"
```

#### 3. Verify User Role
```javascript
// src/app/api/integrations/debug/route.ts (temporary debug endpoint)
import { NextRequest } from 'next/server';
import { apiHandler, createSuccessResponse } from '@/lib/api-middleware';

export const GET = apiHandler(
  { skipAuth: true }, // Temporary - remove after debugging
  async (request: NextRequest) => {
    const session = await getServerSession(authOptions);
    
    return createSuccessResponse({
      authenticated: !!session,
      user: session?.user,
      // This will show what permissions the user has
    });
  }
);
```

Access: `https://www.codestormhub.live/api/integrations/debug`

### Environment Variables Check

Ensure your production `.env` has:
```bash
# NextAuth Configuration
NEXTAUTH_URL=https://www.codestormhub.live
NEXTAUTH_SECRET=your-production-secret-here

# Database
DATABASE_URL=your-production-postgres-url

# Email (Resend)
RESEND_API_KEY=re_your_production_key
EMAIL_FROM=noreply@codestormhub.live
```

### Vercel Environment Variables
1. Go to Vercel Dashboard → Your Project → Settings → Environment Variables
2. Ensure all variables are set for **Production** environment
3. Redeploy after changes:
```bash
vercel --prod
```

### Common 403 Causes in Production

#### Cause 1: Session Not Being Read
**Symptom:** Works in dev, fails in production

**Fix:** Check `NEXTAUTH_URL` matches production domain exactly:
```bash
# Wrong
NEXTAUTH_URL=http://localhost:3000

# Correct
NEXTAUTH_URL=https://www.codestormhub.live
```

#### Cause 2: Database Connection
**Symptom:** 403 because user lookup fails

**Debug:**
```typescript
// Add logging to api-middleware.ts (line ~100)
export async function requireAuth(request: NextRequest) {
  const session = await getServerSession(authOptions);
  
  console.log('[requireAuth] Session:', session ? 'found' : 'not found');
  console.log('[requireAuth] User ID:', session?.user?.id);
  
  if (!session?.user?.id) {
    console.error('[requireAuth] No session or user ID');
    return createErrorResponse('Unauthorized', 401);
  }
  
  return session;
}
```

Check Vercel logs for output.

#### Cause 3: Cookie Domain Mismatch
**NextAuth cookies** must match your domain:

```typescript
// src/lib/auth.ts
export const authOptions: NextAuthOptions = {
  // ... existing config
  cookies: {
    sessionToken: {
      name: `${process.env.NODE_ENV === 'production' ? '__Secure-' : ''}next-auth.session-token`,
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
        domain: process.env.NODE_ENV === 'production' ? '.codestormhub.live' : undefined,
      },
    },
  },
};
```

---

## 4. Generic Server Component Errors

### Understanding Production Error Hiding

Next.js 16 **hides error details** in production for security:

```typescript
// In development:
Error: Cannot read property 'name' of undefined
  at ProductCard (src/components/ProductCard.tsx:25:15)

// In production:
Application error: a server error has occurred
```

### Strategies to Debug Production Errors

#### Strategy 1: Enable Detailed Logging (Recommended)

**Create:** `src/lib/logger.ts`
```typescript
import pino from 'pino';

const isDev = process.env.NODE_ENV === 'development';
const logLevel = process.env.LOG_LEVEL || (isDev ? 'debug' : 'info');

export const logger = pino({
  level: logLevel,
  transport: isDev
    ? { target: 'pino-pretty', options: { colorize: true } }
    : undefined,
  formatters: {
    level: (label) => ({ level: label }),
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});

// Specialized loggers
export const apiLogger = logger.child({ context: 'api' });
export const dbLogger = logger.child({ context: 'database' });
export const authLogger = logger.child({ context: 'auth' });
```

**Install:**
```bash
npm install pino pino-pretty
```

**Use in Components:**
```typescript
// src/app/dashboard/products/page.tsx
import { logger } from '@/lib/logger';

export default async function ProductsPage() {
  try {
    const products = await prisma.product.findMany({
      where: { deletedAt: null },
    });
    
    logger.info({ count: products.length }, 'Products fetched successfully');
    
    return <ProductsList products={products} />;
  } catch (error) {
    logger.error({ error }, 'Failed to fetch products');
    throw error; // Re-throw for Next.js error boundary
  }
}
```

#### Strategy 2: Use Vercel Logs

**Access logs:**
```bash
# Real-time logs
vercel logs https://www.codestormhub.live --follow

# Last 100 logs
vercel logs https://www.codestormhub.live --limit=100

# Filter by function
vercel logs https://www.codestormhub.live --limit=50 --function=api/products

# Since timestamp
vercel logs https://www.codestormhub.live --since=2025-01-18T10:00:00Z
```

**Via Vercel Dashboard:**
1. Go to Project → Deployments
2. Click on specific deployment
3. Click "View Function Logs"
4. Filter by status (500, 403, etc.)

#### Strategy 3: Sentry Error Tracking

**Install:**
```bash
npm install @sentry/nextjs
```

**Initialize:** (Run automatically)
```bash
npx @sentry/wizard@latest -i nextjs
```

**Configure:** `sentry.server.config.ts`
```typescript
import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 1.0,
  
  // Don't send errors in development
  enabled: process.env.NODE_ENV === 'production',
  
  beforeSend(event, hint) {
    // Filter out sensitive data
    if (event.request?.cookies) {
      delete event.request.cookies;
    }
    return event;
  },
});
```

**Add to Vercel:**
```bash
# Environment variable
SENTRY_DSN=https://...@sentry.io/...
```

#### Strategy 4: Custom Error Boundary

**Create:** `src/components/error-boundary.tsx`
```typescript
'use client';

import { useEffect } from 'react';
import { logger } from '@/lib/logger';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log error to your logging service
    logger.error({
      error: error.message,
      stack: error.stack,
      digest: error.digest,
    }, 'Error boundary caught error');
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center">
      <h2 className="text-2xl font-bold mb-4">Something went wrong!</h2>
      {process.env.NODE_ENV === 'development' && (
        <pre className="bg-red-50 p-4 rounded text-sm max-w-2xl overflow-auto">
          {error.message}
          {error.stack}
        </pre>
      )}
      <button
        onClick={reset}
        className="mt-4 px-4 py-2 bg-blue-500 text-white rounded"
      >
        Try again
      </button>
    </div>
  );
}
```

**Add to:** `src/app/dashboard/error.tsx` (and other route segments)

#### Strategy 5: Monitoring with Vercel Analytics

**Install:**
```bash
npm install @vercel/analytics
```

**Add to:** `src/app/layout.tsx`
```typescript
import { Analytics } from '@vercel/analytics/react';

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
```

#### Strategy 6: Health Check Endpoint

**Create:** `src/app/api/health/route.ts`
```typescript
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const checks = {
    timestamp: new Date().toISOString(),
    status: 'healthy',
    checks: {
      database: 'unknown',
      auth: 'unknown',
    },
  };

  try {
    // Check database
    await prisma.$queryRaw`SELECT 1`;
    checks.checks.database = 'healthy';
  } catch (error) {
    checks.checks.database = 'unhealthy';
    checks.status = 'degraded';
  }

  try {
    // Check auth
    const { getServerSession } = await import('next-auth/next');
    const { authOptions } = await import('@/lib/auth');
    await getServerSession(authOptions);
    checks.checks.auth = 'healthy';
  } catch (error) {
    checks.checks.auth = 'unhealthy';
    checks.status = 'degraded';
  }

  return Response.json(checks, {
    status: checks.status === 'healthy' ? 200 : 503,
  });
}
```

**Monitor:**
```bash
curl https://www.codestormhub.live/api/health
```

### Common Server Component Issues

#### Issue 1: Hydration Mismatch
**Symptom:** White screen, "Text content does not match" error

**Cause:** Server-rendered HTML differs from client

**Fix:**
```typescript
// ❌ Wrong - Date will differ between server and client
<div>Current time: {new Date().toLocaleString()}</div>

// ✅ Correct - Use client component
'use client';
import { useState, useEffect } from 'react';

export function ClientTime() {
  const [time, setTime] = useState<string>('');
  
  useEffect(() => {
    setTime(new Date().toLocaleString());
  }, []);
  
  return <div>Current time: {time || 'Loading...'}</div>;
}
```

#### Issue 2: Accessing Browser APIs in Server Components
**Symptom:** `window is not defined`, `localStorage is not defined`

**Fix:**
```typescript
// ❌ Wrong
export default function ServerComponent() {
  const theme = localStorage.getItem('theme'); // Error!
  // ...
}

// ✅ Correct - Use client component
'use client';
export default function ClientComponent() {
  const theme = typeof window !== 'undefined' 
    ? localStorage.getItem('theme') 
    : null;
  // ...
}
```

#### Issue 3: Async Component Data Fetching
**Symptom:** Data not loading, errors in Vercel logs

**Debug:**
```typescript
export default async function ProductsPage() {
  console.log('[ProductsPage] Starting data fetch');
  
  try {
    const products = await prisma.product.findMany({
      where: { deletedAt: null },
      take: 100, // Limit for debugging
    });
    
    console.log('[ProductsPage] Fetched products:', products.length);
    
    if (products.length === 0) {
      console.warn('[ProductsPage] No products found');
    }
    
    return <ProductsList products={products} />;
  } catch (error) {
    console.error('[ProductsPage] Error:', error);
    throw error;
  }
}
```

### Production Debugging Checklist

- [ ] Check Vercel deployment logs
- [ ] Verify environment variables are set
- [ ] Test API routes with curl/Postman
- [ ] Add logging to critical paths
- [ ] Set up Sentry or error tracking
- [ ] Create health check endpoint
- [ ] Review Next.js build output for errors
- [ ] Check browser console (client errors)
- [ ] Verify database connectivity
- [ ] Test with production data locally

### Immediate Actions

1. **Check Vercel logs NOW:**
```bash
vercel logs https://www.codestormhub.live --follow=false --limit=100
```

2. **Add temporary debug logging:**
```typescript
// src/app/layout.tsx or critical Server Components
console.log('[PROD DEBUG] Component rendering:', new Date().toISOString());
```

3. **Create health endpoint:**
```bash
# Copy the health check code above
# Deploy and test:
curl https://www.codestormhub.live/api/health
```

4. **Enable source maps** (already configured in `next.config.ts`):
```typescript
// Verify this is present:
experimental: {
  productionSourceMaps: true, // Already enabled
}
```

---

## Summary of Fixes

### Immediate Actions Required

1. **✅ Zustand** - Already fixed, no action needed
2. **⚠️ Dialogs** - Audit and add `DialogTitle`/`DialogDescription` to all dialogs
3. **🔴 API 403** - Fix permission names in `src/app/api/integrations/*.ts`
4. **🔵 Production Errors** - Add logging and monitoring

### Files to Modify

```bash
# Priority 1: Fix 403 Error
src/app/api/integrations/route.ts
src/app/api/integrations/[id]/route.ts

# Priority 2: Add Logging
src/lib/logger.ts (create new)
src/app/api/health/route.ts (create new)

# Priority 3: Fix Dialogs (audit these files)
src/components/search-dialog.tsx
src/components/**/*-dialog.tsx (all dialog files)
```

### Deployment Commands

```bash
# 1. Make changes locally
# 2. Test locally
npm run dev

# 3. Build and verify
npm run build

# 4. Deploy to Vercel
vercel --prod

# 5. Check logs
vercel logs https://www.codestormhub.live --follow
```

### Monitoring Setup

```bash
# Install monitoring tools
npm install pino pino-pretty @sentry/nextjs @vercel/analytics

# Initialize Sentry
npx @sentry/wizard@latest -i nextjs

# Add environment variables in Vercel
SENTRY_DSN=...
LOG_LEVEL=info
```

---

## Additional Resources

- [Next.js 16 Documentation](https://nextjs.org/docs)
- [Zustand v4 Migration Guide](https://github.com/pmndrs/zustand/blob/main/docs/migrations/migrating-to-v4.md)
- [Radix UI Dialog Accessibility](https://www.radix-ui.com/primitives/docs/components/dialog#accessibility)
- [Vercel Logs Documentation](https://vercel.com/docs/observability/logs)
- [NextAuth Production Checklist](https://next-auth.js.org/deployment)

---

**Document Version:** 1.0  
**Last Updated:** January 18, 2026  
**Next Review:** After implementing Priority 1 & 2 fixes
