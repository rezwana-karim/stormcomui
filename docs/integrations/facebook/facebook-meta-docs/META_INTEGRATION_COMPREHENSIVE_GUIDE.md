# Meta (Facebook) Integration Comprehensive Guide for StormCom

**Research Date**: January 17, 2026  
**StormCom Platform**: Next.js 16 Multi-Tenant SaaS E-commerce  
**API Version**: Graph API v24.0

---

## Table of Contents

1. [Overview](#overview)
2. [Critical Deadlines](#critical-deadlines)
3. [Commerce Platform Integration](#commerce-platform-integration)
4. [Authentication: Facebook Login](#authentication-facebook-login)
5. [Catalog API](#catalog-api)
6. [Marketing & Conversions API](#marketing--conversions-api)
7. [Webhooks Integration](#webhooks-integration)
8. [Messenger Platform](#messenger-platform)
9. [Meta Business Extension (MBE)](#meta-business-extension-mbe)
10. [Pages API & Insights](#pages-api--insights)
11. [Implementation Checklist](#implementation-checklist)
12. [Troubleshooting Guides](#troubleshooting-guides) ← **NEW**

---

## Troubleshooting Guides

### OAuth & Development Mode Issues

If you're experiencing issues connecting Facebook integration, see these guides:

#### Error #100: Deprecated Fields ⚠️ NEW
**Symptom**: `Facebook API error: (#100) Tried accessing nonexisting field (perms)`

📘 **Quick Fix**:
- [ERROR_100_QUICK_FIX.md](./ERROR_100_QUICK_FIX.md) - Quick reference (already fixed in code!)

📗 **Complete Guide**:
- [ERROR_100_FIX_COMPLETE.md](./ERROR_100_FIX_COMPLETE.md) - Full technical details and testing

**Root Cause**: The `perms` field on Facebook Page object is deprecated in Graph API v24.0  
**Status**: ✅ Fixed in code (updated to v24.0, removed deprecated field)  
**Action**: Just test the OAuth flow (add Tester role first)

#### OAuth Missing Parameters
**Symptom**: `error=missing_params` in callback URL

📘 **Quick Start**:
- [QUICK_REFERENCE.md](./QUICK_REFERENCE.md) - Quick reference card (print-friendly, 5-minute fix)

📗 **Step-by-Step Guides**:
- [HOW_TO_ADD_TESTER.md](./HOW_TO_ADD_TESTER.md) - Visual guide to add Testers (recommended for beginners)
- [FACEBOOK_OAUTH_FIX_SUMMARY.md](./FACEBOOK_OAUTH_FIX_SUMMARY.md) - Implementation summary and testing instructions

📕 **Technical Reference**:
- [OAUTH_DEVELOPMENT_MODE_TROUBLESHOOTING.md](./OAUTH_DEVELOPMENT_MODE_TROUBLESHOOTING.md) - Complete troubleshooting guide with debugging

**Root Cause**: Development mode apps only allow Admins, Developers, and Testers to authorize.

**Quick Fix**: Add your Facebook account as a Tester in the Facebook App Dashboard (takes 5 minutes).

---

## Overview

The Meta Developer Platform provides a comprehensive suite of APIs for integrating e-commerce, authentication, marketing, and messaging capabilities. This guide consolidates research from 30+ Meta documentation pages to provide implementation guidelines for StormCom.

### Key Integration Points for StormCom

| Priority | API | Use Case |
|----------|-----|----------|
| 1 | Commerce Platform | Shop management, Checkout URL handler |
| 2 | Facebook Login for Business | Seller authentication |
| 3 | Catalog API | Product sync with Meta shops |
| 4 | Conversions API | Server-side event tracking |
| 5 | Webhooks | Real-time order notifications |
| 6 | Messenger Platform | Customer support chat |

---

## Critical Deadlines

⚠️ **ACTION REQUIRED** - Plan migrations before these dates:

| Deadline | Change | Impact |
|----------|--------|--------|
| **August 11, 2025** | Shops Ads API migration to simplified version | Ads may stop working |
| **September 4, 2025** | Onsite checkout deprecated on Facebook/Instagram | Must use Checkout URL |
| **November 15, 2025** | Page Insights metrics deprecated | Update analytics queries |
| **February 10, 2026** | Social Plugins (Like/Comment buttons) deprecated | Plugins render as 0x0 pixel |

---

## Commerce Platform Integration

### Overview

The Commerce Platform enables deep integration with Meta's e-commerce tools including Shops, Marketplace, and Instagram Shopping. It's powered by the Graph API and allows:

- Seller onboarding experience
- Product catalog management
- Order management flows

### Core Concepts

| Term | Description |
|------|-------------|
| **Commerce Account** | Central hub connecting Facebook Page, Catalog, and optionally Instagram |
| **Catalog** | Container of product information (title, price, inventory, images) |
| **Shop** | Storefront visible on Facebook/Instagram |
| **Product Feed** | Flat file (CSV/TSV/XML) containing product data |
| **Checkout URL** | Your website endpoint receiving cart info from Meta |
| **Commerce Manager** | Web dashboard for managing shops, catalogs, orders |

### Checkout URL Integration (CRITICAL)

Since onsite checkout is being deprecated **September 4, 2025**, the Checkout URL is the primary integration point.

#### URL Format
```
https://www.example.com/checkout?products={encoded_products}&coupon={code}&cart_origin={source}
```

#### Products Parameter Format
- Comma-separated: `products=12345:3,23456:1`
- Format: `{product_id}:{quantity}` (URL encoded: `%3A` for `:`, `%2C` for `,`)

#### Next.js Implementation Example

```typescript
// src/app/api/meta-checkout/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const productsParam = searchParams.get('products') || '';
  const coupon = searchParams.get('coupon');
  const cartOrigin = searchParams.get('cart_origin'); // 'facebook', 'instagram', 'meta_shops'
  const utmSource = searchParams.get('utm_source');
  const utmMedium = searchParams.get('utm_medium');

  // Parse products
  const products = productsParam.split(',').map(entry => {
    const [productId, quantity] = entry.split(':');
    return { productId, quantity: parseInt(quantity) || 1 };
  });

  // Validate products exist in your database
  const validProducts = await prisma.product.findMany({
    where: { 
      metaProductId: { in: products.map(p => p.productId) } 
    }
  });

  // Build cart session
  const cartItems = validProducts.map(product => {
    const requested = products.find(p => p.productId === product.metaProductId);
    return {
      productId: product.id,
      quantity: requested?.quantity || 1,
      price: product.price
    };
  });

  // Store cart in session/database
  // Apply coupon if valid
  // Redirect to checkout with cart populated

  return NextResponse.redirect(
    new URL(`/checkout?cart=${encodeURIComponent(JSON.stringify(cartItems))}`, request.url)
  );
}
```

#### Best Practices for Checkout URL

1. **Clear existing cart** on each Meta callback
2. **Enable guest checkout** (no login required)
3. **Accept product IDs** matching your Meta catalog
4. **Apply coupons** automatically and show discount
5. **Support UTM parameters** for tracking:
   - `utm_source=IGShopping`
   - `utm_medium=Social`
   - `cart_origin=facebook|instagram|meta_shops`
6. **Include express payment** (PayPal, Apple Pay)
7. **Mobile-optimized** checkout page

### Order Management API

#### Order States

| State | Description |
|-------|-------------|
| `FB_PROCESSING` | Order being processed by Meta (no actions allowed) |
| `CREATED` | Ready to be acknowledged and imported |
| `IN_PROGRESS` | Acknowledged, ready for fulfillment |
| `COMPLETED` | Order shipped with tracking |
| `CANCELLED` | Order cancelled |

#### Order Lifecycle
```
FB_PROCESSING → CREATED → (acknowledge) → IN_PROGRESS → (ship) → COMPLETED
                              ↓                           ↓
                        (cancel) → CANCELLED         (refund)
```

#### API Endpoints

```bash
# List orders
GET /{CMS_ID}/commerce_orders?state=CREATED&access_token={token}

# Get order details
GET /{ORDER_ID}?fields=buyer_details,items,shipping_address,estimated_payment_details

# Acknowledge order (move to IN_PROGRESS)
POST /{ORDER_ID}/acknowledgement

# Mark as shipped
POST /{ORDER_ID}/shipments

# Cancel order
POST /{ORDER_ID}/cancellations

# Refund order
POST /{ORDER_ID}/refunds
```

#### Requirements
- Use Page Access Token with `EDITOR` role or above
- Include `idempotency_key` (unique UUID) in all POST requests
- Pass `merchant_order_reference` when acknowledging

---

## Authentication: Facebook Login

### Facebook Login for Business (Recommended for B2B)

Facebook Login for Business is the preferred solution for tech providers building integrations with Meta's business tools.

#### Key Features

- **System User Access Tokens (SUAT)**: For automated, programmatic actions
- **User Access Tokens**: For real-time user-initiated actions
- **Configuration-based login**: Define permissions and assets in App Dashboard

#### Supported Products

- Commerce Platform
- Marketing API
- Messenger Platform
- Meta Business Extension
- Meta Pixel
- Pages API
- Webhooks
- WhatsApp Business Platform

#### Implementation Steps

1. **Create Business Type App** at [developers.facebook.com](https://developers.facebook.com/apps)
2. **Add Facebook Login for Business** product
3. **Create Configuration** with required permissions
4. **Invoke Login Dialog** with configuration ID

```javascript
// JavaScript SDK implementation
FB.login(
  function(response) {
    console.log(response);
  },
  {
    config_id: '<CONFIG_ID>',
    response_type: 'code',  // For SUAT
    override_default_response_type: true
  }
);

// Exchange code for access token
GET https://graph.facebook.com/v24.0/oauth/access_token?
  client_id=<APP_ID>
  &client_secret=<APP_SECRET>
  &code=<CODE>
```

#### Required Permissions for Commerce

| Permission | Purpose |
|------------|---------|
| `catalog_management` | Manage product catalogs |
| `commerce_manage_accounts` | Manage commerce accounts |
| `commerce_account_manage_orders` | Process orders |
| `commerce_account_read_reports` | Finance reporting |
| `pages_read_engagement` | Page insights |
| `pages_manage_posts` | Publish to Page |

### Standard Facebook Login (Consumer Apps)

For consumer-facing authentication:

```typescript
// Next.js NextAuth configuration
// src/lib/auth.ts
import FacebookProvider from 'next-auth/providers/facebook';

export const authOptions = {
  providers: [
    FacebookProvider({
      clientId: process.env.FACEBOOK_CLIENT_ID!,
      clientSecret: process.env.FACEBOOK_CLIENT_SECRET!,
      authorization: {
        params: {
          scope: 'email,public_profile'
        }
      }
    }),
  ],
  callbacks: {
    async jwt({ token, account }) {
      if (account) {
        token.accessToken = account.access_token;
      }
      return token;
    },
  },
};
```

---

## Catalog API

### Overview

A Facebook catalog is a container for product information used for:
- Advantage+ Catalog Ads
- Commerce/Shops
- Instagram Shopping
- WhatsApp conversational commerce

### Required Fields

| Field | Description |
|-------|-------------|
| `id` | Unique product identifier |
| `title` | Product name |
| `description` | Product description |
| `availability` | `in stock`, `out of stock`, `preorder` |
| `condition` | `new`, `refurbished`, `used` |
| `price` | Price with currency (e.g., `9.99 USD`) |
| `link` | Product page URL |
| `image_link` | Primary image URL (min 500x500 px) |
| `brand` | Product brand |

### Additional Fields for Commerce

| Field | Description |
|-------|-------------|
| `quantity_to_sell_on_facebook` | Inventory count |
| `google_product_category` | For tax calculations |
| `fb_product_category` | Alternative to Google category |

### Batch API for Real-Time Updates

```bash
# Send item updates
POST /{catalog_id}/batch
Content-Type: application/json

{
  "requests": [
    {
      "method": "UPDATE",
      "retailer_id": "product-123",
      "data": {
        "availability": "in stock",
        "quantity_to_sell_on_facebook": 50
      }
    }
  ]
}

# Check batch status
GET /{catalog_id}/check_batch_request_status?handle={handle}
```

### Sync Requirements (Partner Quality Bar)

| Sync Type | Frequency |
|-----------|-----------|
| Full catalog sync | Minimum every **24 hours** |
| Delta sync | Every **1 hour** |
| High volatility (inventory/pricing) | Every **15 minutes** via Batch API |

---

## Marketing & Conversions API

### Conversions API Overview

The Conversions API creates a server-to-server connection for sending marketing data to Meta systems. It improves:

- Ad targeting accuracy
- Cost per result optimization
- Attribution measurement

### Integration Steps

1. **Choose integration method**: Direct API, Partner integration, or Gateway
2. **Implement event sending**: POST to `/v24.0/{pixel_id}/events`
3. **Verify setup**: Check Events Manager for received events
4. **Enable deduplication**: Use `event_id` to match browser and server events

### Event Parameters

```typescript
// Server-side event example
const eventData = {
  data: [{
    event_name: 'Purchase',
    event_time: Math.floor(Date.now() / 1000),
    event_id: 'unique-event-id-123', // For deduplication
    action_source: 'website',
    user_data: {
      em: hashSHA256(email),      // Hashed email
      ph: hashSHA256(phone),      // Hashed phone
      fn: hashSHA256(firstName),  // Hashed first name
      ln: hashSHA256(lastName),   // Hashed last name
      client_ip_address: clientIp,
      client_user_agent: userAgent,
      fbc: fbcCookie,             // Facebook click ID
      fbp: fbpCookie,             // Facebook browser ID
    },
    custom_data: {
      currency: 'USD',
      value: 99.99,
      content_ids: ['product-123', 'product-456'],
      content_type: 'product',
      order_id: 'order-789',
    },
  }],
  access_token: process.env.META_ACCESS_TOKEN,
};

// POST to Graph API
const response = await fetch(
  `https://graph.facebook.com/v24.0/${pixelId}/events`,
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(eventData),
  }
);
```

### Standard Events for E-commerce

| Event | When to Send |
|-------|--------------|
| `PageView` | Every page load |
| `ViewContent` | Product page view |
| `AddToCart` | Add to cart action |
| `InitiateCheckout` | Begin checkout |
| `AddPaymentInfo` | Payment info entered |
| `Purchase` | Order completed |
| `Search` | Search performed |

### Meta Pixel (Client-Side)

```html
<!-- Base Pixel Code -->
<script>
!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '{pixel-id}');
fbq('track', 'PageView');
</script>
```

---

## Webhooks Integration

### Overview

Webhooks provide real-time HTTP notifications of changes to Meta social graph objects.

### Setup Requirements

1. **HTTPS endpoint** with valid TLS/SSL certificate (self-signed not supported)
2. **Verification endpoint** responding to GET requests with challenge
3. **Event handling** for POST requests with JSON payload

### Webhook Verification

```typescript
// src/app/api/webhooks/meta/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  if (mode === 'subscribe' && token === process.env.META_WEBHOOK_VERIFY_TOKEN) {
    return new NextResponse(challenge, { status: 200 });
  }
  return new NextResponse('Forbidden', { status: 403 });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  
  // Verify signature (recommended)
  const signature = request.headers.get('x-hub-signature-256');
  // ... verify HMAC-SHA256 signature
  
  // Process webhook events
  for (const entry of body.entry) {
    for (const change of entry.changes) {
      await processWebhookEvent(change);
    }
  }

  return new NextResponse('OK', { status: 200 });
}
```

### Commerce Webhook Events

| Event | Description |
|-------|-------------|
| `orders` | New order created |
| `order_fulfillments` | Order shipped |
| `order_cancellations` | Order cancelled |
| `inventory` | Inventory changes |

---

## Messenger Platform

### Overview

The Messenger Platform enables building messaging solutions for Facebook and Instagram.

### Key Features

- **Send/receive messages**: Text, media, templates
- **Webview**: Build web-based experiences within Messenger
- **NLP**: Built-in natural language processing
- **Analytics**: Message delivery and engagement metrics

### Message Types

| Type | Description |
|------|-------------|
| Text | Simple text messages |
| Media | Images, videos, audio, files |
| Templates | Structured messages (buttons, cards, receipts) |
| Quick Replies | Predefined response options |

### Send API Example

```typescript
const sendMessage = async (recipientId: string, message: string) => {
  const response = await fetch(
    `https://graph.facebook.com/v24.0/me/messages?access_token=${pageAccessToken}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recipient: { id: recipientId },
        message: { text: message },
      }),
    }
  );
  return response.json();
};
```

### Required Permissions

| Permission | Purpose |
|------------|---------|
| `pages_messaging` | Send messages as Page |
| `pages_manage_metadata` | Manage Page settings |

---

## Meta Business Extension (MBE)

### Overview

MBE is a popup-based solution for easily setting up:
- Meta Pixel
- Catalog
- Shops (optional)

### Use Case: Partner Integration

MBE is recommended for partners who need to onboard multiple sellers/merchants.

### Integration Flow

1. **Install MBE** via OAuth popup
2. **Receive webhooks** for `fbe_install` events
3. **Store access tokens** per seller
4. **Manage assets** (Pixel, Catalog, Shop) via API

### OAuth Entry Point

```typescript
const fbeUrl = `https://facebook.com/dialog/oauth?
  client_id=${FB_APP_ID}
  &scope=manage_business_extension,catalog_management
  &redirect_uri=${YOUR_REDIRECT_URL}
  &extras=${JSON.stringify({
    setup: {
      external_business_id: "seller-123",
      channel: "ECOMMERCE",
      business_vertical: "ECOMMERCE"
    }
  })}`;
```

---

## Pages API & Insights

### Pages API Overview

Manage Facebook Page settings, content, and interactions:
- Create/update posts
- Manage comments
- Get page insights
- Handle webhooks

### Key Permissions

| Permission | Purpose |
|------------|---------|
| `pages_read_engagement` | Read Page insights |
| `pages_manage_posts` | Create/edit posts |
| `pages_manage_engagement` | Manage comments |

### Page Insights Metrics

| Metric | Description | Period |
|--------|-------------|--------|
| `page_impressions` | Times Page content viewed | day, week, days_28 |
| `page_post_engagements` | Reactions, comments, shares | day, week, days_28 |
| `page_fans` | Total Page likes | day |
| `page_views_total` | Page profile views | day, week, days_28 |

### Example Request

```bash
GET /{page-id}/insights?metric=page_impressions,page_post_engagements
  &period=day
  &access_token={page-access-token}
```

### Limitations

- Data only available for Pages with 100+ likes
- Most metrics update every 24 hours
- Only last 2 years of data available
- Max 90 days per query with `since`/`until`

---

## Implementation Checklist

### Phase 1: Foundation (Week 1-2)

- [ ] Create Meta Developer App (Business type)
- [ ] Set up Facebook Login for Business configuration
- [ ] Implement OAuth flow with NextAuth
- [ ] Configure webhook endpoint with verification
- [ ] Set up test Commerce Account

### Phase 2: Commerce Integration (Week 3-4)

- [ ] Implement Checkout URL handler (`/api/meta-checkout`)
- [ ] Build product sync with Catalog Batch API
- [ ] Implement Order Management API integration
- [ ] Set up order webhooks processing
- [ ] Configure inventory sync (15-minute intervals)

### Phase 3: Marketing & Analytics (Week 5-6)

- [ ] Implement Conversions API for server-side events
- [ ] Add Meta Pixel to frontend with event tracking
- [ ] Set up event deduplication (`event_id` matching)
- [ ] Configure custom conversions in Events Manager
- [ ] Implement Page Insights dashboard

### Phase 4: Messaging & Support (Week 7-8)

- [ ] Set up Messenger Platform integration
- [ ] Implement customer support chat widget
- [ ] Configure message templates for order updates
- [ ] Set up automated responses for common queries

### Environment Variables

```env
# Meta/Facebook Configuration
META_APP_ID=your_app_id
META_APP_SECRET=your_app_secret
META_PIXEL_ID=your_pixel_id
META_ACCESS_TOKEN=your_system_user_access_token
META_WEBHOOK_VERIFY_TOKEN=your_webhook_verify_token
META_CATALOG_ID=your_catalog_id
META_COMMERCE_ACCOUNT_ID=your_commerce_account_id
META_PAGE_ID=your_page_id
META_PAGE_ACCESS_TOKEN=your_page_access_token
```

---

## Resources

### Official Documentation
- [Commerce Platform](https://developers.facebook.com/docs/commerce-platform/)
- [Marketing API](https://developers.facebook.com/docs/marketing-api/)
- [Conversions API](https://developers.facebook.com/docs/marketing-api/conversions-api/)
- [Messenger Platform](https://developers.facebook.com/docs/messenger-platform/)
- [Facebook Login](https://developers.facebook.com/docs/facebook-login/)

### Tools
- [Ads Manager](https://www.facebook.com/ads/manager)
- [Commerce Manager](https://www.facebook.com/commerce_manager)
- [Events Manager](https://www.facebook.com/events_manager)
- [Graph API Explorer](https://developers.facebook.com/tools/explorer/)
- [App Dashboard](https://developers.facebook.com/apps)

### Support
- [Developer Support](https://developers.facebook.com/support/)
- [Bug Tool](https://developers.facebook.com/support/bugs/)
- [Platform Status](https://metastatus.com/)
- [Developer Community Forum](https://www.facebook.com/groups/fbdevelopers/)

---

*This guide was compiled from comprehensive research of Meta Developer documentation. For the most up-to-date information, always refer to the official Meta Developer documentation.*
