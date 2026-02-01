# Facebook Login for Business Integration Guide

## Overview

This integration enables multi-tenant Facebook Login for Business and Commerce Platform connectivity. Each store (tenant) can connect their own Facebook Business, Pages, and Product Catalogs.

## Architecture

### Components

1. **OAuth Routes** (`/api/auth/facebook/`)
   - `start/route.ts` - Initiates OAuth flow with tenant context
   - `callback/route.ts` - Handles OAuth callback, token exchange, and storage

2. **Webhook Endpoint** (`/api/facebook/webhook/route.ts`)
   - GET: Verification challenge (required by Facebook)
   - POST: Event delivery (commerce_orders, page events, messaging)

3. **Helper Library** (`src/lib/facebook.ts`)
   - State management (HMAC-signed CSRF protection)
   - Token exchange (authorization code → short-lived → long-lived)
   - Graph API client (asset discovery)
   - Webhook signature verification
   - Token encryption (AES-256-GCM)

4. **Database Model** (`FacebookConnection`)
   - Stores encrypted tokens per tenant
   - Tracks connection metadata (pages, catalogs, permissions)
   - Multi-tenant isolation enforced

### Security Features

- **State Verification**: HMAC-signed state parameter prevents CSRF attacks
- **Token Encryption**: AES-256-GCM encryption for tokens at rest
- **Webhook Signatures**: Verifies X-Hub-Signature-256 on all webhook events
- **Multi-Tenant Isolation**: All queries filter by storeId
- **Long-lived Tokens**: 60-day tokens reduce re-authorization frequency

## Setup Instructions

### 1. Facebook App Configuration

1. Go to [Facebook Developers](https://developers.facebook.com/apps/)
2. Create a new app or use existing
3. Add **Facebook Login for Business** product
4. Configure OAuth redirect URI:
   ```
   https://your-domain.com/api/auth/facebook/callback
   ```
5. Request permissions:
   - `public_profile` (default)
   - `email` (default)
   - `pages_read_engagement`
   - `pages_manage_metadata`
   - `catalog_management`
   - `business_management`

### 2. Webhook Configuration

1. In Facebook App Dashboard, go to **Webhooks**
2. Add webhook URL:
   ```
   https://your-domain.com/api/facebook/webhook
   ```
3. Set **Verify Token** (random string, store in `FACEBOOK_WEBHOOK_VERIFY_TOKEN`)
4. Subscribe to fields:
   - `commerce_orders`
   - `page`
   - `feed`

### 3. Environment Variables

Add to `.env.local` (development) and Vercel/production:

```bash
# Facebook Integration
FACEBOOK_APP_ID="your-app-id-here"
FACEBOOK_APP_SECRET="your-app-secret-here"
FACEBOOK_WEBHOOK_VERIFY_TOKEN="random-secure-string"
ENCRYPTION_KEY="generate-with-openssl-rand-hex-32"
```

**Generate Encryption Key:**
```bash
openssl rand -hex 32
```

### 4. Database Migration

Run the migration to create the `facebook_connections` table:

```bash
# Development
npm run prisma:migrate:dev

# Production
npm run prisma:migrate:deploy
```

## Usage

### Initiating OAuth Flow

Direct users to the OAuth start endpoint with their tenant ID:

```typescript
// From your frontend (e.g., settings page)
const storeId = "clxxx..."; // Current store ID
window.location.href = `/api/auth/facebook/start?tenant=${storeId}`;
```

### Flow Sequence

1. **User clicks "Connect Facebook"**
   - Redirects to `/api/auth/facebook/start?tenant=STORE_ID`

2. **OAuth Start Route**
   - Validates tenant exists
   - Generates signed state with tenantId
   - Redirects to Facebook OAuth dialog

3. **User Authorizes on Facebook**
   - Grants requested permissions
   - Facebook redirects to callback

4. **OAuth Callback Route**
   - Verifies state signature
   - Exchanges authorization code for short-lived token
   - Exchanges short-lived token for long-lived token (60 days)
   - Discovers business assets (pages, catalogs)
   - Encrypts and stores token in database
   - Redirects to success page

5. **Success**
   - Connection stored in `facebook_connections` table
   - Token encrypted with AES-256-GCM
   - Ready to use for API calls

### Accessing Stored Connections

```typescript
import { getFacebookConnection } from "@/lib/facebook";

// In your API route or server component
const connection = await getFacebookConnection(storeId);

if (connection) {
  const { accessToken, facebookBusinessId, facebookPageId } = connection;
  
  // Use accessToken for Graph API calls
  // Token is automatically decrypted
}
```

### Making Graph API Calls

```typescript
// Example: Get page insights
const response = await fetch(
  `https://graph.facebook.com/v18.0/${facebookPageId}/insights?access_token=${accessToken}`
);
const insights = await response.json();
```

## Webhook Events

### Event Types

1. **commerce_orders**
   - Order created, updated, cancelled
   - Payment status changes
   - Fulfillment updates

2. **page**
   - Catalog updates
   - Product changes
   - Page info updates

3. **feed**
   - Product feed uploads
   - Catalog item changes

### Event Processing

Webhook events are logged and can be processed asynchronously:

```typescript
// In src/app/api/facebook/webhook/route.ts
async function handleCommerceOrderEvent(pageId, change) {
  // 1. Look up FacebookConnection by pageId
  // 2. Get associated Store
  // 3. Sync order data to local database
  // 4. Update order status, send notifications
}
```

### Signature Verification

All webhook payloads are verified using `X-Hub-Signature-256` header:

```typescript
import { verifyFacebookWebhookSignature } from "@/lib/facebook";

