# Meta Commerce Platform Integration Guide

**Version**: v24.0 (Graph API)  
**Last Updated**: January 17, 2026  
**Target Platform**: StormCom (Next.js 16)

---

## Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Setup Requirements](#setup-requirements)
4. [Checkout URL Implementation](#checkout-url-implementation)
5. [Order Management](#order-management)
6. [Catalog Sync](#catalog-sync)
7. [Webhooks](#webhooks)
8. [Testing](#testing)
9. [Migration Notes](#migration-notes)

---

## Overview

The Meta Commerce Platform enables deep integration between your e-commerce platform and Meta's shopping surfaces (Facebook Shops, Instagram Shopping, Marketplace).

### Key Changes (2025)

⚠️ **CRITICAL**: As of **September 4, 2025**, onsite checkout on Facebook/Instagram is deprecated. All new shop purchases will redirect to the seller's website via **Checkout URL**.

### Integration Model

```
┌─────────────────────┐      ┌─────────────────────┐
│   Facebook/Instagram │      │     StormCom        │
│       Shops          │      │     Platform        │
│                      │      │                     │
│  ┌───────────────┐   │      │  ┌───────────────┐  │
│  │ Product Display│──┼──────┼─►│ Checkout URL  │  │
│  └───────────────┘   │      │  │   Handler     │  │
│                      │      │  └───────────────┘  │
│  ┌───────────────┐   │      │         │          │
│  │  Order Webhook│◄──┼──────┼─────────┘          │
│  └───────────────┘   │      │                    │
└─────────────────────┘      └─────────────────────┘
```

---

## Architecture

### Core Components

| Component | Description | Meta Equivalent |
|-----------|-------------|-----------------|
| `Organization` | Seller/Merchant entity | Commerce Account |
| `Store` | Individual shop | Shop |
| `Product` | Product items | Catalog Items |
| `Order` | Customer orders | Commerce Orders |

### Data Flow

1. **Catalog Sync**: Products → Meta Catalog (via Batch API)
2. **Shop Display**: Catalog Items → Facebook/Instagram Shops
3. **Checkout**: Customer → Checkout URL → StormCom checkout page
4. **Order Completion**: Payment processed → Order created in both systems
5. **Fulfillment**: Order shipped → Tracking sent to Meta

---

## Setup Requirements

### 1. Business Manager Setup

1. Create a [Business Manager account](https://business.facebook.com/)
2. Add your Facebook Page to Business Manager
3. Create a Commerce Account in [Commerce Manager](https://www.facebook.com/commerce_manager)
4. Link your catalog to the Commerce Account

### 2. App Configuration

1. Create a Business-type app at [developers.facebook.com](https://developers.facebook.com/apps)
2. Add products:
   - Facebook Login for Business
   - Webhooks
3. Configure Facebook Login for Business with required permissions

### 3. Required Permissions

| Permission | Purpose | Token Type |
|------------|---------|------------|
| `catalog_management` | Manage product catalogs | SUAT |
| `commerce_manage_accounts` | Manage commerce accounts | SUAT |
| `commerce_account_manage_orders` | Process orders | SUAT |
| `commerce_account_read_orders` | Read order data | SUAT |
| `commerce_account_read_reports` | Financial reports | SUAT |
| `commerce_account_read_settings` | Account settings | SUAT |

### 4. Access Tokens

For automated integrations, use **System User Access Tokens (SUAT)**:

```bash
# Generate via Graph API
POST /{system-user-id}/access_tokens
  ?business={business-id}
  &scope=catalog_management,commerce_manage_accounts,commerce_account_manage_orders
  &access_token={admin-token}
```

---

## Checkout URL Implementation

### URL Specification

When a customer clicks "Checkout" on your Facebook/Instagram shop, they're redirected to:

```
https://yourdomain.com/checkout?products={encoded_products}&coupon={coupon_code}&cart_origin={source}
```

### Query Parameters

| Parameter | Description | Example |
|-----------|-------------|---------|
| `products` | Comma-separated `id:quantity` pairs | `12345%3A2%2C67890%3A1` |
| `coupon` | Optional coupon code | `SUMMER20` |
| `cart_origin` | Source platform | `facebook`, `instagram`, `meta_shops` |
| `utm_source` | Analytics source | `IGShopping` |
| `utm_medium` | Analytics medium | `Social` |

### Decoding Products

Products are URL-encoded: `%3A` = `:`, `%2C` = `,`

```typescript
// Decoded: "12345:2,67890:1"
// Means: product 12345 qty 2, product 67890 qty 1
```

### Full Implementation

```typescript
// src/app/api/meta-checkout/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

interface CartProduct {
  retailerId: string;
  quantity: number;
}

interface AnalyticsData {
  source: string;
  medium: string;
  origin: string;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  
  // Extract parameters
  const productsParam = searchParams.get('products') || '';
  const couponCode = searchParams.get('coupon');
  const cartOrigin = searchParams.get('cart_origin') || 'facebook';
  const utmSource = searchParams.get('utm_source') || 'MetaShops';
  const utmMedium = searchParams.get('utm_medium') || 'Social';

  try {
    // Parse products
    const products = parseProducts(productsParam);
    
    if (products.length === 0) {
      return NextResponse.redirect(new URL('/cart?error=empty', request.url));
    }

    // Lookup products in database
    const dbProducts = await prisma.product.findMany({
      where: {
        metaRetailerId: {
          in: products.map(p => p.retailerId)
        },
        isActive: true,
      },
      include: {
        store: true,
        inventory: true,
      }
    });

    // Validate all products exist
    if (dbProducts.length !== products.length) {
      const missingIds = products
        .filter(p => !dbProducts.find(db => db.metaRetailerId === p.retailerId))
        .map(p => p.retailerId);
      
      console.warn('Missing products:', missingIds);
      // Continue with available products
    }

    // Build cart items
    const cartItems = dbProducts.map(product => {
      const requested = products.find(p => p.retailerId === product.metaRetailerId);
      const quantity = Math.min(
        requested?.quantity || 1,
        product.inventory?.available || 0
      );
      
      return {
        productId: product.id,
        storeId: product.storeId,
        quantity,
        unitPrice: product.price,
        totalPrice: product.price * quantity,
        metaRetailerId: product.metaRetailerId,
      };
    }).filter(item => item.quantity > 0);

    // Store all items are from same store (required for multi-tenant)
    const storeIds = [...new Set(cartItems.map(i => i.storeId))];
    if (storeIds.length > 1) {
      // Meta should only send products from one shop
      console.warn('Products from multiple stores in single checkout');
    }

    // Create cart session
    const cartSession = await prisma.cartSession.create({
      data: {
        storeId: storeIds[0],
        source: 'META_SHOP',
        sourceOrigin: cartOrigin,
        couponCode,
        items: {
          create: cartItems.map(item => ({
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
          }))
        },
        analytics: {
          create: {
            utmSource,
            utmMedium,
            campaign: `meta_${cartOrigin}`,
          }
        }
      },
      include: {
        items: true,
      }
    });

    // Generate checkout URL with session ID
    const checkoutUrl = new URL('/checkout', request.url);
    checkoutUrl.searchParams.set('session', cartSession.id);
    
    if (couponCode) {
      checkoutUrl.searchParams.set('coupon', couponCode);
    }

    return NextResponse.redirect(checkoutUrl);

  } catch (error) {
    console.error('Meta checkout error:', error);
    return NextResponse.redirect(new URL('/cart?error=processing', request.url));
  }
}

function parseProducts(productsParam: string): CartProduct[] {
  if (!productsParam) return [];
  
  return productsParam
    .split(',')
    .map(entry => {
      const [retailerId, quantityStr] = entry.split(':');
      const quantity = parseInt(quantityStr, 10);
      
      if (!retailerId || isNaN(quantity) || quantity <= 0) {
        return null;
      }
      
      return { retailerId, quantity };
    })
    .filter((item): item is CartProduct => item !== null);
}
```

### Commerce Manager Configuration

1. Go to Commerce Manager → Settings → Checkout
2. Select "Checkout on another website"
3. Enter your Checkout URL: `https://yourdomain.com/api/meta-checkout`
4. Set CTA Type: `OFFSITE_IAB_CHECKOUT`

### Best Practices

| Practice | Implementation |
|----------|----------------|
| Clear existing cart | Reset cart before populating with Meta products |
| Guest checkout | Allow checkout without account creation |
| Mobile-first | Optimize for Instagram/Facebook mobile traffic |
| Express payment | Offer PayPal, Apple Pay, Google Pay |
| Coupon display | Auto-apply and show discount if coupon provided |
| Error handling | Graceful fallback for invalid products |
| Analytics | Track `cart_origin` for conversion attribution |

---

## Order Management

### Order Lifecycle

```
┌──────────────┐    ┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│FB_PROCESSING │───►│   CREATED    │───►│ IN_PROGRESS  │───►│  COMPLETED   │
└──────────────┘    └──────────────┘    └──────────────┘    └──────────────┘
       │                   │                   │                   │
       │                   ▼                   ▼                   ▼
       │            ┌──────────────┐    ┌──────────────┐    ┌──────────────┐
       │            │  CANCELLED   │    │  CANCELLED   │    │   REFUNDED   │
       └───────────►└──────────────┘    └──────────────┘    └──────────────┘
```

### State Descriptions

| State | Description | Allowed Actions |
|-------|-------------|-----------------|
| `FB_PROCESSING` | Meta is processing payment | None (wait) |
| `CREATED` | Ready for seller | Acknowledge, Cancel |
| `IN_PROGRESS` | Acknowledged, preparing | Ship, Cancel |
| `COMPLETED` | Shipped with tracking | Refund |
| `CANCELLED` | Order cancelled | None |

### API Implementation

```typescript
// src/lib/meta/orders.ts
import { MetaGraphAPI } from './client';

export class MetaOrderManager {
  private api: MetaGraphAPI;
  private cmsId: string;

  constructor(accessToken: string, commerceAccountId: string) {
    this.api = new MetaGraphAPI(accessToken);
    this.cmsId = commerceAccountId;
  }

  /**
   * List orders by state
   */
  async listOrders(state: string = 'CREATED', limit: number = 25) {
    const response = await this.api.get(`/${this.cmsId}/commerce_orders`, {
      state,
      fields: 'id,order_status,created,buyer_details,items,shipping_address,estimated_payment_details',
      limit,
    });
    return response.data;
  }

  /**
   * Get order details
   */
  async getOrder(orderId: string) {
    const response = await this.api.get(`/${orderId}`, {
      fields: [
        'id',
        'order_status',
        'created',
        'last_updated',
        'buyer_details{name,email,phone}',
        'shipping_address{street1,street2,city,state,postal_code,country}',
        'items{id,retailer_id,product_id,quantity,price_per_unit}',
        'estimated_payment_details{subtotal,shipping,tax,total_amount}',
      ].join(','),
    });
    return response;
  }

  /**
   * Acknowledge order (moves to IN_PROGRESS)
   */
  async acknowledgeOrder(orderId: string, merchantOrderRef: string) {
    const response = await this.api.post(`/${orderId}/acknowledgement`, {
      idempotency_key: crypto.randomUUID(),
      merchant_order_reference: merchantOrderRef,
    });
    return response;
  }

  /**
   * Mark order as shipped
   */
  async shipOrder(
    orderId: string, 
    items: Array<{ retailer_id: string; quantity: number }>,
    trackingInfo: { carrier: string; tracking_number: string }
  ) {
    const response = await this.api.post(`/${orderId}/shipments`, {
      idempotency_key: crypto.randomUUID(),
      items,
      tracking_info: trackingInfo,
    });
    return response;
  }

  /**
   * Cancel order
   */
  async cancelOrder(
    orderId: string,
    cancelReason: {
      reason_code: 'CUSTOMER_REQUESTED' | 'OUT_OF_STOCK' | 'OTHER';
      reason_description?: string;
    }
  ) {
    const response = await this.api.post(`/${orderId}/cancellations`, {
      idempotency_key: crypto.randomUUID(),
      ...cancelReason,
    });
    return response;
  }

  /**
   * Refund order (full or partial)
   */
  async refundOrder(
    orderId: string,
    items: Array<{
      retailer_id: string;
      quantity: number;
      refund_reason: 'WRONG_ITEM' | 'DAMAGED' | 'OTHER';
    }>,
    shippingRefund?: { amount: number; currency: string }
  ) {
    const payload: any = {
      idempotency_key: crypto.randomUUID(),
      items,
    };

    if (shippingRefund) {
      payload.shipping = shippingRefund;
    }

    const response = await this.api.post(`/${orderId}/refunds`, payload);
    return response;
  }
}
```

### Order Sync Service

```typescript
// src/lib/meta/order-sync.ts
import { prisma } from '@/lib/prisma';
import { MetaOrderManager } from './orders';

export async function syncMetaOrders(storeId: string) {
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    include: { metaIntegration: true }
  });

  if (!store?.metaIntegration) {
    throw new Error('Store not connected to Meta');
  }

  const orderManager = new MetaOrderManager(
    store.metaIntegration.accessToken,
    store.metaIntegration.commerceAccountId
  );

  // Fetch new orders (CREATED state)
  const newOrders = await orderManager.listOrders('CREATED');

  for (const metaOrder of newOrders) {
    // Check if order already exists
    const existing = await prisma.order.findFirst({
      where: { metaOrderId: metaOrder.id }
    });

    if (existing) continue;

    // Create order in StormCom
    const order = await prisma.order.create({
      data: {
        storeId,
        metaOrderId: metaOrder.id,
        status: 'PENDING_ACKNOWLEDGEMENT',
        customerName: metaOrder.buyer_details?.name,
        customerEmail: metaOrder.buyer_details?.email,
        shippingAddress: metaOrder.shipping_address,
        subtotal: metaOrder.estimated_payment_details?.subtotal?.amount,
        shipping: metaOrder.estimated_payment_details?.shipping?.amount,
        tax: metaOrder.estimated_payment_details?.tax?.amount,
        total: metaOrder.estimated_payment_details?.total_amount?.amount,
        currency: metaOrder.estimated_payment_details?.total_amount?.currency,
        items: {
          create: metaOrder.items.map((item: any) => ({
            productId: item.product_id,
            retailerId: item.retailer_id,
            quantity: item.quantity,
            unitPrice: item.price_per_unit?.amount,
          }))
        }
      }
    });

    // Acknowledge order on Meta
    await orderManager.acknowledgeOrder(
      metaOrder.id,
      order.id  // Use StormCom order ID as merchant reference
    );

    // Update local status
    await prisma.order.update({
      where: { id: order.id },
      data: { status: 'PROCESSING' }
    });
  }
}
```

---

## Catalog Sync

### Product Mapping

| StormCom Field | Meta Catalog Field | Required |
|----------------|-------------------|----------|
| `id` | `retailer_id` | Yes |
| `name` | `title` | Yes |
| `description` | `description` | Yes |
| `price` | `price` | Yes |
| `currency` | `currency` | Yes |
| `images[0]` | `image_link` | Yes |
| `url` | `link` | Yes |
| `inventory.quantity` | `quantity_to_sell_on_facebook` | Yes |
| `status` | `availability` | Yes |
| `brand` | `brand` | Yes |
| `condition` | `condition` | Yes |
| `googleCategory` | `google_product_category` | Recommended |

### Batch API Implementation

```typescript
// src/lib/meta/catalog.ts
export class MetaCatalogManager {
  private api: MetaGraphAPI;
  private catalogId: string;

  constructor(accessToken: string, catalogId: string) {
    this.api = new MetaGraphAPI(accessToken);
    this.catalogId = catalogId;
  }

  /**
   * Batch update products
   */
  async batchUpdate(products: CatalogProduct[]) {
    const requests = products.map(product => ({
      method: 'UPDATE',
      retailer_id: product.retailerId,
      data: {
        title: product.title,
        description: product.description,
        availability: this.mapAvailability(product.status),
        price: `${product.price} ${product.currency}`,
        link: product.url,
        image_link: product.imageUrl,
        brand: product.brand,
        condition: product.condition,
        quantity_to_sell_on_facebook: product.quantity,
        google_product_category: product.googleCategory,
      }
    }));

    // Split into batches of 5000 (API limit)
    const batches = this.chunkArray(requests, 5000);
    const handles = [];

    for (const batch of batches) {
      const response = await this.api.post(`/${this.catalogId}/batch`, {
        requests: batch,
      });
      handles.push(response.handles);
    }

    return handles.flat();
  }

  /**
   * Check batch status
   */
  async checkBatchStatus(handles: string[]) {
    const results = [];
    
    for (const handle of handles) {
      const status = await this.api.get(`/${this.catalogId}/check_batch_request_status`, {
        handle,
      });
      results.push(status);
    }

    return results;
  }

  /**
   * Delete products
   */
  async deleteProducts(retailerIds: string[]) {
    const requests = retailerIds.map(id => ({
      method: 'DELETE',
      retailer_id: id,
    }));

    return this.api.post(`/${this.catalogId}/batch`, { requests });
  }

  private mapAvailability(status: string): string {
    switch (status) {
      case 'ACTIVE': return 'in stock';
      case 'OUT_OF_STOCK': return 'out of stock';
      case 'PREORDER': return 'preorder';
      default: return 'out of stock';
    }
  }

  private chunkArray<T>(array: T[], size: number): T[][] {
    const chunks = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  }
}
```

### Sync Frequency

| Data Type | Recommended Frequency |
|-----------|----------------------|
| Full catalog | Every 24 hours |
| Price changes | Every 1 hour |
| Inventory updates | Every 15 minutes |
| New products | Real-time (on create) |
| Deleted products | Real-time (on delete) |

---

## Webhooks

### Subscription Setup

```bash
# Subscribe to commerce events
POST /{app-id}/subscriptions
{
  "object": "commerce_account",
  "callback_url": "https://yourdomain.com/api/webhooks/meta",
  "fields": ["orders", "returns", "inventory"],
  "verify_token": "your-verify-token"
}
```

### Webhook Handler

```typescript
// src/app/api/webhooks/meta/route.ts
import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

const APP_SECRET = process.env.META_APP_SECRET!;
const VERIFY_TOKEN = process.env.META_WEBHOOK_VERIFY_TOKEN!;

// Verification endpoint
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  if (mode === 'subscribe' && token === VERIFY_TOKEN) {
    console.log('Webhook verified');
    return new NextResponse(challenge, { status: 200 });
  }
  
  return new NextResponse('Forbidden', { status: 403 });
}

// Event handler
export async function POST(request: NextRequest) {
  const body = await request.text();
  
  // Verify signature
  const signature = request.headers.get('x-hub-signature-256');
  if (!verifySignature(body, signature)) {
    return new NextResponse('Invalid signature', { status: 401 });
  }

  const payload = JSON.parse(body);

  // Process events
  for (const entry of payload.entry) {
    for (const change of entry.changes) {
      await processWebhookEvent(entry.id, change);
    }
  }

  return new NextResponse('OK', { status: 200 });
}

function verifySignature(body: string, signature: string | null): boolean {
  if (!signature) return false;
  
  const expectedSignature = 'sha256=' + crypto
    .createHmac('sha256', APP_SECRET)
    .update(body)
    .digest('hex');
  
  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  );
}

async function processWebhookEvent(
  commerceAccountId: string,
  change: { field: string; value: any }
) {
  switch (change.field) {
    case 'orders':
      await handleOrderEvent(commerceAccountId, change.value);
      break;
    case 'returns':
      await handleReturnEvent(commerceAccountId, change.value);
      break;
    case 'inventory':
      await handleInventoryEvent(commerceAccountId, change.value);
      break;
    default:
      console.log('Unknown webhook event:', change.field);
  }
}

async function handleOrderEvent(cmsId: string, data: any) {
  const { order_id, order_status } = data;
  
  // Trigger order sync
  await triggerOrderSync(cmsId, order_id);
}
```

---

## Testing

### Test Mode

Commerce Platform supports test mode:

1. Create test orders via API
2. Test webhooks with simulated events
3. Validate checkout URL handling

### Test Order Creation

```bash
# Create test order
POST /{cms-id}/test_order_create
{
  "items": [
    {
      "retailer_id": "test-product-1",
      "quantity": 2
    }
  ]
}
```

### Webhook Testing

Use the [Webhooks Test](https://developers.facebook.com/tools/webhooks/) tool to send test events.

---

## Migration Notes

### From Onsite Checkout

If you previously used Meta's onsite checkout:

1. **Update Shop settings** in Commerce Manager to use Checkout URL
2. **Implement `/api/meta-checkout` endpoint**
3. **Test with actual Meta shop** before deprecation date
4. **Update order sync** to handle offsite orders

### Shops Ads API Migration

**Deadline: August 11, 2025**

The Shops Ads API is being simplified. Key changes:
- Deprecated: Complex ad creation endpoints
- Use: Advantage+ catalog ads through Marketing API

---

## Appendix: Meta Graph API Client

```typescript
// src/lib/meta/client.ts
export class MetaGraphAPI {
  private baseUrl = 'https://graph.facebook.com/v24.0';
  private accessToken: string;

  constructor(accessToken: string) {
    this.accessToken = accessToken;
  }

  async get(endpoint: string, params: Record<string, any> = {}) {
    const url = new URL(`${this.baseUrl}${endpoint}`);
    url.searchParams.set('access_token', this.accessToken);
    
    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, String(value));
    }

    const response = await fetch(url.toString());
    
    if (!response.ok) {
      const error = await response.json();
      throw new MetaAPIError(error.error);
    }

    return response.json();
  }

  async post(endpoint: string, data: Record<string, any> = {}) {
    const url = new URL(`${this.baseUrl}${endpoint}`);
    url.searchParams.set('access_token', this.accessToken);

    const response = await fetch(url.toString(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new MetaAPIError(error.error);
    }

    return response.json();
  }
}

export class MetaAPIError extends Error {
  code: number;
  type: string;
  fbtrace_id: string;

  constructor(error: any) {
    super(error.message);
    this.name = 'MetaAPIError';
    this.code = error.code;
    this.type = error.type;
    this.fbtrace_id = error.fbtrace_id;
  }
}
```

---

*For latest API documentation, visit [developers.facebook.com/docs/commerce-platform](https://developers.facebook.com/docs/commerce-platform/)*
