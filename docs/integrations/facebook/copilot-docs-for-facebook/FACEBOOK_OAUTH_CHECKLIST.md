# Facebook OAuth Implementation Checklist

## ✅ Completed

### Core Service (oauth-service.ts)
- [x] **generateOAuthUrl()** - Generate authorization URL with CSRF protection
- [x] **exchangeCodeForToken()** - Exchange auth code for short-lived token
- [x] **exchangeForLongLivedToken()** - Get 60-day long-lived token
- [x] **getPageAccessTokens()** - Retrieve user's Facebook Pages
- [x] **validateToken()** - Check token validity and get debug info
- [x] **refreshTokenIfNeeded()** - Auto-refresh tokens before expiry
- [x] **completeOAuthFlow()** - High-level complete flow handler
- [x] **revokeAccess()** - Disconnect and cleanup integration

### Security Features
- [x] CSRF protection via secure random state
- [x] Token encryption (AES-256-CBC) via encryption.ts
- [x] appsecret_proof in all API requests
- [x] No sensitive data in error messages
- [x] TypeScript strict mode compliance

### Error Handling
- [x] Custom OAuthError class with error codes
- [x] Detailed error messages for debugging
- [x] Facebook API error detection
- [x] Rate limit detection
- [x] Token expiry detection

### Documentation
- [x] Comprehensive implementation guide (facebook-oauth-implementation.md)
- [x] Quick start guide (facebook-oauth-quick-start.md)
- [x] API route examples (facebook-oauth-api-examples.ts)
- [x] JSDoc comments for all functions
- [x] Usage examples in docs

### Integration
- [x] Uses existing encryption.ts
- [x] Uses existing graph-api-client.ts
- [x] Uses existing constants.ts
- [x] Compatible with Prisma FacebookIntegration model
- [x] Multi-tenancy support (store-scoped)

---

## 🔄 TODO for Production

### 1. State Management (CRITICAL)
Currently, OAuth state storage/retrieval is a placeholder. Implement one of:

**Option A: Redis (Recommended)**
```typescript
// src/lib/integrations/facebook/oauth-service.ts

import { redis } from '@/lib/redis';

async function storeOAuthState(state: OAuthState): Promise<void> {
  await redis.setex(
    `oauth:facebook:${state.state}`,
    600, // 10 minutes
    JSON.stringify(state)
  );
}

async function retrieveOAuthState(stateToken: string): Promise<OAuthState | null> {
  const data = await redis.get(`oauth:facebook:${stateToken}`);
  if (!data) return null;
  
  const state = JSON.parse(data);
  
  // Check expiry
  if (new Date(state.expiresAt) < new Date()) {
    await redis.del(`oauth:facebook:${stateToken}`);
    return null;
  }
  
  return state;
}
```

**Option B: Database**
```prisma
// prisma/schema.prisma

model FacebookOAuthState {
  state       String   @id
  storeId     String
  redirectUri String
  createdAt   DateTime @default(now())
  expiresAt   DateTime

  @@index([expiresAt])
}
```

```typescript
// src/lib/integrations/facebook/oauth-service.ts

async function storeOAuthState(state: OAuthState): Promise<void> {
  await prisma.facebookOAuthState.create({
    data: state,
  });
}

async function retrieveOAuthState(stateToken: string): Promise<OAuthState | null> {
  const state = await prisma.facebookOAuthState.findUnique({
    where: { state: stateToken },
  });
  
  if (!state) return null;
  
  if (state.expiresAt < new Date()) {
    await prisma.facebookOAuthState.delete({
      where: { state: stateToken },
    });
    return null;
  }
  
  return state;
}
```

**Option C: Session (Less secure)**
```typescript
import { getServerSession } from 'next-auth';

// Store in NextAuth session (requires session.strategy = "jwt")
```

---

### 2. API Routes
Copy examples from `docs/facebook-oauth-api-examples.ts` and create:

- [x] Example code provided
- [ ] `src/app/api/integrations/facebook/connect/route.ts`
- [ ] `src/app/api/integrations/facebook/callback/route.ts`
- [ ] `src/app/api/integrations/facebook/complete/route.ts`
- [ ] `src/app/api/integrations/facebook/disconnect/route.ts`
- [ ] `src/app/api/integrations/facebook/status/route.ts`

---

### 3. UI Components

**Connect Button**
```tsx
// src/components/integrations/connect-facebook-button.tsx
'use client';

import { Button } from '@/components/ui/button';
import { useState } from 'react';

export function ConnectFacebookButton({ storeId }: { storeId: string }) {
  const [loading, setLoading] = useState(false);

  const handleConnect = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/integrations/facebook/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ storeId }),
      });
      
      if (!res.ok) throw new Error('Failed to connect');
      
      const { url } = await res.json();
      window.location.href = url;
    } catch (error) {
      console.error('Connection error:', error);
      alert('Failed to connect to Facebook');
      setLoading(false);
    }
  };

  return (
    <Button onClick={handleConnect} disabled={loading}>
      {loading ? 'Connecting...' : 'Connect Facebook Shop'}
    </Button>
  );
}
```

