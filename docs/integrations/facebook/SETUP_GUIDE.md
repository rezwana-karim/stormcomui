# Facebook Shop Integration Setup Guide

This guide walks you through setting up the Facebook Shop integration for StormCom from scratch.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Facebook App Setup](#facebook-app-setup)
3. [Environment Configuration](#environment-configuration)
4. [Database Migration](#database-migration)
5. [API Routes Setup](#api-routes-setup)
6. [UI Components Setup](#ui-components-setup)
7. [Testing](#testing)
8. [Production Deployment](#production-deployment)

---

## Prerequisites

Before starting, ensure you have:

- ✅ StormCom instance running locally
- ✅ PostgreSQL database configured
- ✅ Facebook Business account
- ✅ At least one Facebook Page (for testing)
- ✅ Domain with HTTPS (for production webhooks)
- ✅ Node.js 20+ installed

---

## Facebook App Setup

### Step 1: Create Facebook App

1. Go to [Facebook Developers](https://developers.facebook.com/apps)
2. Click **"Create App"**
3. Select **"Business"** as app type
4. Fill in app details:
   - **App Name**: StormCom Integration (or your store name)
   - **App Contact Email**: Your email
   - **Business Account**: Select or create one
5. Click **"Create App"**

### Step 2: Configure App Settings

#### Basic Settings

1. Navigate to **Settings** > **Basic**
2. Note your **App ID** and **App Secret** (you'll need these)
3. Add **App Domains**:
   - Development: `localhost`
   - Production: `yourdomain.com`
4. Add **Privacy Policy URL**: `https://yourdomain.com/privacy`
5. Add **Terms of Service URL**: `https://yourdomain.com/terms`
6. Save changes

#### OAuth Redirect URIs

1. Navigate to **Settings** > **Basic** > **Add Platform**
2. Select **Website**
3. Add **Site URL**:
   - Development: `http://localhost:3000`
   - Production: `https://yourdomain.com`
4. Navigate to **Facebook Login** > **Settings**
5. Add **Valid OAuth Redirect URIs**:
   - Development: `http://localhost:3000/api/integrations/facebook/oauth/callback`
   - Production: `https://yourdomain.com/api/integrations/facebook/oauth/callback`
6. Save changes

### Step 3: Add Products

#### Facebook Login

1. Click **Add Products** in dashboard
2. Find **Facebook Login** and click **Set Up**
3. Choose **Web** platform
4. No additional configuration needed

#### Webhooks

1. Click **Add Products**
2. Find **Webhooks** and click **Set Up**
3. You'll configure callbacks later

### Step 4: Request Permissions

For development, you can test with your own account. For production, you'll need App Review:

**Required Permissions:**
- `pages_manage_metadata` - Create and manage shop
- `pages_read_engagement` - Read page content
- `commerce_management` - Manage product catalogs
- `catalog_management` - Create and update catalogs
- `pages_messaging` - Send and receive messages
- `business_management` - Access business accounts

**App Review Process** (for production):
1. Navigate to **App Review** > **Permissions and Features**
2. Request each permission listed above
3. Provide use case description for each
4. Submit demo video showing the integration
5. Wait for approval (typically 3-7 days)

---

## Environment Configuration

### Step 1: Generate Encryption Key

```bash
# Generate 32-byte encryption key
node -e "console.log(crypto.randomBytes(32).toString('hex'))"

# Generate webhook verify token
node -e "console.log(crypto.randomBytes(16).toString('hex'))"
```

### Step 2: Update .env.local

Add to your `.env.local` file:

```env
# Facebook/Meta Shop Integration
FACEBOOK_APP_ID="your_app_id_here"
FACEBOOK_APP_SECRET="your_app_secret_here"
FACEBOOK_ENCRYPTION_KEY="generated_64_char_hex_key"
FACEBOOK_WEBHOOK_VERIFY_TOKEN="generated_32_char_hex_token"
```

### Step 3: Verify Configuration

```bash
# Check if all variables are set
npm run dev

# Should not see any errors about missing Facebook config
```

---

## Database Migration

### Step 1: Generate Migration

```bash
npm run prisma:generate
npm run prisma:migrate:dev -- --name add_facebook_integration
```

This creates:
- `FacebookIntegration` table
- `FacebookProduct` table
- `FacebookInventorySnapshot` table
- `FacebookOrder` table
- `FacebookConversation` table
- `FacebookMessage` table
- `FacebookWebhookLog` table

### Step 2: Verify Tables

```bash
npm run prisma:studio
```

Check that all Facebook tables appear in Prisma Studio.

---

## API Routes Setup

### Step 1: Create OAuth Routes

Create `/src/app/api/integrations/facebook/oauth/connect/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { generateOAuthUrl } from '@/lib/integrations/facebook/oauth-service';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user's store (assuming they have one)
    const membership = await prisma.membership.findFirst({
      where: {
        userId: session.user.id,
        role: { in: ['OWNER', 'ADMIN'] },
      },
      include: {
        organization: {
          include: {
            store: true,
          },
        },
      },
    });

    if (!membership?.organization?.store) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 });
    }

    const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
    const oauthUrl = generateOAuthUrl(membership.organization.store.id, baseUrl);

    return NextResponse.json({ url: oauthUrl });
  } catch (error) {
    console.error('OAuth connect error:', error);
    return NextResponse.json(
      { error: 'Failed to generate OAuth URL' },
      { status: 500 }
    );
  }
}
```

Create `/src/app/api/integrations/facebook/oauth/callback/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { completeOAuthFlow } from '@/lib/integrations/facebook/oauth-service';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.redirect(
        new URL('/login?error=unauthorized', request.url)
      );
    }

    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const error = searchParams.get('error');

    if (error) {
      console.error('OAuth error:', error);
      return NextResponse.redirect(
        new URL(`/dashboard/integrations?error=${error}`, request.url)
      );
    }

    if (!code || !state) {
      return NextResponse.redirect(
        new URL('/dashboard/integrations?error=missing_params', request.url)
      );
    }

    // TODO: Validate state from session/database

    const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
    const redirectUri = `${baseUrl}/api/integrations/facebook/oauth/callback`;

    // Complete OAuth flow
    const integration = await completeOAuthFlow({
      code,
      redirectUri,
      userId: session.user.id,
    });

    return NextResponse.redirect(
      new URL('/dashboard/integrations/facebook/success', request.url)
    );
  } catch (error) {
    console.error('OAuth callback error:', error);
    return NextResponse.redirect(
      new URL('/dashboard/integrations?error=oauth_failed', request.url)
    );
  }
}
```

### Step 2: Create Webhook Route

Create `/src/app/api/webhooks/facebook/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { FACEBOOK_CONFIG } from '@/lib/integrations/facebook/constants';
import { prisma } from '@/lib/prisma';

/**
 * Webhook verification (GET)
 * Facebook sends this when you configure the webhook
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  if (mode === 'subscribe' && token === FACEBOOK_CONFIG.WEBHOOK_VERIFY_TOKEN) {
    console.log('Webhook verified successfully');
    return new NextResponse(challenge, { status: 200 });
  }

  return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
}

/**
 * Webhook events (POST)
 * Facebook sends this for order updates, messages, etc.
 */
export async function POST(request: NextRequest) {
  try {
    const signature = request.headers.get('x-hub-signature-256');
    const rawBody = await request.text();

    // Validate signature
    if (!signature || !validateSignature(rawBody, signature)) {
      console.error('Invalid webhook signature');
      return NextResponse.json({ error: 'Invalid signature' }, { status: 403 });
    }

    const payload = JSON.parse(rawBody);
    
    // Log webhook for debugging
    await prisma.facebookWebhookLog.create({
      data: {
        eventType: payload.object || 'unknown',
        objectType: payload.object || 'unknown',
        payload: rawBody,
        signature,
        status: 'pending',
      },
    });

    // Process webhook asynchronously
    processWebhookAsync(payload).catch(error => {
      console.error('Webhook processing error:', error);
    });

    // Return 200 immediately
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}

function validateSignature(payload: string, signature: string): boolean {
  const expected = crypto
    .createHmac('sha256', FACEBOOK_CONFIG.APP_SECRET)
    .update(payload)
    .digest('hex');
  
  return signature === `sha256=${expected}`;
}

async function processWebhookAsync(payload: any): Promise<void> {
  // TODO: Implement webhook processing
  console.log('Processing webhook:', payload.object);
}
```

---

## UI Components Setup

### Step 1: Update Integrations List

Update `/src/components/integrations/integrations-list.tsx` to add Facebook:

```typescript
const integrations: Integration[] = [
  // ... existing integrations
  {
    id: 'facebook',
    type: 'facebook_shop',
    name: 'Facebook Shop',
    description: 'Sync products to Facebook & Instagram Shopping',
    icon: '📘',
    connected: false, // Check from database
  },
];
```

### Step 2: Create Facebook Integration Page

Create `/src/app/dashboard/integrations/facebook/page.tsx`:

```typescript
import { Suspense } from 'react';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { FacebookIntegrationDashboard } from '@/components/integrations/facebook/dashboard';

export default async function FacebookIntegrationPage() {
  const session = await getServerSession(authOptions);
  
  if (!session?.user?.id) {
    redirect('/login');
  }

  // Get integration status
  const membership = await prisma.membership.findFirst({
    where: {
      userId: session.user.id,
      role: { in: ['OWNER', 'ADMIN'] },
    },
    include: {
      organization: {
        include: {
          store: {
            include: {
              facebookIntegration: true,
            },
          },
        },
      },
    },
  });

  const integration = membership?.organization?.store?.facebookIntegration;

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">Facebook Shop Integration</h1>
      
      <Suspense fallback={<div>Loading...</div>}>
        <FacebookIntegrationDashboard integration={integration} />
      </Suspense>
    </div>
  );
}
```

### Step 3: Create Dashboard Component

Create `/src/components/integrations/facebook/dashboard.tsx`:

```typescript
'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';

interface Props {
  integration: any | null;
}

export function FacebookIntegrationDashboard({ integration }: Props) {
  const handleConnect = async () => {
    try {
      const response = await fetch('/api/integrations/facebook/oauth/connect');
      const data = await response.json();
      
      if (data.url) {
        window.location.href = data.url;
      } else {
        toast.error('Failed to start OAuth flow');
      }
    } catch (error) {
      console.error('Connect error:', error);
      toast.error('Failed to connect to Facebook');
    }
  };

  if (!integration) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Connect Facebook Shop</CardTitle>
          <CardDescription>
            Sync your products to Facebook and Instagram Shopping
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={handleConnect}>Connect Facebook Page</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Connected Page</CardTitle>
          <CardDescription>
            Your Facebook Page is connected
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <p><strong>Page:</strong> {integration.pageName}</p>
            <p><strong>Page ID:</strong> {integration.pageId}</p>
            <p><strong>Catalog ID:</strong> {integration.catalogId || 'Not created'}</p>
            <p><strong>Status:</strong> {integration.isActive ? 'Active' : 'Inactive'}</p>
            {integration.lastSyncAt && (
              <p><strong>Last Sync:</strong> {new Date(integration.lastSyncAt).toLocaleString()}</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Add more cards for sync status, errors, etc. */}
    </div>
  );
}
```

---

## Testing

### Step 1: Test OAuth Flow

1. Start dev server:
   ```bash
   npm run dev
   ```

2. Navigate to `/dashboard/integrations/facebook`

3. Click "Connect Facebook Page"

4. Log in with Facebook and authorize

5. Select a Page

6. Verify redirect back to success page

7. Check database for `FacebookIntegration` record:
   ```bash
   npm run prisma:studio
   ```

### Step 2: Test Webhook

1. Install ngrok (for local testing):
   ```bash
   npm install -g ngrok
   ```

2. Start ngrok:
   ```bash
   ngrok http 3000
   ```

3. Copy HTTPS URL (e.g., `https://abc123.ngrok.io`)

4. Configure webhook in Facebook App:
   - Navigate to **Webhooks** in Facebook App dashboard
   - Click **Edit Subscription**
   - **Callback URL**: `https://abc123.ngrok.io/api/webhooks/facebook`
   - **Verify Token**: Your `FACEBOOK_WEBHOOK_VERIFY_TOKEN`
   - Subscribe to fields: `commerce_order`, `messages`
   - Click **Verify and Save**

5. Test webhook delivery:
   - Facebook will send a test event
   - Check your logs for "Webhook verified successfully"

---

## Production Deployment

### Step 1: Configure Production URLs

1. Update Facebook App settings:
   - **App Domains**: Add production domain
   - **OAuth Redirect URIs**: Add production callback URL
   - **Webhook Callback URL**: Add production webhook URL

2. Update environment variables in Vercel/hosting:
   ```
   FACEBOOK_APP_ID=your_app_id
   FACEBOOK_APP_SECRET=your_app_secret
   FACEBOOK_ENCRYPTION_KEY=your_key
   FACEBOOK_WEBHOOK_VERIFY_TOKEN=your_token
   ```

### Step 2: Enable HTTPS

Webhooks require HTTPS. Use:
- Vercel (automatic HTTPS)
- Cloudflare (automatic HTTPS)
- Or configure SSL certificate on your server

### Step 3: Domain Verification

1. Generate verification string in Facebook App
2. Add DNS TXT record:
   ```
   TXT record: facebook-domain-verification=<verification_string>
   ```
3. Wait for DNS propagation (up to 24 hours)
4. Verify in Facebook App settings

### Step 4: App Review

Submit app for review:
1. Complete all app settings
2. Provide demo video
3. Explain use case for each permission
4. Wait for approval (3-7 days)

### Step 5: Monitor

Set up monitoring for:
- OAuth success/failure rates
- Webhook delivery success
- API error rates
- Token expiration

---

## Troubleshooting

### OAuth Issues

**Problem**: "redirect_uri mismatch"
**Solution**: Ensure callback URL in Facebook App matches exactly (including https/http and trailing slashes)

**Problem**: "Invalid app ID"
**Solution**: Check `FACEBOOK_APP_ID` environment variable

### Webhook Issues

**Problem**: Webhook verification fails
**Solution**: Check `FACEBOOK_WEBHOOK_VERIFY_TOKEN` matches

**Problem**: Webhooks not received
**Solution**: 
- Verify HTTPS is enabled
- Check webhook subscriptions in Facebook App
- Review webhook logs in Facebook App dashboard

### Token Issues

**Problem**: "Token expired"
**Solution**: Implement token refresh in your cron job

**Problem**: "Invalid token"
**Solution**: User needs to reconnect through OAuth

---

## Next Steps

After setup is complete:

1. ✅ OAuth flow working
2. ✅ Webhooks receiving events
3. ⏭️ Implement product sync service
4. ⏭️ Implement inventory sync
5. ⏭️ Implement order import
6. ⏭️ Implement Messenger integration
7. ⏭️ Add monitoring and alerts

See the main [Implementation Checklist](./FACEBOOK_OAUTH_CHECKLIST.md) for detailed next steps.

---

## Support

- [Meta Developer Community](https://developers.facebook.com/community/)
- [Graph API Documentation](https://developers.facebook.com/docs/graph-api/)
- [Commerce Platform Docs](https://developers.facebook.com/docs/commerce-platform/)
- StormCom Internal Docs: `/docs/integrations/facebook/`
