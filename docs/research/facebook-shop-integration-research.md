# Facebook Shop Integration - Technical Research

**Date**: December 26, 2025  
**Version**: 1.0  
**Target Platform**: StormCom Multi-Tenant SaaS  
**Facebook API Version**: v21.0 (Latest Stable as of Dec 2025)

---

## Executive Summary

This document outlines the comprehensive research for integrating Facebook Shop into StormCom, enabling vendors to:
1. Connect their Facebook Business Page via OAuth
2. Automatically sync product catalogs to Facebook Commerce
3. Receive and process orders from Facebook Shops
4. Handle customer inquiries via Facebook Messenger
5. Sync inventory updates in real-time

---

## Facebook Commerce Platform Overview

### Key Components

1. **Facebook Business Page**: Required for Commerce features
2. **Meta Commerce Manager**: Dashboard for managing shops
3. **Facebook Product Catalog**: Container for product data
4. **Facebook Shops**: Storefront on Facebook
5. **Instagram Shopping**: Product tagging on Instagram (requires Facebook Catalog)
6. **Facebook Messenger**: Customer communication channel

### Prerequisites

- Facebook Business Page (verified)
- Facebook App (Developer account required)
- HTTPS domain (for webhooks)
- Business verification (for advanced features)

---

## Facebook Graph API v21.0

### Base URL
```
https://graph.facebook.com/v21.0
```

### Authentication

#### OAuth 2.0 Flow

**Step 1: Initiate OAuth**
```
GET https://www.facebook.com/v21.0/dialog/oauth?
  client_id={app-id}
  &redirect_uri={redirect-uri}
  &state={state-param}
  &scope=business_management,catalog_management,commerce_account_manage_orders,pages_show_list,pages_read_engagement,pages_manage_metadata,pages_messaging
```

**Required Scopes**:
- `pages_show_list` - List Facebook Pages
- `pages_read_engagement` - Read Page engagement data
- `pages_manage_metadata` - Manage Page settings
- `business_management` - Required dependency for catalog_management
- `catalog_management` - Create and manage product catalogs
- `commerce_account_manage_orders` - Access and manage orders
- `pages_messaging` - Send and receive messages
- `instagram_basic` - (Optional) Instagram Shopping
- `instagram_shopping_tag_products` - (Optional) Tag products on Instagram

**Step 2: Exchange Code for Access Token**
```
GET https://graph.facebook.com/v21.0/oauth/access_token?
  client_id={app-id}
  &redirect_uri={redirect-uri}
  &client_secret={app-secret}
  &code={code-parameter}
```

**Step 3: Get Long-Lived Token**
```
GET https://graph.facebook.com/v21.0/oauth/access_token?
  grant_type=fb_exchange_token
  &client_id={app-id}
  &client_secret={app-secret}
  &fb_exchange_token={short-lived-token}
```

Long-lived tokens expire in 60 days. Use refresh tokens to maintain access.

---

## Product Catalog Management

### 1. Create Product Catalog

**Endpoint**: `POST /v21.0/{page-id}/product_catalogs`

```json
{
  "name": "StormCom Store - {vendor-name}",
  "vertical": "commerce"
}
```

**Response**:
```json
{
  "id": "123456789"
}
```

### 2. Add Products to Catalog

**Endpoint**: `POST /v21.0/{catalog-id}/products`

```json
{
  "retailer_id": "stormcom_{product_id}",
  "name": "Product Name",
  "description": "Product description",
  "price": "2999",
  "currency": "BDT",
  "availability": "in stock",
  "condition": "new",
  "brand": "Brand Name",
  "url": "https://{store-slug}.stormcom.app/products/{product-slug}",
  "image_url": "https://cdn.stormcom.app/products/image.jpg",
  "additional_image_urls": [
    "https://cdn.stormcom.app/products/image2.jpg",
    "https://cdn.stormcom.app/products/image3.jpg"
  ],
  "inventory": 50,
  "category": "Electronics > Smartphones",
  "custom_data": {
    "sku": "SKU123",
    "weight": "200g",
    "dimensions": "15x7x0.8cm"
  }
}
```