**Page Selector**
```tsx
// src/app/dashboard/integrations/facebook/select-page/page.tsx
'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

export default function SelectFacebookPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  
  const pagesParam = searchParams.get('pages');
  const state = searchParams.get('state');
  
  const pages = pagesParam ? JSON.parse(decodeURIComponent(pagesParam)) : [];

  const handleSelectPage = async (pageId: string) => {
    setLoading(true);
    try {
      // In production, you'd retrieve the code from state storage
      const code = '...'; // TODO: Get from state storage
      const storeId = '...'; // TODO: Get from state storage
      
      const res = await fetch('/api/integrations/facebook/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, storeId, pageId }),
      });
      
      if (!res.ok) throw new Error('Failed to complete connection');
      
      router.push('/dashboard/integrations?success=facebook_connected');
    } catch (error) {
      console.error('Connection error:', error);
      alert('Failed to complete Facebook connection');
      setLoading(false);
    }
  };

  return (
    <div className="container max-w-2xl py-10">
      <h1 className="text-3xl font-bold mb-2">Select Your Facebook Page</h1>
      <p className="text-muted-foreground mb-6">
        Choose the Facebook Page you want to connect to your store.
      </p>
      
      <div className="space-y-3">
        {pages.map((page: any) => (
          <Card key={page.id} className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold">{page.name}</h3>
                {page.category && (
                  <p className="text-sm text-muted-foreground">{page.category}</p>
                )}
              </div>
              <Button
                onClick={() => handleSelectPage(page.id)}
                disabled={loading}
              >
                Select
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
```

**Integration Status**
```tsx
// src/components/integrations/facebook-integration-status.tsx
'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useEffect, useState } from 'react';

interface Integration {
  id: string;
  pageId: string;
  pageName: string;
  isActive: boolean;
  tokenValid: boolean;
  lastSyncAt?: string;
  errorCount: number;
  lastError?: string;
}

export function FacebookIntegrationStatus({ storeId }: { storeId: string }) {
  const [integration, setIntegration] = useState<Integration | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStatus();
  }, [storeId]);

  const fetchStatus = async () => {
    try {
      const res = await fetch(`/api/integrations/facebook/status?storeId=${storeId}`);
      const data = await res.json();
      
      if (data.connected) {
        setIntegration(data.integration);
      }
    } catch (error) {
      console.error('Failed to fetch status:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = async () => {
    if (!integration) return;
    
    if (!confirm('Are you sure you want to disconnect Facebook?')) return;
    
    try {
      const res = await fetch('/api/integrations/facebook/disconnect', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ integrationId: integration.id }),
      });
      
      if (!res.ok) throw new Error('Failed to disconnect');
      
      setIntegration(null);
    } catch (error) {
      console.error('Disconnect error:', error);
      alert('Failed to disconnect Facebook');
    }
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!integration) {
    return (
      <Card className="p-6">
        <h3 className="font-semibold mb-2">Facebook Shop</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Not connected
        </p>
        <ConnectFacebookButton storeId={storeId} />
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="font-semibold">Facebook Shop</h3>
          <p className="text-sm text-muted-foreground">{integration.pageName}</p>
        </div>
        <Badge variant={integration.isActive ? 'default' : 'secondary'}>
          {integration.isActive ? 'Active' : 'Inactive'}
        </Badge>
      </div>
      
      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Token:</span>
          <Badge variant={integration.tokenValid ? 'default' : 'destructive'}>
            {integration.tokenValid ? 'Valid' : 'Invalid'}
          </Badge>
        </div>
        
        {integration.lastSyncAt && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Last sync:</span>
            <span>{new Date(integration.lastSyncAt).toLocaleString()}</span>
          </div>
        )}
        
        {integration.errorCount > 0 && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Errors:</span>
            <Badge variant="destructive">{integration.errorCount}</Badge>
          </div>
        )}
        
        {integration.lastError && (
          <p className="text-destructive text-xs mt-2">
            {integration.lastError}
          </p>
        )}
      </div>
      
      <Button
        variant="outline"
        className="w-full mt-4"
        onClick={handleDisconnect}
      >
        Disconnect
      </Button>
    </Card>
  );
}
```

---

### 4. Cron Job for Token Refresh

```typescript
// src/app/api/cron/refresh-facebook-tokens/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { refreshTokenIfNeeded } from '@/lib/integrations/facebook/oauth-service';

export async function GET(req: NextRequest) {
  // Verify cron secret
  const authHeader = req.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const integrations = await prisma.facebookIntegration.findMany({
    where: { isActive: true },
  });

  const results = {
    checked: integrations.length,
    refreshed: 0,
    errors: 0,
  };

  for (const integration of integrations) {
    try {
      const updated = await refreshTokenIfNeeded(integration);
      if (updated) {
        results.refreshed++;
        console.log(`Refreshed token for integration ${integration.id}`);
      }
    } catch (error) {
      console.error(`Failed to refresh ${integration.id}:`, error);
      results.errors++;
    }
  }

  return NextResponse.json(results);
}
```