const body = await request.text();
const signature = request.headers.get("x-hub-signature-256");

if (!verifyFacebookWebhookSignature(body, signature)) {
  return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
}
```

## Multi-Tenant Isolation

### Database Queries

Always filter by storeId:

```typescript
// ✅ CORRECT - Tenant-isolated
const connection = await prisma.facebookConnection.findFirst({
  where: {
    storeId: currentStoreId,
    isActive: true,
  },
});

// ❌ WRONG - Cross-tenant query
const connection = await prisma.facebookConnection.findFirst({
  where: { facebookBusinessId: businessId },
});
```

### State Management

OAuth state includes signed tenantId:

```typescript
// State format: {tenantId, timestamp, nonce}.signature
const state = encodeState(storeId);

// On callback
const tenantId = verifyState(state); // Throws if tampered or expired
```

## Testing

### Local Testing

1. **OAuth Flow:**
   ```bash
   # Start dev server
   npm run dev
   
   # Visit in browser
   http://localhost:3000/api/auth/facebook/start?tenant=YOUR_STORE_ID
   ```

2. **Webhook Verification:**
   ```bash
   curl "http://localhost:3000/api/facebook/webhook?hub.mode=subscribe&hub.verify_token=YOUR_TOKEN&hub.challenge=test123"
   # Should return: test123
   ```

3. **Webhook Event:**
   ```bash
   # Generate test signature
   echo -n '{"test":"data"}' | openssl dgst -sha256 -hmac "YOUR_APP_SECRET"
   
   # Send POST request
   curl -X POST http://localhost:3000/api/facebook/webhook \
     -H "Content-Type: application/json" \
     -H "X-Hub-Signature-256: sha256=GENERATED_SIGNATURE" \
     -d '{"test":"data"}'
   ```

### Production Testing

1. Use Facebook's **Test Events** tool in App Dashboard
2. Monitor webhook delivery logs in Facebook Developer Console
3. Check your server logs for event processing

## Troubleshooting

### Common Issues

1. **"Invalid state" error**
   - State expired (>10 minutes old)
   - State tampered with
   - NEXTAUTH_SECRET changed since state was created
   - Solution: Restart OAuth flow

2. **"Token exchange failed"**
   - Invalid authorization code (expired or already used)
   - Incorrect redirect_uri
   - App secret mismatch
   - Solution: Check Facebook App configuration

3. **Webhook verification fails**
   - Verify token mismatch
   - Solution: Ensure `FACEBOOK_WEBHOOK_VERIFY_TOKEN` matches Facebook config

4. **Invalid webhook signature**
   - App secret mismatch
   - Body modified before verification
   - Solution: Verify `FACEBOOK_APP_SECRET` is correct

5. **Encryption/Decryption errors**
   - Missing `ENCRYPTION_KEY`
   - Key changed after encryption
   - Solution: Generate and set consistent encryption key

### Debug Logging

Enable detailed logging in `src/lib/facebook.ts`:

```typescript
// Uncomment console.log statements or add:
console.log("[facebook] Token exchange:", { expiresIn, tokenLength: accessToken.length });
console.log("[facebook] Assets discovered:", assets);
```

## Security Considerations

1. **Never log access tokens** in production
2. **Rotate encryption keys** periodically
3. **Monitor failed webhook signatures** for attacks
4. **Rate limit OAuth endpoints** to prevent abuse
5. **Validate all user input** (tenant parameter)
6. **Use HTTPS** in production (required by Facebook)
7. **Keep dependencies updated** (security patches)

## App Review Requirements

To use in production with real users, submit for Facebook App Review:

1. **Required Permissions**:
   - Document why each permission is needed
   - Provide test credentials
   - Record screencast demo

2. **Privacy Policy**:
   - Must be publicly accessible
   - Explain data usage
   - Include Facebook data handling

3. **Terms of Service**:
   - Outline user responsibilities
   - Compliance with Facebook policies

4. **Business Verification**:
   - Required for commerce permissions
   - Provide business documentation

## Maintenance

### Token Refresh

Long-lived tokens expire after 60 days. Implement automatic refresh:

```typescript
// Check expiration and refresh if needed
if (connection.tokenExpiresAt && connection.tokenExpiresAt < new Date()) {
  // Re-initiate OAuth flow or refresh token
  // Facebook doesn't provide automatic refresh for long-lived tokens
  // User must re-authorize
}
```

### Monitoring

1. **Track connection health**:
   - Monitor `lastSyncStatus` field
   - Alert on repeated failures

2. **Webhook delivery**:
   - Log all events
   - Track processing times
   - Alert on signature failures

3. **Token expiration**:
   - Notify users before expiration
   - Prompt re-authorization

## References

- [Facebook Login for Business](https://developers.facebook.com/docs/facebook-login/business-login)
- [Commerce Platform API](https://developers.facebook.com/docs/commerce-platform)
- [Graph API Documentation](https://developers.facebook.com/docs/graph-api)
- [Webhook Reference](https://developers.facebook.com/docs/graph-api/webhooks)
- [App Review Process](https://developers.facebook.com/docs/app-review)

## Support

For issues or questions:

1. Check Facebook Developer Console for errors
2. Review server logs for detailed error messages
3. Verify environment variables are set correctly
4. Test with Facebook's debugging tools
5. Consult Facebook Developer Community

---

**Implementation Date**: January 2026  
**Prisma Version**: 6.19.0  
**Next.js Version**: 16.0.3