**Required Fields**:
- `retailer_id` - Unique identifier (use StormCom product ID)
- `name` - Product name (max 150 chars)
- `description` - Product description (max 5000 chars)
- `price` - Price in minor units (2999 = 29.99 BDT)
- `currency` - ISO 4217 currency code (BDT for Bangladesh)
- `availability` - `in stock`, `out of stock`, `preorder`, `available for order`, `discontinued`
- `condition` - `new`, `refurbished`, `used`
- `url` - Product URL on storefront
- `image_url` - Main product image (min 500x500px, HTTPS)

**Optional But Recommended**:
- `brand` - Brand name
- `inventory` - Stock quantity
- `category` - Google Product Category
- `sale_price` - Discounted price
- `sale_price_effective_date` - Sale period (ISO 8601)
- `gtin` - Global Trade Item Number (barcode)

### 3. Update Product

**Endpoint**: `POST /v21.0/{product-id}`

```json
{
  "price": "2499",
  "inventory": 25,
  "availability": "in stock"
}
```

### 4. Delete Product

**Endpoint**: `DELETE /v21.0/{product-id}`

### 5. Bulk Product Upload (CSV)

**Endpoint**: `POST /v21.0/{catalog-id}/product_feeds`

```json
{
  "name": "Product Feed - {timestamp}",
  "url": "https://stormcom.app/api/facebook/product-feed/{store-id}.csv",
  "format": "TSV",
  "update_schedule": "DAILY"
}
```

**CSV Format (TSV - Tab Separated)**:
```
id	title	description	availability	condition	price	link	image_link	brand	inventory	category	custom_label_0
stormcom_123	iPhone 15	Latest Apple iPhone	in stock	new	99900 BDT	https://store.stormcom.app/iphone-15	https://cdn.stormcom.app/iphone.jpg	Apple	50	Electronics > Smartphones	stormcom_sku_ABC123
```

---

## Order Management

### 1. Receive Order Webhooks

**Webhook Subscription**:
```
POST /v21.0/{app-id}/subscriptions
{
  "object": "page",
  "callback_url": "https://api.stormcom.app/webhooks/facebook",
  "fields": "commerce_orders",
  "verify_token": "{your-verify-token}"
}
```

**Webhook Verification** (GET request):
```javascript
// Facebook sends GET request to verify webhook
const mode = req.query['hub.mode'];
const token = req.query['hub.verify_token'];
const challenge = req.query['hub.challenge'];

if (mode === 'subscribe' && token === process.env.FB_WEBHOOK_VERIFY_TOKEN) {
  res.status(200).send(challenge);
} else {
  res.status(403).send('Forbidden');
}
```

**Order Webhook Payload** (POST request):
```json
{
  "entry": [
    {
      "id": "page-id",
      "time": 1703601234,
      "changes": [
        {
          "field": "commerce_orders",
          "value": {
            "event": "ORDER_CREATED",
            "order_id": "fb_order_123456789",
            "page_id": "page-id",
            "merchant_order_id": "fb_order_123456789"
          }
        }
      ]
    }
  ]
}
```

### 2. Fetch Order Details

**Endpoint**: `GET /v21.0/{order-id}`

```
GET /v21.0/fb_order_123456789?fields=id,buyer_details,shipping_address,order_status,created,items{quantity,price_per_unit,product_name,product_id,retailer_id},payment_status,total_price,currency
```

**Response**:
```json
{
  "id": "fb_order_123456789",
  "buyer_details": {
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "+8801712345678"
  },
  "shipping_address": {
    "street1": "123 Main St",
    "street2": "Apt 4B",
    "city": "Dhaka",
    "state": "Dhaka Division",
    "postal_code": "1200",
    "country": "BD"
  },
  "order_status": {
    "state": "CREATED"
  },
  "payment_status": "PENDING",
  "created": "2025-12-26T10:30:00+0000",
  "items": {
    "data": [
      {
        "id": "item_1",
        "quantity": 2,
        "price_per_unit": {
          "amount": "2999",
          "currency": "BDT"
        },
        "product_name": "Product Name",
        "product_id": "fb_product_987",
        "retailer_id": "stormcom_123"
      }
    ]
  },
  "total_price": {
    "amount": "5998",
    "currency": "BDT"
  },
  "currency": "BDT"
}
```

### 3. Update Order Status

**Endpoint**: `POST /v21.0/{order-id}/order_status`

```json
{
  "state": "PROCESSING"
}
```

**Valid States**:
- `CREATED` - Order placed
- `PROCESSING` - Order being prepared
- `SHIPPED` - Order shipped
- `COMPLETED` - Order delivered
- `CANCELLED` - Order cancelled
- `REFUNDED` - Order refunded