**Configure in Vercel/deployment platform:**
- Cron expression: `0 0 * * *` (daily at midnight)
- URL: `/api/cron/refresh-facebook-tokens`
- Set `CRON_SECRET` environment variable

---

### 5. Environment Variables

Add to `.env.local` (dev) and production environment:

```bash
# Facebook App Credentials
FACEBOOK_APP_ID="your-app-id"
FACEBOOK_APP_SECRET="your-app-secret"

# Token Encryption Key (generate with command below)
FACEBOOK_ENCRYPTION_KEY="64-character-hex-string"

# Optional: Webhook Verify Token
FACEBOOK_WEBHOOK_VERIFY_TOKEN="random-string"

# Cron Job Secret
CRON_SECRET="random-secret-for-cron"
```

**Generate encryption key:**
```bash
node -e "console.log(crypto.randomBytes(32).toString('hex'))"
```

---

### 6. Facebook App Configuration

1. **Create Facebook App** at https://developers.facebook.com/apps
2. **Add Products**: "Facebook Login" and "Commerce Platform"
3. **Configure OAuth Redirect URIs**:
   - Development: `http://localhost:3000/api/integrations/facebook/callback`
   - Production: `https://yourdomain.com/api/integrations/facebook/callback`
4. **Request Permissions**: Submit for review if needed
   - `pages_manage_metadata`
   - `pages_read_engagement`
   - `pages_show_list`
   - `commerce_management`
   - `catalog_management`
5. **Set up Webhooks** (optional, for order notifications)

---

### 7. Testing Checklist

- [ ] Can generate OAuth URL
- [ ] Can complete authorization flow
- [ ] State validation works (after implementing state storage)
- [ ] Can retrieve pages list
- [ ] Can select and connect page
- [ ] Token is encrypted in database
- [ ] Can validate token
- [ ] Can disconnect integration
- [ ] Token refresh works (simulate expiry)
- [ ] Error handling works for all error codes
- [ ] Multi-tenancy isolation works (can't access other stores)
- [ ] Rate limiting is implemented on OAuth endpoints

---

### 8. Monitoring & Alerts

Set up monitoring for:
- [ ] OAuth success/failure rate
- [ ] Token refresh success rate
- [ ] API error rates
- [ ] Integration error counts
- [ ] Token expiry warnings

Example alerts:
- High OAuth failure rate (>10% in 1 hour)
- Integration with errorCount > 5
- Token expiring within 3 days
- Facebook API rate limit exceeded

---

### 9. Security Audit

- [ ] State storage implemented and validated
- [ ] CSRF protection tested
- [ ] Token encryption verified
- [ ] No tokens in logs
- [ ] No sensitive data in error responses
- [ ] Rate limiting on OAuth endpoints
- [ ] Input validation on all endpoints
- [ ] Authorization checks on all endpoints
- [ ] Audit logging for OAuth events

---

### 10. Documentation

- [x] Implementation guide created
- [x] Quick start guide created
- [x] API examples provided
- [ ] Update main README with Facebook integration
- [ ] Add integration guide to user docs
- [ ] Create troubleshooting guide
- [ ] Document common error scenarios

---

## 📋 Summary

### What's Ready
- ✅ Complete OAuth service with 8 functions
- ✅ Security features (encryption, CSRF, appsecret_proof)
- ✅ Error handling with custom error class
- ✅ TypeScript strict mode compliance
- ✅ Comprehensive documentation
- ✅ API route examples
- ✅ UI component examples

### What Needs Implementation
- 🔄 State storage (Redis/DB/Session)
- 🔄 API routes in app
- 🔄 UI components
- 🔄 Cron job for token refresh
- 🔄 Facebook App setup
- 🔄 Testing
- 🔄 Monitoring

### Time Estimates
- State storage: 1-2 hours
- API routes: 2-3 hours
- UI components: 3-4 hours
- Cron job: 30 minutes
- Facebook App setup: 1-2 hours
- Testing: 2-3 hours
- **Total: ~10-15 hours** to fully production-ready

---

## 🚀 Quick Start (Next Steps)

1. **Implement state storage** (choose Redis, DB, or Session)
2. **Copy API route examples** to your app
3. **Create UI components** for connect/disconnect
4. **Set up environment variables**
5. **Configure Facebook App**
6. **Test complete flow**
7. **Deploy and monitor**

---

**Status**: ✅ Core service complete, ready for integration  
**Next Action**: Implement state storage and create API routes  
**Documentation**: All in `/docs` folder  
**Support**: See implementation guide for detailed examples
