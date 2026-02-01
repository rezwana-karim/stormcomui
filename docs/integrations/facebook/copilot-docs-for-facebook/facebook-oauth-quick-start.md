# Facebook OAuth Quick Start Guide

## 🚀 Quick Implementation

### 1. Set Environment Variables

```bash
# .env.local
FACEBOOK_APP_ID="your-facebook-app-id"
FACEBOOK_APP_SECRET="your-facebook-app-secret"
FACEBOOK_ENCRYPTION_KEY="generate-with-command-below"
```

Generate encryption key:
```bash
node -e "console.log(crypto.randomBytes(32).toString('hex'))"
```

---

### 2. Basic Usage

```typescript
import {
  generateOAuthUrl,
  completeOAuthFlow,
  refreshTokenIfNeeded,
  revokeAccess,
} from '@/lib/integrations/facebook/oauth-service';

// Step 1: Start OAuth flow
const { url, state } = await generateOAuthUrl('store_123', redirectUri);
// Redirect user to `url`

// Step 2: Handle callback (after user authorizes)
const integration = await completeOAuthFlow({
  code: 'from-callback',
  storeId: 'store_123',
  redirectUri: 'your-callback-url',
  selectedPageId: 'page-user-selected',
});

// Step 3: Auto-refresh (in cron job)
const updated = await refreshTokenIfNeeded(integration);

// Step 4: Disconnect
await revokeAccess(integration.id);
```

---

## 📋 Complete Flow Diagram

```
User Action              Your App                   Facebook              Database
─────────────────────────────────────────────────────────────────────────────────────
                                                                                      
1. Click "Connect"   →  generateOAuthUrl()                                           
                         Store state temporarily                                     
                         Return auth URL         →                                   
                                                                                      
2. Redirect to FB    →                          →  User grants permissions           
                                                                                      
3. FB redirects      ←                          ←  code + state in URL               
   back                                                                               
                                                                                      
4. Verify state      →  Check state matches                                          
                                                                                      
5. Exchange code     →                          →  exchangeCodeForToken()            
                     ←                          ←  Short-lived token                 
                                                                                      
6. Get long-lived    →                          →  exchangeForLongLivedToken()       
                     ←                          ←  60-day token                      
                                                                                      
7. Get pages         →                          →  getPageAccessTokens()             
                     ←                          ←  List of pages                     
                                                                                      
8. User selects page →  completeOAuthFlow()                                          
                         Encrypt page token                                          
                                                 →  Save to FacebookIntegration      
                                                                                      
9. Success!          ←  Return integration                                           
```

---

## 🔐 Security Checklist

- [x] All tokens encrypted with AES-256-CBC
- [x] CSRF protection via state parameter
- [x] appsecret_proof in API requests
- [x] No tokens in logs or error messages
- [x] Secure random state generation
- [ ] TODO: State storage (Redis/DB/Session)
- [ ] TODO: Rate limiting on OAuth endpoints
- [ ] TODO: Audit logging

---

## ❌ Error Handling

```typescript
import { OAuthError } from '@/lib/integrations/facebook/oauth-service';

try {
  const integration = await completeOAuthFlow(params);
} catch (error) {
  if (error instanceof OAuthError) {
    // User-friendly error
    console.error(`OAuth failed (${error.code}):`, error.message);
  } else {
    // Unexpected error
    throw error;
  }
}
```

**Common Error Codes**:
- `NO_PAGES_FOUND` → User must be page admin
- `TOKEN_EXCHANGE_FAILED` → Try again
- `API_ERROR` → Facebook API issue
- `MISSING_CONFIG` → Check env vars

---

## 🧪 Testing

### Test OAuth Flow

```bash
# 1. Start dev server
npm run dev

# 2. Generate OAuth URL
curl -X POST http://localhost:3000/api/facebook/oauth/start \
  -H "Content-Type: application/json" \
  -d '{"storeId": "test-store"}'

# 3. Open URL in browser, grant permissions

# 4. Complete flow with page selection
curl -X POST http://localhost:3000/api/facebook/oauth/complete \
  -H "Content-Type: application/json" \
  -d '{
    "code": "from-callback",
    "storeId": "test-store",
    "pageId": "selected-page-id"
  }'
```

---

## 📦 API Routes to Create

### 1. Start OAuth
```typescript
// src/app/api/integrations/facebook/connect/route.ts
export async function POST(req: Request) {
  const { storeId } = await req.json();
  const { url, state } = await generateOAuthUrl(storeId, redirectUri);
  // Store state
  return Response.json({ url });
}
```

### 2. Handle Callback
```typescript
// src/app/api/integrations/facebook/callback/route.ts
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  // Validate state, return page selection UI
  return Response.json({ code, state });
}
```

### 3. Complete Flow
```typescript
// src/app/api/integrations/facebook/complete/route.ts
export async function POST(req: Request) {
  const { code, storeId, pageId } = await req.json();
  const integration = await completeOAuthFlow({
    code,
    storeId,
    redirectUri,
    selectedPageId: pageId,
  });
  return Response.json({ success: true, integration });
}
```