**Add Tracking**:
```json
{
  "state": "SHIPPED",
  "tracking_info": {
    "tracking_number": "TRACK123456",
    "carrier": "Pathao",
    "shipping_method": "Standard Delivery"
  }
}
```

---

## Customer Messaging (Facebook Messenger)

### 1. Subscribe to Messages

**Webhook Fields**: `messages`, `messaging_postbacks`, `message_deliveries`, `message_reads`

### 2. Receive Message Webhook

**Webhook Payload**:
```json
{
  "entry": [
    {
      "id": "page-id",
      "time": 1703601234,
      "messaging": [
        {
          "sender": {
            "id": "user-id"
          },
          "recipient": {
            "id": "page-id"
          },
          "timestamp": 1703601234567,
          "message": {
            "mid": "message-id",
            "text": "Hi, I have a question about product ABC",
            "attachments": []
          }
        }
      ]
    }
  ]
}
```

### 3. Send Message Response

**Endpoint**: `POST /v21.0/me/messages`

```json
{
  "recipient": {
    "id": "user-id"
  },
  "message": {
    "text": "Thank you for contacting us! A vendor representative will respond shortly."
  },
  "messaging_type": "RESPONSE"
}
```

**With Quick Replies**:
```json
{
  "recipient": {
    "id": "user-id"
  },
  "message": {
    "text": "How can we help you?",
    "quick_replies": [
      {
        "content_type": "text",
        "title": "Track Order",
        "payload": "TRACK_ORDER"
      },
      {
        "content_type": "text",
        "title": "Product Inquiry",
        "payload": "PRODUCT_INQUIRY"
      },
      {
        "content_type": "text",
        "title": "Support",
        "payload": "SUPPORT"
      }
    ]
  }
}
```

---

## Inventory Sync

### Real-Time Inventory Updates

**Endpoint**: `POST /v21.0/{product-id}`

```json
{
  "inventory": 45,
  "availability": "in stock"
}
```

**Batch Update**:
```json
{
  "requests": [
    {
      "method": "POST",
      "relative_url": "/{product-id-1}",
      "body": "inventory=45&availability=in stock"
    },
    {
      "method": "POST",
      "relative_url": "/{product-id-2}",
      "body": "inventory=0&availability=out of stock"
    }
  ]
}
```

**Low Stock Notification**:
When inventory falls below threshold, update availability:
```json
{
  "inventory": 2,
  "availability": "limited quantity"
}
```

---

## Error Handling

### Common Error Codes

| Code | Message | Solution |
|------|---------|----------|
| 190 | Invalid OAuth access token | Refresh token or re-authenticate |
| 100 | Invalid parameter | Check API request format |
| 200 | Permission denied | Request additional scopes |
| 368 | Temporarily blocked | Retry after delay (exponential backoff) |
| 4 | Rate limit exceeded | Implement rate limiting (200 calls/hour per user) |
| 2500 | Product catalog full | Contact Facebook support |

### Rate Limits

- **Standard tier**: 200 calls per hour per user
- **Advanced tier**: 1,000+ calls per hour (requires business verification)
- **Batch API**: Counts as 1 call for up to 50 operations

### Best Practices

1. **Use Batch API** for bulk operations
2. **Implement exponential backoff** for retries
3. **Cache access tokens** (60-day validity)
4. **Store webhook payloads** before processing
5. **Use idempotency keys** for order processing
6. **Monitor webhook delivery** (Facebook retries 3 times with exponential backoff)
7. **Validate webhook signatures** (X-Hub-Signature-256 header)

---

## Facebook Pixel Integration

### Install Facebook Pixel

**Add to storefront layout** (`src/app/store/[slug]/layout.tsx`):

```html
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
<noscript>
  <img height="1" width="1" style="display:none"
       src="https://www.facebook.com/tr?id={pixel-id}&ev=PageView&noscript=1"/>
</noscript>
```

### Track Events

**View Product**:
```javascript
fbq('track', 'ViewContent', {
  content_ids: ['stormcom_123'],
  content_type: 'product',
  value: 29.99,
  currency: 'BDT'
});
```

**Add to Cart**:
```javascript
fbq('track', 'AddToCart', {
  content_ids: ['stormcom_123'],
  content_type: 'product',
  value: 29.99,
  currency: 'BDT'
});
```

