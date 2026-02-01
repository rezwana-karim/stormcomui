# Facebook Login & Authentication Guide

**Version**: v24.0 (Graph API)  
**Last Updated**: January 17, 2026  
**Target Platform**: StormCom (Next.js 16)

---

## Table of Contents

1. [Overview](#overview)
2. [Login Options](#login-options)
3. [Facebook Login for Business](#facebook-login-for-business)
4. [Standard Facebook Login](#standard-facebook-login)
5. [Access Tokens](#access-tokens)
6. [NextAuth.js Integration](#nextauthjs-integration)
7. [Security Best Practices](#security-best-practices)

---

## Overview

Meta offers multiple authentication options depending on your use case:

| Login Type | Use Case | Best For |
|------------|----------|----------|
| **Facebook Login for Business** | B2B integrations, Tech providers | StormCom seller onboarding |
| **Standard Facebook Login** | Consumer apps, Social login | StormCom customer authentication |
| **System User Access Tokens** | Server-to-server automation | Background jobs, API integrations |

---

## Login Options

### Comparison Matrix

| Feature | Facebook Login | FB Login for Business |
|---------|---------------|----------------------|
| Target | Consumers | Businesses/Tech partners |
| Asset Access | Personal data | Business assets |
| Token Type | User Access Token | SUAT available |
| Permissions | User-granted | Configuration-based |
| Multi-business | No | Yes |

---

## Facebook Login for Business

### Overview

Facebook Login for Business is recommended for:
- Seller/merchant onboarding in multi-tenant platforms
- Accessing business assets (Pages, Catalogs, Ad Accounts)
- Automated server-to-server operations

### Supported Products

- Commerce Platform
- Marketing API
- Meta Business Extension
- Pages API
- Webhooks
- WhatsApp Business Platform

### Setup Steps

#### 1. Create Business App

```bash
# Go to developers.facebook.com/apps
# Create New App → Select "Business" type
# Add "Facebook Login for Business" product
```

#### 2. Create Login Configuration

1. Go to App Dashboard → Facebook Login for Business → Configuration
2. Create new configuration:
   - Name: "StormCom Seller Onboarding"
   - Configuration type: "System user access tokens" (for SUAT)
   - Select required permissions
   - Choose assets to request access to

#### 3. Required Permissions for Commerce

| Permission | Purpose |
|------------|---------|
| `catalog_management` | Manage product catalogs |
| `commerce_manage_accounts` | Access commerce accounts |
| `commerce_account_manage_orders` | Manage orders |
| `pages_read_engagement` | Read Page insights |
| `pages_manage_posts` | Publish to Page |
| `business_management` | Manage business assets |

### Implementation

```typescript
// src/lib/meta/login-for-business.ts

interface FBLoginConfig {
  appId: string;
  configId: string;
  redirectUri: string;
  responseType?: 'code' | 'token';
}

export function getFBLoginForBusinessUrl(config: FBLoginConfig): string {
  const params = new URLSearchParams({
    client_id: config.appId,
    config_id: config.configId,
    redirect_uri: config.redirectUri,
    response_type: config.responseType || 'code',
    override_default_response_type: 'true',
  });

  return `https://www.facebook.com/dialog/oauth?${params.toString()}`;
}

// Exchange code for access token
export async function exchangeCodeForToken(
  code: string,
  redirectUri: string
): Promise<{ accessToken: string; tokenType: string; expiresIn: number }> {
  const params = new URLSearchParams({
    client_id: process.env.META_APP_ID!,
    client_secret: process.env.META_APP_SECRET!,
    code,
    redirect_uri: redirectUri,
  });

  const response = await fetch(
    `https://graph.facebook.com/v24.0/oauth/access_token?${params.toString()}`
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(`Token exchange failed: ${error.error?.message}`);
  }

  const data = await response.json();
  return {
    accessToken: data.access_token,
    tokenType: data.token_type,
    expiresIn: data.expires_in,
  };
}
```

### OAuth Callback Handler

```typescript
// src/app/api/auth/meta-business/callback/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { exchangeCodeForToken } from '@/lib/meta/login-for-business';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const state = searchParams.get('state'); // Verify CSRF
  const error = searchParams.get('error');

  // Handle errors
  if (error) {
    const errorDescription = searchParams.get('error_description');
    console.error('FB Login error:', error, errorDescription);
    return NextResponse.redirect(
      new URL(`/settings/integrations?error=${error}`, request.url)
    );
  }

  if (!code) {
    return NextResponse.redirect(
      new URL('/settings/integrations?error=no_code', request.url)
    );
  }

  try {
    // Exchange code for token
    const tokenData = await exchangeCodeForToken(
      code,
      `${process.env.NEXTAUTH_URL}/api/auth/meta-business/callback`
    );

    // Get business info
    const businessInfo = await fetch(
      `https://graph.facebook.com/v24.0/me?access_token=${tokenData.accessToken}`
    ).then(r => r.json());

    // Store integration in database
    // (This would be associated with the current user's organization)
    
    return NextResponse.redirect(
      new URL('/settings/integrations?success=meta_connected', request.url)
    );
  } catch (error) {
    console.error('Token exchange error:', error);
    return NextResponse.redirect(
      new URL('/settings/integrations?error=token_exchange', request.url)
    );
  }
}
```

---

## Standard Facebook Login

### Overview

For customer-facing authentication (social login):

### JavaScript SDK Setup

```html
<!-- Load Facebook SDK -->
<script async defer crossorigin="anonymous"
  src="https://connect.facebook.net/en_US/sdk.js#xfbml=1&version=v24.0&appId={app-id}">
</script>

<script>
  window.fbAsyncInit = function() {
    FB.init({
      appId: '{app-id}',
      cookie: true,
      xfbml: true,
      version: 'v24.0'
    });
  };
</script>
```

### React Component

```typescript
// src/components/FacebookLoginButton.tsx
'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { signIn } from 'next-auth/react';

declare global {
  interface Window {
    FB?: {
      init: (params: any) => void;
      login: (callback: (response: any) => void, params?: any) => void;
      getLoginStatus: (callback: (response: any) => void) => void;
    };
    fbAsyncInit?: () => void;
  }
}

export function FacebookLoginButton() {
  const [sdkLoaded, setSdkLoaded] = useState(false);

  useEffect(() => {
    // Load SDK
    if (window.FB) {
      setSdkLoaded(true);
      return;
    }

    window.fbAsyncInit = function() {
      window.FB?.init({
        appId: process.env.NEXT_PUBLIC_FACEBOOK_APP_ID,
        cookie: true,
        xfbml: true,
        version: 'v24.0'
      });
      setSdkLoaded(true);
    };

    // Load SDK script
    const script = document.createElement('script');
    script.src = 'https://connect.facebook.net/en_US/sdk.js';
    script.async = true;
    script.defer = true;
    document.body.appendChild(script);
  }, []);

  const handleLogin = useCallback(() => {
    if (!window.FB) return;

    window.FB.login(
      (response) => {
        if (response.authResponse) {
          // Use NextAuth to complete login
          signIn('facebook', {
            accessToken: response.authResponse.accessToken,
            callbackUrl: '/dashboard',
          });
        }
      },
      { scope: 'email,public_profile' }
    );
  }, []);

  return (
    <Button
      onClick={handleLogin}
      disabled={!sdkLoaded}
      className="bg-[#1877F2] hover:bg-[#166FE5]"
    >
      Continue with Facebook
    </Button>
  );
}
```

---

## Access Tokens

### Token Types

| Token Type | Lifetime | Use Case |
|------------|----------|----------|
| User Access Token | Short-lived (~1 hour) | User-initiated actions |
| Long-Lived User Token | ~60 days | Extended user sessions |
| Page Access Token | Never expires* | Page management |
| System User Access Token | Never expires* | Server automation |
| App Access Token | Never expires | App-level operations |

*Until permissions revoked or user removes app

### Generate System User Access Token

```typescript
// For automated server operations
export async function generateSystemUserToken(
  systemUserId: string,
  businessId: string,
  scope: string[]
): Promise<string> {
  const response = await fetch(
    `https://graph.facebook.com/v24.0/${systemUserId}/access_tokens`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        business: businessId,
        scope: scope.join(','),
        access_token: process.env.META_ADMIN_TOKEN,
      }),
    }
  );

  const data = await response.json();
  return data.access_token;
}
```

### Extend Token Lifetime

```typescript
// Exchange short-lived token for long-lived token
export async function extendToken(shortLivedToken: string): Promise<{
  accessToken: string;
  expiresIn: number;
}> {
  const params = new URLSearchParams({
    grant_type: 'fb_exchange_token',
    client_id: process.env.META_APP_ID!,
    client_secret: process.env.META_APP_SECRET!,
    fb_exchange_token: shortLivedToken,
  });

  const response = await fetch(
    `https://graph.facebook.com/v24.0/oauth/access_token?${params.toString()}`
  );

  const data = await response.json();
  return {
    accessToken: data.access_token,
    expiresIn: data.expires_in,
  };
}
```

### Token Debugging

```typescript
// Inspect token details
export async function debugToken(token: string): Promise<{
  appId: string;
  userId: string;
  isValid: boolean;
  expiresAt: Date;
  scopes: string[];
}> {
  const response = await fetch(
    `https://graph.facebook.com/debug_token?input_token=${token}&access_token=${process.env.META_APP_ID}|${process.env.META_APP_SECRET}`
  );

  const data = await response.json();
  const info = data.data;

  return {
    appId: info.app_id,
    userId: info.user_id,
    isValid: info.is_valid,
    expiresAt: new Date(info.expires_at * 1000),
    scopes: info.scopes,
  };
}
```

---

## NextAuth.js Integration

### Configuration

```typescript
// src/lib/auth.ts
import NextAuth from 'next-auth';
import FacebookProvider from 'next-auth/providers/facebook';
import { PrismaAdapter } from '@auth/prisma-adapter';
import { prisma } from '@/lib/prisma';

export const authOptions = {
  adapter: PrismaAdapter(prisma),
  providers: [
    FacebookProvider({
      clientId: process.env.FACEBOOK_CLIENT_ID!,
      clientSecret: process.env.FACEBOOK_CLIENT_SECRET!,
      authorization: {
        params: {
          scope: 'email,public_profile',
        },
      },
      profile(profile) {
        return {
          id: profile.id,
          name: profile.name,
          email: profile.email,
          image: profile.picture?.data?.url,
        };
      },
    }),
    // Add other providers...
  ],
  callbacks: {
    async jwt({ token, account }) {
      if (account) {
        token.accessToken = account.access_token;
        token.refreshToken = account.refresh_token;
        token.expiresAt = account.expires_at;
      }
      return token;
    },
    async session({ session, token, user }) {
      session.user.id = user?.id || token.sub;
      session.accessToken = token.accessToken;
      return session;
    },
  },
  pages: {
    signIn: '/login',
    error: '/auth/error',
  },
};
```

### Type Extensions

```typescript
// next-auth.d.ts
import { DefaultSession } from 'next-auth';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
    } & DefaultSession['user'];
    accessToken?: string;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    accessToken?: string;
    refreshToken?: string;
    expiresAt?: number;
  }
}
```

---

## Security Best Practices

### 1. Verify Access Tokens

Always verify tokens server-side:

```typescript
async function verifyToken(token: string): Promise<boolean> {
  const debug = await debugToken(token);
  return debug.isValid && debug.appId === process.env.META_APP_ID;
}
```

### 2. Use State Parameter

Prevent CSRF attacks:

```typescript
// Generate state
const state = crypto.randomUUID();
// Store in session/cookie

