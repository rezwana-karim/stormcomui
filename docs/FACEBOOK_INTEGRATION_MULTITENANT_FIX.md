# Facebook Integration Multi-Tenant Fix

## Problem Summary

The Facebook integration OAuth flow was failing to find the integration record after successful authentication due to a **multi-tenant query ambiguity**.

### Symptoms
- ✅ OAuth callback successfully creates `FacebookIntegration` with `pageId`, `pageName`, `isActive=true`
- ✅ Redirects to success URL `/dashboard/integrations/facebook?success=true`
- ❌ Status API returns `connected: false` (can't find the integration)

## Root Cause Analysis

### The Multi-Tenancy Bug

Both the **OAuth initiate** and **status API** endpoints used `findFirst()` without specifying which organization to query:

```typescript
// BEFORE: Ambiguous query returns ARBITRARY membership
const membership = await prisma.membership.findFirst({
  where: { userId: session.user.id },  // ⚠️ No organizationId specified
  include: { organization: { include: { store: { ... } } } }
});
```

**Problem:** If a user has memberships in multiple organizations:
1. OAuth **initiate** creates integration for Organization A's store
2. Status API's `findFirst()` might return Organization B's membership
3. Result: Integration exists but isn't found!

### Why It's Critical

According to the repository's **Copilot Instructions**, this is a multi-tenant SaaS:
> **Multi-Tenancy**: ALWAYS filter queries by BOTH `userId` AND `organizationId` (or `slug`) to prevent data leakage

The Facebook integration APIs violated this principle by using `findFirst()` without organizational context.

## Solution Implemented

### 1. Status API Fix ([src/app/api/facebook/integration/status/route.ts](src/app/api/facebook/integration/status/route.ts))

**Added required query parameters:**
```typescript
// AFTER: Explicit organization targeting
const { searchParams } = new URL(request.url);
const organizationId = searchParams.get('organizationId');
const slug = searchParams.get('slug');

if (!organizationId && !slug) {
  return NextResponse.json(
    { error: 'organizationId or slug parameter required' },
    { status: 400 }
  );
}

const membership = await prisma.membership.findFirst({
  where: {
    userId: session.user.id,
    ...(organizationId ? { organizationId } : {}),
    ...(slug ? { organization: { slug } } : {}),
  },
  // ... rest of query
});
```

**API Contract:**
- **GET** `/api/facebook/integration/status?organizationId={id}`
- **GET** `/api/facebook/integration/status?slug={slug}`
- **Returns 400** if neither parameter is provided

### 2. OAuth Initiate Fix ([src/app/api/facebook/auth/initiate/route.ts](src/app/api/facebook/auth/initiate/route.ts))

**Added POST handler with organizationId in request body:**
```typescript
// Parse request body for organizationId/slug (POST only)
let body: { organizationId?: string; slug?: string } = {};
if (isPost) {
  try {
    body = await req.json();
  } catch {
    // Body is optional, will use first store if not provided
  }
}

const store = await prisma.store.findFirst({
  where: {
    ...(organizationId ? { organizationId } : {}),
    ...(slug ? { organization: { slug } } : {}),
    organization: {
      memberships: { some: { userId: session.user.id } }
    }
  }
});
```

**API Contract:**
- **GET** `/api/facebook/auth/initiate` (backward compatible, uses first store)
- **POST** `/api/facebook/auth/initiate` with body `{ organizationId: "..." }`
- **Returns:** `{ url: "https://facebook.com/...", accessLevel, redirectUri, scopes }`

### 3. Client Component Updates

#### Server Component ([src/app/dashboard/integrations/facebook/page.tsx](src/app/dashboard/integrations/facebook/page.tsx))

**Added organization context:**
```typescript
import { getCurrentOrganizationId } from '@/lib/get-current-user';

// Get current organization context (REQUIRED for multi-tenant queries)
const organizationId = await getCurrentOrganizationId();

if (!organizationId) {
  redirect('/onboarding');
}

// Pass organizationId to status API
const integrationResponse = await fetch(
  `/api/facebook/integration/status?organizationId=${organizationId}`,
  { cache: 'no-store' }
);
```

#### Client Component ([src/components/integrations/facebook-connection-dialog.tsx](src/components/integrations/facebook-connection-dialog.tsx))

**Fetch organizationId and POST to initiate:**
```typescript
// Fetch organizationId on mount
useEffect(() => {
  async function fetchOrganizationId() {
    const response = await fetch('/api/organizations');
    const data = await response.json();
    if (data.length > 0) {
      setOrganizationId(data[0].id);
    }
  }
  fetchOrganizationId();
}, []);

// POST to initiate with organizationId
const handleOAuthConnect = async () => {
  const response = await fetch('/api/facebook/auth/initiate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ organizationId }),
  });
  
  const data = await response.json();
  if (data.url) {
    window.location.href = data.url;  // Redirect to Facebook
  }
};
```

## Database Relationship Chain

```
User
  ↓ userId
Membership (+ organizationId)
  ↓ organizationId
Organization
  ↓ organizationId (unique constraint)
Store
  ↓ storeId (unique constraint)
FacebookIntegration (+ pageId, pageName, isActive)
```

**Key Relationships:**
- `Store.organizationId` → `Organization.id` (unique, 1:1)
- `FacebookIntegration.storeId` → `Store.id` (unique, 1:1)
- `Membership` → Many-to-Many between User and Organization

## Diagnostic Tools

### 1. Diagnostic Script

Run the diagnostic script to analyze the relationship chain:

```bash
node scripts/diagnose-facebook-integration.mjs <userId>
```

**Output:**
- Lists all user memberships
- Shows which organizations have stores
- Checks FacebookIntegration records
- Simulates status API query
- Identifies multi-tenancy issues
- Detects orphaned integrations with pending OAuth state

### 2. Database Queries

**Check user's organizations:**
```sql
SELECT m.*, o.name, o.slug, s.id as store_id
FROM "Membership" m
JOIN "Organization" o ON m."organizationId" = o.id
LEFT JOIN "Store" s ON o.id = s."organizationId"
WHERE m."userId" = 'USER_ID';
```

**Check integration for specific store:**
```sql
SELECT fi.*, s.name as store_name, o.name as org_name
FROM "FacebookIntegration" fi
JOIN "Store" s ON fi."storeId" = s.id
JOIN "Organization" o ON s."organizationId" = o.id
WHERE s.id = 'STORE_ID';
```

**Find orphaned integrations:**
```sql
SELECT fi.*, s.name as store_name, o.name as org_name
FROM "FacebookIntegration" fi
JOIN "Store" s ON fi."storeId" = s.id
JOIN "Organization" o ON s."organizationId" = o.id
WHERE fi."oauthState" IS NOT NULL
  AND fi."pageId" = '';
```

## Testing Checklist

### Single-Tenant User (1 Organization)
- [ ] User can initiate OAuth flow
- [ ] Callback creates integration successfully
- [ ] Status API finds the integration
- [ ] Integration page displays connection status

### Multi-Tenant User (2+ Organizations)
- [ ] User selects organization before connecting
- [ ] OAuth flow targets correct organization
- [ ] Status API requires organizationId parameter
- [ ] Integration is isolated per organization
- [ ] Switching organizations shows correct status

### Edge Cases
- [ ] User with no organizations → Redirect to onboarding
- [ ] User with store but no integration → Show "Not Connected"
- [ ] User with pending OAuth state → Allow retry
- [ ] User with expired token → Show reconnect prompt

## Migration Notes

### Backward Compatibility
- **GET** `/api/facebook/auth/initiate` still works (uses first store)
- Existing integrations remain functional
- No database schema changes required

### Breaking Changes
- Status API now **requires** `organizationId` or `slug` parameter
- Client code must provide organizational context

### Deployment Steps
1. Deploy API changes (backward compatible)
2. Update client components to pass organizationId
3. Test with single-tenant users
4. Test with multi-tenant users
5. Run diagnostic script on production data

## Related Documentation

- **Copilot Instructions:** [.github/copilot-instructions.md](.github/copilot-instructions.md)
  - Multi-tenancy guidelines (line 136-139)
  - Database layer security (line 140-144)
- **Database Schema:** [prisma/schema.prisma](prisma/schema.prisma)
  - Membership model (line 155-167)
  - Store model (line 273-341)
  - FacebookIntegration model (line 1279-1324)
- **Helper Functions:** [src/lib/get-current-user.ts](src/lib/get-current-user.ts)
  - `getCurrentOrganizationId()` (line 228-250)
  - `getCurrentStoreId()` (line 63-85)

## Lessons Learned

1. **Always specify organizational context** in multi-tenant queries
2. **Never use `findFirst()` without explicit filters** when multiple matches are possible
3. **Pass organizationId explicitly** instead of relying on "first" or "default" logic
4. **Test with multiple memberships** to catch multi-tenancy bugs
5. **Use diagnostic tools** to verify relationship chains in production

## Author Notes

This fix aligns with the repository's architecture patterns:
- Multi-tenant data isolation
- Explicit organization targeting
- Server-side organization resolution via `getCurrentOrganizationId()`
- Client-side organization context via session/API

The diagnostic script helps identify similar issues in other parts of the codebase where `findFirst()` might be used ambiguously.