### 4. Disconnect
```typescript
// src/app/api/integrations/facebook/disconnect/route.ts
export async function DELETE(req: Request) {
  const { integrationId } = await req.json();
  await revokeAccess(integrationId);
  return Response.json({ success: true });
}
```

---

## 🎨 UI Components to Create

### Connect Button
```tsx
'use client';

import { Button } from '@/components/ui/button';

export function ConnectFacebookButton({ storeId }: { storeId: string }) {
  const handleConnect = async () => {
    const res = await fetch('/api/integrations/facebook/connect', {
      method: 'POST',
      body: JSON.stringify({ storeId }),
    });
    const { url } = await res.json();
    window.location.href = url;
  };

  return (
    <Button onClick={handleConnect}>
      Connect Facebook Shop
    </Button>
  );
}
```

### Page Selector
```tsx
'use client';

import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

export function PageSelectorDialog({
  pages,
  onSelect,
}: {
  pages: Array<{ id: string; name: string }>;
  onSelect: (pageId: string) => void;
}) {
  return (
    <Dialog open>
      <DialogContent>
        <h2>Select Your Facebook Page</h2>
        {pages.map((page) => (
          <Button
            key={page.id}
            onClick={() => onSelect(page.id)}
          >
            {page.name}
          </Button>
        ))}
      </DialogContent>
    </Dialog>
  );
}
```

---

## ⏰ Cron Job for Token Refresh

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
      }
    } catch (error) {
      console.error(`Failed to refresh ${integration.id}:`, error);
      results.errors++;
    }
  }

  return NextResponse.json(results);
}
```

Configure in Vercel:
```
Cron Expression: 0 0 * * *  (daily at midnight)
URL: /api/cron/refresh-facebook-tokens
```

---

## 🐛 Debugging Tips

### 1. Check Environment Variables
```typescript
import { validateFacebookConfig } from '@/lib/integrations/facebook/constants';

try {
  validateFacebookConfig();
} catch (error) {
  console.error('Config error:', error);
}
```

### 2. Enable Verbose Logging
```typescript
// Add to oauth-service.ts functions
console.log('OAuth step:', { storeId, redirectUri });
```

### 3. Test Token Validation
```typescript
import { validateToken } from '@/lib/integrations/facebook/oauth-service';
import { decrypt } from '@/lib/integrations/facebook/encryption';

const integration = await prisma.facebookIntegration.findUnique({
  where: { id: 'integration-id' },
});

const token = decrypt(integration.accessToken);
const info = await validateToken(token);

console.log('Token info:', info);
```

---

## 📚 Resources

- **Facebook OAuth Docs**: https://developers.facebook.com/docs/facebook-login/guides/advanced/manual-flow
- **Graph API Docs**: https://developers.facebook.com/docs/graph-api
- **Shop Integration**: https://developers.facebook.com/docs/commerce-platform
- **Error Codes**: https://developers.facebook.com/docs/graph-api/using-graph-api/error-handling

---

## ✅ Production Checklist

Before going live:

- [ ] Environment variables set in production
- [ ] State storage implemented (Redis/DB)
- [ ] API routes created and tested
- [ ] UI components created
- [ ] Error handling tested
- [ ] Token refresh cron job configured
- [ ] Monitoring and alerts set up
- [ ] Facebook App reviewed and approved
- [ ] Webhook endpoints configured (if needed)
- [ ] Rate limiting implemented
- [ ] Audit logging enabled

---

## 🆘 Common Issues

### "No pages found"
**Cause**: User is not a page admin  
**Fix**: User must be admin/editor of at least one Facebook Page

### "Token exchange failed"
**Cause**: Invalid authorization code  
**Fix**: Code expires quickly, user must complete flow faster

### "Missing config"
**Cause**: Environment variables not set  
**Fix**: Set `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`, `FACEBOOK_ENCRYPTION_KEY`

### "Invalid encrypted text format"
**Cause**: Token not properly encrypted  
**Fix**: Check encryption key hasn't changed

### "API error"
**Cause**: Facebook API issue (rate limits, permissions, etc.)  
**Fix**: Check error details, implement retry logic

---

## 🔄 State Management Implementation

Choose one:

### Option A: Redis (Recommended)
```typescript
import { redis } from '@/lib/redis';

async function storeOAuthState(state: OAuthState) {
  await redis.setex(
    `oauth:facebook:${state.state}`,
    600, // 10 minutes
    JSON.stringify(state)
  );
}

async function retrieveOAuthState(stateToken: string) {
  const data = await redis.get(`oauth:facebook:${stateToken}`);
  return data ? JSON.parse(data) : null;
}
```

### Option B: Database
```prisma
// Add to schema.prisma
model FacebookOAuthState {
  state       String   @id
  storeId     String
  redirectUri String
  createdAt   DateTime @default(now())
  expiresAt   DateTime

  @@index([expiresAt])
}
```

### Option C: Session
```typescript
import { getServerSession } from 'next-auth';

// Store in NextAuth session (less secure)
```

---

**Last Updated**: 2024  
**Status**: Ready for implementation  
**Dependencies**: All included in StormCom