**Purchase**:
```javascript
fbq('track', 'Purchase', {
  content_ids: ['stormcom_123', 'stormcom_456'],
  content_type: 'product',
  value: 59.98,
  currency: 'BDT',
  num_items: 2
});
```

---

## Conversion API (Server-Side Tracking)

**Endpoint**: `POST https://graph.facebook.com/v21.0/{pixel-id}/events`

```json
{
  "data": [
    {
      "event_name": "Purchase",
      "event_time": 1703601234,
      "user_data": {
        "em": "7d8c3d5a9f6e2b4c8a1e5d9f3b7c4a6e", // SHA-256 hashed email
        "ph": "5f8d9e2c4b7a3f6e1d8c5a9b3e7f2c6d", // SHA-256 hashed phone
        "client_ip_address": "103.123.45.67",
        "client_user_agent": "Mozilla/5.0..."
      },
      "custom_data": {
        "value": 59.98,
        "currency": "BDT",
        "content_ids": ["stormcom_123", "stormcom_456"],
        "content_type": "product",
        "num_items": 2
      },
      "action_source": "website"
    }
  ],
  "access_token": "{access-token}"
}
```

---

## Security Considerations

### 1. Webhook Signature Verification

```javascript
import crypto from 'crypto';

function verifyWebhookSignature(payload, signature) {
  const expectedSignature = crypto
    .createHmac('sha256', process.env.FB_APP_SECRET)
    .update(payload)
    .digest('hex');
  
  const signatureHash = signature.replace('sha256=', '');
  
  return crypto.timingSafeEqual(
    Buffer.from(signatureHash, 'hex'),
    Buffer.from(expectedSignature, 'hex')
  );
}
```

### 2. Access Token Security

- Store tokens encrypted in database
- Use environment variables for app secrets
- Implement token rotation
- Never log tokens in plaintext

### 3. Data Privacy

- Hash PII before sending to Facebook (GDPR/CCPA compliance)
- Implement data deletion on user request
- Store only necessary customer data
- Use Facebook's Advanced Matching for better tracking without storing PII

---

## Testing

### 1. Facebook Test Mode

- Use test catalog and test products
- Generate test orders via Commerce Manager
- Test webhooks with test events

### 2. Webhook Testing

Use Facebook's Webhook Test Tool:
1. Go to App Dashboard > Webhooks
2. Send test events
3. Verify endpoint receives and processes correctly

### 3. Product Catalog Validation

Use Facebook's Product Diagnostics:
- Check product feed errors
- Validate image URLs
- Verify product availability

---

## Migration Plan

### Phase 1: Foundation (Week 1)
- Set up Facebook App
- Implement OAuth flow
- Store access tokens securely

### Phase 2: Product Sync (Week 2)
- Create product catalog API integration
- Implement product CRUD operations
- Add product mapping table

### Phase 3: Order Processing (Week 3)
- Set up webhook endpoint
- Implement order webhook handler
- Map Facebook orders to StormCom

### Phase 4: Messaging (Week 4)
- Implement message webhook
- Create notification system
- Build message response API

### Phase 5: Dashboard UI (Week 5)
- Create connection flow UI
- Build sync status dashboard
- Add manual sync controls

### Phase 6: Testing & Launch (Week 6-7)
- End-to-end testing
- Beta vendor testing
- Documentation and training

---

## Resources

### Official Documentation
- Facebook Graph API: https://developers.facebook.com/docs/graph-api
- Commerce Platform: https://developers.facebook.com/docs/commerce-platform
- Messenger Platform: https://developers.facebook.com/docs/messenger-platform
- Marketing API: https://developers.facebook.com/docs/marketing-apis
- Webhooks: https://developers.facebook.com/docs/graph-api/webhooks

### Developer Tools
- Graph API Explorer: https://developers.facebook.com/tools/explorer
- Commerce Manager: https://business.facebook.com/commerce
- Webhook Debugger: https://developers.facebook.com/tools/webhooks

### SDKs
- JavaScript SDK: https://developers.facebook.com/docs/javascript
- Node.js SDK: https://github.com/node-facebook/fbgraph (Unofficial)

---

**Document Status**: Complete  
**Last Updated**: December 26, 2025  
**Next Review**: January 2026  
**Owner**: StormCom Development Team
