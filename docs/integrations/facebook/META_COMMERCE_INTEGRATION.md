# Meta (Facebook) Shop Integration Documentation

## Overview

This document provides comprehensive guidance for integrating Meta (Facebook) Shop with StormCom, enabling real-time product synchronization, storefront management, order processing, and customer messaging.

## Table of Contents

1. [Architecture](#architecture)
2. [Meta Commerce Platform Overview](#meta-commerce-platform-overview)
3. [OAuth & Authentication](#oauth--authentication)
4. [Product Catalog Management](#product-catalog-management)
5. [Order Management](#order-management)
6. [Messenger Integration](#messenger-integration)
7. [Webhooks](#webhooks)
8. [Security & Compliance](#security--compliance)
9. [API References](#api-references)

---

## Architecture

### Integration Components

```
┌─────────────────────────────────────────────────────────────┐
│                       StormCom Platform                      │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   OAuth      │  │   Product    │  │   Order      │      │
│  │   Service    │  │   Sync       │  │   Import     │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  Inventory   │  │  Messenger   │  │  Webhook     │      │
│  │  Sync        │  │  API         │  │  Handler     │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│                                                               │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        │ Graph API / Webhooks
                        │
┌───────────────────────▼─────────────────────────────────────┐
│                   Meta Platform                              │
├─────────────────────────────────────────────────────────────┤
│  • Facebook Shop                                            │
│  • Instagram Shopping                                        │
│  • Messenger                                                 │
│  • Product Catalogs                                          │
│  • Order Management                                          │
└─────────────────────────────────────────────────────────────┘
```

### Data Flow

1. **Authentication**: OAuth 2.0 flow with long-lived tokens
2. **Product Sync**: Bi-directional catalog synchronization
3. **Inventory Updates**: Real-time stock level updates
4. **Order Import**: Webhook-based order notifications
5. **Messaging**: Two-way customer communication

---

## Meta Commerce Platform Overview

### Key Concepts

#### 1. **Product Catalog**
A collection of products that can be displayed across Meta technologies (Facebook Shops, Instagram Shopping, Marketplace).

**Required Fields:**
- `id` (content_id) - Unique product identifier (matches StormCom SKU)
- `title` - Product name
- `description` - Product description
- `availability` - in stock, out of stock, preorder
- `condition` - new, refurbished, used
- `price` - Product price with currency
- `link` - Product URL (must be on same domain as checkout URL)
- `image_link` - Primary product image URL (HTTPS required)
- `brand` - Product brand

**Optional Fields:**
- `sale_price` - Discounted price
- `additional_image_link` - Up to 20 additional images
- `google_product_category` - Numeric category ID
- `product_type` - Custom category path
- `inventory` - Available quantity
- `gtin` - Global Trade Item Number (UPC/EAN)
- `size`, `color`, `material` - Variant attributes

#### 2. **Checkout URL**
A URL on your domain that receives cart information from Facebook/Instagram and displays checkout.

**Required Capabilities:**
- Parse `products` parameter (format: `productId:quantity,productId:quantity`)
- Parse `coupon` parameter (optional discount code)
- Handle UTM parameters for tracking
- Support guest checkout (no login required)
- Mobile-optimized experience
- HTTPS with valid SSL certificate

**Example:**
```
https://yourstore.com/checkout?products=SKU123%3A2%2CSKU456%3A1&coupon=SAVE10
```

#### 3. **Facebook Page**
Your business Facebook Page that hosts the Shop. Required for:
- Shop storefront
- Messenger conversations
- Customer reviews
- Product tagging in posts

---

## OAuth & Authentication

### Required Permissions

For Facebook Shop integration, request these permissions during OAuth:

**Page Permissions:**
- `pages_manage_metadata` - Create and manage shop
- `pages_read_engagement` - Read page content and comments
- `pages_show_list` - List pages user manages
- `pages_messaging` - Send and receive messages

**Commerce Permissions:**
- `commerce_management` - Manage product catalogs and orders
- `catalog_management` - Create and update product catalogs

**Business Permissions:**
- `business_management` - Access business accounts

### OAuth Flow Implementation

#### Step 1: Initialize OAuth Request

**Endpoint:** `GET https://www.facebook.com/v21.0/dialog/oauth`

**Parameters:**
- `client_id` - Your Facebook App ID
- `redirect_uri` - OAuth callback URL (must be whitelisted)
- `scope` - Comma-separated permission list
- `state` - CSRF protection token
- `response_type=code`

**Example:**
```
https://www.facebook.com/v21.0/dialog/oauth?
  client_id=YOUR_APP_ID&
  redirect_uri=https://stormcom.example/api/integrations/facebook/oauth/callback&
  scope=pages_manage_metadata,pages_read_engagement,commerce_management,catalog_management,pages_messaging&
  state=RANDOM_CSRF_TOKEN&
  response_type=code
```

#### Step 2: Handle Callback

User authorizes and Facebook redirects to your `redirect_uri` with:
- `code` - Authorization code (exchange for access token)
- `state` - Your CSRF token (verify matches)

**Exchange code for token:**

```bash
POST https://graph.facebook.com/v21.0/oauth/access_token
  ?client_id=YOUR_APP_ID
  &client_secret=YOUR_APP_SECRET
  &redirect_uri=YOUR_REDIRECT_URI
  &code=AUTHORIZATION_CODE
```

**Response:**
```json
{
  "access_token": "short_lived_token",
  "token_type": "bearer",
  "expires_in": 5184000  // 60 days for user tokens
}
```

#### Step 3: Exchange for Long-Lived Token

```bash
GET https://graph.facebook.com/v21.0/oauth/access_token
  ?grant_type=fb_exchange_token
  &client_id=YOUR_APP_ID
  &client_secret=YOUR_APP_SECRET
  &fb_exchange_token=SHORT_LIVED_TOKEN
```

**Response:**
```json
{
  "access_token": "long_lived_token",
  "token_type": "bearer",
  "expires_in": 5184000  // 60 days
}
```

#### Step 4: Get Page Access Token

Page tokens don't expire if the user token is long-lived:

```bash
GET https://graph.facebook.com/v21.0/me/accounts
  ?access_token=USER_ACCESS_TOKEN
```

**Response:**
```json
{
  "data": [
    {
      "access_token": "PAGE_ACCESS_TOKEN",
      "category": "Retail",
      "name": "My Store",
      "id": "PAGE_ID",
      "tasks": ["MANAGE", "CREATE_CONTENT"]
    }
  ]
}
```

### Token Storage

**CRITICAL SECURITY REQUIREMENTS:**
- Encrypt all tokens at rest using AES-256
- Store encryption key in environment variable (not in database)
- Never log or expose tokens in responses
- Implement token rotation before expiry
- Use `appsecret_proof` for enhanced security

**Token Refresh Strategy:**
- Check token validity daily
- Auto-refresh 7 days before expiry
- Alert merchant if refresh fails
- Disable integration if token expires

---

## Product Catalog Management

### Creating a Catalog

**Endpoint:** `POST https://graph.facebook.com/v21.0/{business_id}/owned_product_catalogs`

**Request:**
```json
{
  "name": "StormCom - Store Name",
  "vertical": "commerce",  // For e-commerce
  "access_token": "PAGE_ACCESS_TOKEN"
}
```

**Response:**
```json
{
  "id": "CATALOG_ID"
}
```

### Adding Products (Individual)

**Endpoint:** `POST https://graph.facebook.com/v21.0/{catalog_id}/products`

**Request:**
```json
{
  "retailer_id": "SKU123",  // Your unique product ID
  "name": "Blue T-Shirt",
  "description": "Comfortable cotton t-shirt in blue",
  "url": "https://yourstore.com/products/blue-tshirt",
  "image_url": "https://yourstore.com/images/blue-tshirt.jpg",
  "availability": "in stock",
  "condition": "new",
  "price": "1999 USD",  // Price in cents with currency
  "brand": "Your Brand",
  "inventory": 50,
  "access_token": "PAGE_ACCESS_TOKEN"
}
```

### Batch Product Updates

For catalogs with 100+ products, use Batch API:

**Endpoint:** `POST https://graph.facebook.com/v21.0/{catalog_id}/batch`

**Request:**
```json
{
  "access_token": "PAGE_ACCESS_TOKEN",
  "requests": [
    {
      "method": "UPDATE",
      "retailer_id": "SKU123",
      "data": {
        "name": "Blue T-Shirt - Updated",
        "price": "1799 USD",
        "inventory": 45
      }
    },
    {
      "method": "CREATE",
      "retailer_id": "SKU456",
      "data": {
        "name": "Red Hoodie",
        "description": "Warm red hoodie",
        "url": "https://yourstore.com/products/red-hoodie",
        "image_url": "https://yourstore.com/images/red-hoodie.jpg",
        "availability": "in stock",
        "condition": "new",
        "price": "4999 USD",
        "brand": "Your Brand"
      }
    }
  ]
}
```

**Response:**
```json
{
  "handles": [
    "BATCH_HANDLE_ID"
  ]
}
```

### Check Batch Status

**Endpoint:** `GET https://graph.facebook.com/v21.0/{catalog_id}/check_batch_request_status`

**Parameters:**
- `handle` - Batch handle ID from batch request
- `access_token` - Page access token

**Response:**
```json
{
  "status": "finished",  // pending, in_progress, finished, failed
  "errors": [],
  "warnings": [],
  "stats": {
    "total": 2,
    "created": 1,
    "updated": 1,
    "skipped": 0,
    "failed": 0
  }
}
```

### Product Field Mapping

| StormCom Field | Facebook Field | Required | Notes |
|---------------|----------------|----------|-------|
| `sku` | `retailer_id` | Yes | Unique identifier |
| `name` | `name` | Yes | Product title |
| `description` | `description` | Yes | Plain text or HTML |
| `price` | `price` | Yes | Format: "2999 USD" (cents) |
| `compareAtPrice` | `sale_price` | No | If on sale |
| `images[0]` | `image_url` | Yes | HTTPS URL |
| `images[1+]` | `additional_image_link` | No | Up to 20 images |
| `inventoryQty` | `inventory` | Yes | Stock quantity |
| `status` | `availability` | Yes | "in stock" / "out of stock" |
| `brand.name` | `brand` | Yes | Brand name |
| `category.name` | `product_type` | No | Category path |

---

## Order Management

### Order Webhook Events

Facebook sends webhook notifications for order lifecycle events:

**Event Types:**
- `order.created` - New order placed
- `order.updated` - Order status changed
- `order.cancelled` - Order cancelled by customer
- `order.refunded` - Order refunded

### Webhook Payload Structure

**Example: `order.created`**
```json
{
  "object": "commerce_order",
  "entry": [
    {
      "id": "PAGE_ID",
      "time": 1731654321,
      "changes": [
        {
          "field": "order",
          "value": {
            "order_id": "FB_ORDER_ID",
            "order_status": "CREATED",
            "created_time": "2024-01-15T10:30:00+0000",
            "channel": "facebook",
            "buyer_details": {
              "name": "John Doe",
              "email": "john@example.com",
              "phone": "+1234567890"
            },
            "shipping_address": {
              "street1": "123 Main St",
              "city": "New York",
              "state": "NY",
              "postal_code": "10001",
              "country": "US"
            },
            "items": [
              {
                "retailer_id": "SKU123",
                "quantity": 2,
                "price_per_unit": {
                  "amount": "19.99",
                  "currency": "USD"
                }
              }
            ],
            "order_total": {
              "amount": "39.98",
              "currency": "USD"
            }
          }
        }
      ]
    }
  ]
}
```

---

## Messenger Integration

### Subscribing to Page

**Endpoint:** `POST https://graph.facebook.com/v21.0/{page_id}/subscribed_apps`

**Request:**
```json
{
  "subscribed_fields": [
    "messages",
    "messaging_postbacks",
    "messaging_optins",
    "message_deliveries",
    "message_reads"
  ],
  "access_token": "PAGE_ACCESS_TOKEN"
}
```

### Fetching Conversations

**Endpoint:** `GET https://graph.facebook.com/v21.0/{page_id}/conversations`

**Parameters:**
- `fields` - `id,updated_time,message_count,unread_count,participants,senders,snippet`
- `access_token` - Page access token

---

## Webhooks

### Webhook Verification

Facebook verifies your webhook endpoint during setup:

**Request:** `GET /api/webhooks/facebook`

**Parameters:**
- `hub.mode=subscribe`
- `hub.challenge=random_string`
- `hub.verify_token=YOUR_VERIFY_TOKEN`

**Response:**
Return the `hub.challenge` value if `hub.verify_token` matches your configured token.

### Signature Validation

**CRITICAL SECURITY:** Always validate webhook signatures to ensure requests are from Facebook.

**Header:** `X-Hub-Signature-256: sha256=SIGNATURE`

**Validation:**
```typescript
import crypto from 'crypto';

function validateSignature(
  payload: string,
  signature: string,
  secret: string
): boolean {
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');
  
  return signature === `sha256=${expectedSignature}`;
}
```

---

## Security & Compliance

### Token Security

1. **Encryption at Rest**
   ```typescript
   import crypto from 'crypto';
   
   const algorithm = 'aes-256-cbc';
   const key = Buffer.from(process.env.ENCRYPTION_KEY!, 'hex');
   
   function encrypt(text: string): string {
     const iv = crypto.randomBytes(16);
     const cipher = crypto.createCipheriv(algorithm, key, iv);
     const encrypted = Buffer.concat([
       cipher.update(text),
       cipher.final()
     ]);
     return `${iv.toString('hex')}:${encrypted.toString('hex')}`;
   }
   
   function decrypt(text: string): string {
     const [ivHex, encryptedHex] = text.split(':');
     const iv = Buffer.from(ivHex, 'hex');
     const encrypted = Buffer.from(encryptedHex, 'hex');
     const decipher = crypto.createDecipheriv(algorithm, key, iv);
     const decrypted = Buffer.concat([
       decipher.update(encrypted),
       decipher.final()
     ]);
     return decrypted.toString();
   }
   ```

2. **appsecret_proof**
   For enhanced security, include `appsecret_proof` with Graph API requests:
   
   ```typescript
   const appsecret_proof = crypto
     .createHmac('sha256', APP_SECRET)
     .update(access_token)
     .digest('hex');
   
   // Add to request
   const url = `https://graph.facebook.com/v21.0/me?access_token=${access_token}&appsecret_proof=${appsecret_proof}`;
   ```

3. **HTTPS Required**
   - All webhook URLs must use HTTPS
   - Valid SSL certificate (not self-signed)
   - TLS 1.2 or higher

---

## API References

### StormCom API Endpoints

#### OAuth
- `GET /api/integrations/facebook/oauth/connect` - Start OAuth flow
- `GET /api/integrations/facebook/oauth/callback` - OAuth callback
- `DELETE /api/integrations/facebook/disconnect` - Disconnect integration

#### Product Sync
- `POST /api/integrations/facebook/sync/products` - Trigger full sync
- `POST /api/integrations/facebook/sync/product/:id` - Sync single product
- `GET /api/integrations/facebook/sync/status` - Check sync status

#### Orders
- `GET /api/integrations/facebook/orders` - List Facebook orders
- `GET /api/integrations/facebook/orders/:id` - Get order details

#### Messenger
- `GET /api/integrations/facebook/conversations` - List conversations
- `GET /api/integrations/facebook/conversations/:id/messages` - Get messages
- `POST /api/integrations/facebook/conversations/:id/messages` - Send message

#### Webhooks
- `GET /api/webhooks/facebook` - Webhook verification
- `POST /api/webhooks/facebook` - Webhook events

#### Status
- `GET /api/integrations/facebook/status` - Health check and metrics

### Meta Graph API Endpoints

**Base URL:** `https://graph.facebook.com/v21.0`

#### Authentication
- `GET /oauth/access_token` - Exchange code for token
- `GET /me/accounts` - Get pages managed by user

#### Catalogs
- `POST /{business_id}/owned_product_catalogs` - Create catalog
- `GET /{catalog_id}` - Get catalog details
- `POST /{catalog_id}/products` - Add product
- `POST /{catalog_id}/batch` - Batch product updates
- `GET /{catalog_id}/check_batch_request_status` - Check batch status

#### Messenger
- `POST /{page_id}/subscribed_apps` - Subscribe to page events
- `GET /{page_id}/conversations` - List conversations
- `GET /{conversation_id}/messages` - Get messages
- `POST /me/messages` - Send message

---

## Troubleshooting

### Common Issues

**1. OAuth Fails with "redirect_uri mismatch"**
- Ensure callback URL is whitelisted in Facebook App settings
- Check for trailing slashes (must match exactly)

**2. Products Not Appearing in Catalog**
- Verify all required fields are present
- Check image URLs are HTTPS
- Ensure price format is correct (cents + currency)
- Review catalog diagnostics in Commerce Manager

**3. Webhooks Not Received**
- Verify webhook URL is HTTPS with valid SSL
- Check webhook subscriptions in App settings
- Ensure webhook responds within 20 seconds
- Review webhook delivery logs in App dashboard

**4. Token Expired Error**
- Implement token refresh before expiry
- Check token validity with Graph API
- Request new token if refresh fails

---

## Support & Resources

### Official Documentation
- [Meta Commerce Platform](https://developers.facebook.com/docs/commerce-platform/)
- [Graph API](https://developers.facebook.com/docs/graph-api/)
- [Webhooks](https://developers.facebook.com/docs/graph-api/webhooks/)
- [Messenger Platform](https://developers.facebook.com/docs/messenger-platform/)
- [Facebook Login](https://developers.facebook.com/docs/facebook-login/)

### Community
- [Meta Developer Community](https://developers.facebook.com/community/)
- [Stack Overflow - facebook-graph-api](https://stackoverflow.com/questions/tagged/facebook-graph-api)