// Verify on callback
if (returnedState !== storedState) {
  throw new Error('Invalid state parameter');
}
```

### 3. Store Tokens Securely

```typescript
// Encrypt tokens before storing
import { encrypt, decrypt } from '@/lib/encryption';

await prisma.metaIntegration.create({
  data: {
    accessToken: encrypt(accessToken),
    // ...
  },
});
```

### 4. Handle Token Expiration

```typescript
async function getValidToken(integrationId: string): Promise<string> {
  const integration = await prisma.metaIntegration.findUnique({
    where: { id: integrationId },
  });

  if (integration.expiresAt < new Date()) {
    // Token expired, need to refresh or re-authenticate
    throw new TokenExpiredError();
  }

  return decrypt(integration.accessToken);
}
```

### 5. Respect Data Deletion

Handle [Data Deletion Requests](https://developers.facebook.com/docs/development/create-an-app/app-dashboard/data-deletion-callback):

```typescript
// src/app/api/facebook/data-deletion/route.ts
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { signed_request } = body;

  // Parse and verify signed_request
  const data = parseSignedRequest(signed_request);

  // Delete user data
  await prisma.user.delete({
    where: { facebookId: data.user_id },
  });

  return NextResponse.json({
    url: `${process.env.NEXTAUTH_URL}/data-deletion/status?id=${data.user_id}`,
    confirmation_code: `del-${data.user_id}`,
  });
}
```

---

## Environment Variables

```env
# Facebook/Meta App Configuration
META_APP_ID=your_app_id
META_APP_SECRET=your_app_secret

# Facebook Login (Consumer)
FACEBOOK_CLIENT_ID=your_app_id
FACEBOOK_CLIENT_SECRET=your_app_secret

# Facebook Login for Business
META_BUSINESS_CONFIG_ID=your_config_id

# Public (client-side)
NEXT_PUBLIC_FACEBOOK_APP_ID=your_app_id
```

---

*For latest documentation, visit [developers.facebook.com/docs/facebook-login](https://developers.facebook.com/docs/facebook-login)*
