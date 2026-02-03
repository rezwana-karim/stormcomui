# Meta/Facebook Commerce Platform API Research

**Date**: February 3, 2026  
**Target Platform**: StormCom Next.js 16 E-commerce SaaS  
**Graph API Version**: v24.0 (Latest Stable)  
**Research Scope**: Commerce Orders, Webhooks, Conversions API, Messenger

---

## Table of Contents

1. [Facebook Commerce Order Management API](#1-facebook-commerce-order-management-api)
2. [Commerce Order Webhooks](#2-commerce-order-webhooks)
3. [Facebook Conversions API](#3-facebook-conversions-api)
4. [Messenger Conversations API](#4-messenger-conversations-api)
5. [Common Error Codes and Solutions](#5-common-error-codes-and-solutions)
6. [Implementation Code Examples](#6-implementation-code-examples)
7. [App Review Requirements](#7-app-review-requirements)

---

## 1. Facebook Commerce Order Management API

### 1.1 API Endpoint for Fetching Orders

**Endpoint**: `GET /{commerce_merchant_settings_id}/commerce_orders`

**Base URL**: `https://graph.facebook.com/v24.0`

**Full URL Pattern**:
```
https://graph.facebook.com/v24.0/{CMS_ID}/commerce_orders?state={STATE}&fields={FIELDS}&limit={LIMIT}&access_token={TOKEN}
```

### 1.2 Required Permissions

| Permission | Description | Token Type | App Review Required |
|------------|-------------|------------|---------------------|
| `commerce_account_manage_orders` | Read and manage orders | SUAT/PUAT | Yes |
| `commerce_account_read_orders` | Read-only order access | SUAT/PUAT | Yes |
| `commerce_account_read_settings` | Read commerce account settings | SUAT/PUAT | Yes |
| `commerce_manage_accounts` | Manage commerce accounts | SUAT | Yes |
| `catalog_management` | Manage product catalogs | SUAT/PUAT | Yes |

**Token Types**:
- **SUAT**: System User Access Token (recommended for server-to-server)
- **PUAT**: Page User Access Token (from OAuth flow)

### 1.3 Order State Filters

```typescript
type OrderState = 
  | 'FB_PROCESSING'   // Meta is processing payment (no actions allowed)
  | 'CREATED'         // Order ready for acknowledgment
  | 'IN_PROGRESS'     // Acknowledged, being fulfilled
  | 'COMPLETED'       // Shipped/Delivered
  | 'CANCELLED';      // Order cancelled

// Fetch orders in CREATED state
GET /{CMS_ID}/commerce_orders?state=CREATED&fields=...
```

### 1.4 Available Fields

**Basic Fields**:
```typescript
const BASIC_FIELDS = [
  'id',
  'order_status',       // {state: 'CREATED'}
  'created',            // ISO timestamp
  'last_updated',       // ISO timestamp
];
```

**Buyer Details**:
```typescript
const BUYER_FIELDS = [
  'buyer_details{name,email,phone}',
];
```

**Shipping Address**:
```typescript
const SHIPPING_FIELDS = [
  'shipping_address{name,street1,street2,city,state,postal_code,country}',
];
```

**Line Items**:
```typescript
const ITEM_FIELDS = [
  'items{id,retailer_id,product_id,quantity,price_per_unit,tax_rate}',
];
```

**Payment Details**:
```typescript
const PAYMENT_FIELDS = [
  'estimated_payment_details{subtotal,shipping,tax,total_amount}',
  'selected_shipping_option{name,price,estimated_shipping_time}',
];
```

**Full Query Example**:
```typescript
const FIELDS = [
  'id',
  'order_status',
  'created',
  'last_updated',
  'buyer_details{name,email,phone}',
  'shipping_address{name,street1,street2,city,state,postal_code,country}',
  'items{id,retailer_id,product_id,quantity,price_per_unit,tax_rate}',
  'estimated_payment_details{subtotal,shipping,tax,total_amount}',
  'selected_shipping_option{name,price,estimated_shipping_time}',
].join(',');
```

### 1.5 Getting Commerce Manager ID (CMS ID) from a Facebook Page

There are multiple ways to obtain the Commerce Manager ID:

**Method 1: Via Graph API from Page**
```typescript
// Get commerce accounts linked to a page
GET /{PAGE_ID}?fields=commerce_merchant_settings
```

**Method 2: Via Business Account**
```typescript
// List all commerce accounts for a business
GET /{BUSINESS_ID}/commerce_merchant_settings
```

**Method 3: Via Commerce Manager UI**
1. Go to [Commerce Manager](https://business.facebook.com/commerce_manager)
2. Select your shop
3. Settings → Commerce Account ID is shown in the URL
4. Format: `cms_XXXXXXXXXXXXX`

**Method 4: Store CMS ID on Integration Connect**
```typescript
// During OAuth callback, fetch and store CMS ID
async function fetchAndStoreCommerceAccount(pageId: string, accessToken: string) {
  const response = await fetch(
    `https://graph.facebook.com/v24.0/${pageId}?fields=commerce_merchant_settings&access_token=${accessToken}`
  );
  const data = await response.json();
  
  // commerce_merchant_settings contains the CMS ID
  const cmsId = data.commerce_merchant_settings?.id;
  return cmsId; // e.g., "123456789012345"
}
```

### 1.6 Order Acknowledgment Process

Orders must be acknowledged before processing. This moves them from `CREATED` to `IN_PROGRESS`.

**Endpoint**: `POST /{ORDER_ID}/acknowledgement`

**Required Fields**:
```typescript
interface AcknowledgmentPayload {
  idempotency_key: string;           // UUID for deduplication
  merchant_order_reference: string;  // Your internal order ID
}
```

**Example**:
```typescript
async function acknowledgeOrder(
  orderId: string, 
  merchantOrderRef: string,
  accessToken: string
): Promise<{ success: boolean }> {
  const response = await fetch(
    `https://graph.facebook.com/v24.0/${orderId}/acknowledgement`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        idempotency_key: crypto.randomUUID(),
        merchant_order_reference: merchantOrderRef,
        access_token: accessToken,
      }),
    }
  );
  return response.json();
}
```

### 1.7 Batch Acknowledgment for High-Volume Stores

For stores processing many orders, use the Graph API Batch endpoint:

**Endpoint**: `POST /` (Graph API root with batch parameter)

```typescript
async function batchAcknowledgeOrders(
  orders: Array<{ orderId: string; merchantRef: string }>,
  accessToken: string
): Promise<Array<{ code: number; body: string }>> {
  const batch = orders.map((order) => ({
    method: 'POST',
    relative_url: `${order.orderId}/acknowledgement`,
    body: new URLSearchParams({
      idempotency_key: crypto.randomUUID(),
      merchant_order_reference: order.merchantRef,
    }).toString(),
  }));

  const response = await fetch(
    `https://graph.facebook.com/v24.0/?batch=${encodeURIComponent(JSON.stringify(batch))}&access_token=${accessToken}`,
    { method: 'POST' }
  );
  
  return response.json();
}
```

**Batch Limits**:
- Maximum 50 requests per batch
- Each request counts against rate limits
- Use idempotency_key to safely retry failed batches

### 1.8 Order Lifecycle Actions

| Action | Endpoint | Required State |
|--------|----------|----------------|
| Acknowledge | `POST /{order_id}/acknowledgement` | CREATED |
| Ship | `POST /{order_id}/shipments` | IN_PROGRESS |
| Cancel | `POST /{order_id}/cancellations` | CREATED, IN_PROGRESS |
| Refund | `POST /{order_id}/refunds` | COMPLETED |

---

## 2. Commerce Order Webhooks

### 2.1 Does Facebook Support Webhooks for Commerce Orders?

**YES**, but with important caveats.

**Webhook Object**: `commerce_account`  
**Event Field**: `orders`

> ⚠️ **CRITICAL**: Commerce webhooks require app-level subscription, not page-level. The app must be subscribed to the `commerce_account` object.

### 2.2 Webhook Subscription Setup

**Step 1: Configure Webhook Endpoint**

1. Go to [Facebook Developer Dashboard](https://developers.facebook.com/apps)
2. Select your app → Webhooks product
3. Add subscription for `commerce_account` object

**Step 2: Subscribe via API**
```typescript
// Subscribe app to commerce_account webhooks
POST /v24.0/{APP_ID}/subscriptions
{
  "object": "commerce_account",
  "callback_url": "https://yourdomain.com/api/webhooks/facebook",
  "fields": ["orders"],
  "verify_token": "YOUR_VERIFY_TOKEN"
}
```

**Step 3: Subscribe Commerce Account to App**
```typescript
// Link specific commerce account to receive webhooks
POST /v24.0/{CMS_ID}/subscribed_apps
{
  "subscribed_fields": ["orders"]
}
```

### 2.3 Webhook Event Structure

When an order event occurs:

```json
{
  "object": "commerce_account",
  "entry": [
    {
      "id": "123456789",
      "time": 1706961200,
      "changes": [
        {
          "field": "orders",
          "value": {
            "order_id": "987654321",
            "order_status": "CREATED",
            "action": "created"
          }
        }
      ]
    }
  ]
}
```

**Possible `action` values**:
- `created` - New order placed
- `updated` - Order status changed
- `cancelled` - Order was cancelled
- `refunded` - Refund processed

### 2.4 Webhook Verification

**Verification Endpoint** (GET):
```typescript
// src/app/api/webhooks/facebook/route.ts
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  if (mode === 'subscribe' && token === process.env.FACEBOOK_WEBHOOK_VERIFY_TOKEN) {
    return new NextResponse(challenge, { status: 200 });
  }
  
  return new NextResponse('Forbidden', { status: 403 });
}
```

**Signature Verification** (POST):
```typescript
import crypto from 'crypto';

function verifyWebhookSignature(body: string, signature: string | null): boolean {
  if (!signature) return false;
  
  const expectedSignature = 'sha256=' + crypto
    .createHmac('sha256', process.env.FACEBOOK_APP_SECRET!)
    .update(body)
    .digest('hex');
  
  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  );
}
```

### 2.5 Webhook Limitations and Gotchas

1. **No guaranteed delivery**: Webhooks can be missed. Always implement polling as backup.
2. **24-hour retry**: Facebook retries failed webhooks for up to 24 hours.
3. **Respond quickly**: Return 200 OK within 5 seconds. Process asynchronously.
4. **Duplicates possible**: Use idempotency to handle duplicate events.

### 2.6 Recommended Polling Approach (Fallback)

Even with webhooks, implement polling for reliability:

```typescript
// Recommended polling intervals
const POLLING_INTERVALS = {
  CREATED: 5,      // Every 5 minutes for new orders
  IN_PROGRESS: 15, // Every 15 minutes for in-progress
  RECONCILIATION: 60, // Hourly full reconciliation
};

async function pollForNewOrders(cmsId: string, accessToken: string) {
  // Fetch orders in CREATED state
  const response = await fetch(
    `https://graph.facebook.com/v24.0/${cmsId}/commerce_orders?` +
    `state=CREATED&` +
    `fields=id,order_status,created,buyer_details,items,shipping_address,estimated_payment_details&` +
    `limit=50&` +
    `access_token=${accessToken}`
  );
  
  const data = await response.json();
  return data.data || [];
}
```

### 2.7 Other Supported Commerce Webhook Events

| Object | Field | Description |
|--------|-------|-------------|
| `commerce_account` | `orders` | Order lifecycle events |
| `commerce_account` | `returns` | Return requests |
| `commerce_account` | `disputes` | Buyer disputes |
| `page` | `feed` | Catalog updates |

---

## 3. Facebook Conversions API

### 3.1 Latest Endpoint

**Endpoint**: `POST https://graph.facebook.com/{API_VERSION}/{PIXEL_ID}/events`

**Current Recommended Version**: `v24.0`

**Full URL**:
```
https://graph.facebook.com/v24.0/{PIXEL_ID}/events?access_token={TOKEN}
```

### 3.2 Required Payload Structure

**Base Payload**:
```typescript
interface ConversionsAPIPayload {
  data: ServerEvent[];
  test_event_code?: string; // For testing only
}

interface ServerEvent {
  event_name: StandardEventName;    // Required
  event_time: number;               // Required: Unix timestamp in seconds
  event_id: string;                 // Required for deduplication
  event_source_url?: string;        // Recommended
  action_source: ActionSource;      // Required
  user_data: UserData;              // Required
  custom_data?: CustomData;         // For conversion details
  opt_out?: boolean;                // CCPA/GDPR opt-out
  data_processing_options?: string[];
  data_processing_options_country?: number;
  data_processing_options_state?: number;
}
```

### 3.3 Standard Event Names

```typescript
type StandardEventName =
  | 'PageView'
  | 'ViewContent'
  | 'Search'
  | 'AddToCart'
  | 'AddToWishlist'
  | 'InitiateCheckout'
  | 'AddPaymentInfo'
  | 'Purchase'
  | 'Lead'
  | 'CompleteRegistration'
  | 'Contact'
  | 'CustomizeProduct'
  | 'Donate'
  | 'FindLocation'
  | 'Schedule'
  | 'StartTrial'
  | 'SubmitApplication'
  | 'Subscribe';

type ActionSource =
  | 'website'
  | 'app'
  | 'email'
  | 'phone_call'
  | 'chat'
  | 'physical_store'
  | 'system_generated'
  | 'business_messaging'
  | 'other';
```

### 3.4 Purchase Event Example

```typescript
const purchaseEvent = {
  data: [
    {
      event_name: 'Purchase',
      event_time: Math.floor(Date.now() / 1000),
      event_id: `purchase_${orderId}_${Date.now()}`, // Unique for deduplication
      event_source_url: 'https://yourstore.com/checkout/success',
      action_source: 'website',
      user_data: {
        em: ['7b17fb0bd173f625b58636fb796407c22b3d16fc78302d79f0fd30c2fc2fc068'], // SHA256 hashed email
        ph: ['63e6f4e1c789b5a673a1d3e4b5a2c6d8f9e0a1b2c3d4e5f6a7b8c9d0e1f2a3b4'], // SHA256 hashed phone
        fn: ['a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6'], // SHA256 hashed first name
        ln: ['q7r8s9t0u1v2w3x4y5z6a7b8c9d0e1f2'], // SHA256 hashed last name
        client_ip_address: '192.168.1.1',
        client_user_agent: 'Mozilla/5.0...',
        fbc: 'fb.1.1554763741205.AbC123', // Facebook click ID from _fbc cookie
        fbp: 'fb.1.1558571054389.1098115397', // Facebook browser ID from _fbp cookie
        external_id: ['user_12345'], // SHA256 hashed or plain customer ID
      },
      custom_data: {
        currency: 'USD',
        value: 142.52,
        content_ids: ['product_123', 'product_456'],
        content_type: 'product',
        contents: [
          { id: 'product_123', quantity: 2, item_price: 50.00 },
          { id: 'product_456', quantity: 1, item_price: 42.52 },
        ],
        num_items: 3,
        order_id: 'ORDER-12345',
      },
    },
  ],
};
```

### 3.5 AddToCart Event Example

```typescript
const addToCartEvent = {
  data: [
    {
      event_name: 'AddToCart',
      event_time: Math.floor(Date.now() / 1000),
      event_id: `atc_${productId}_${Date.now()}`,
      event_source_url: 'https://yourstore.com/product/blue-widget',
      action_source: 'website',
      user_data: {
        em: [hashSHA256(customerEmail)],
        client_ip_address: clientIP,
        client_user_agent: userAgent,
        fbc: fbcCookie,
        fbp: fbpCookie,
      },
      custom_data: {
        currency: 'USD',
        value: 49.99,
        content_ids: ['product_123'],
        content_type: 'product',
        content_name: 'Blue Widget',
        content_category: 'Electronics',
      },
    },
  ],
};
```

### 3.6 ViewContent Event Example

```typescript
const viewContentEvent = {
  data: [
    {
      event_name: 'ViewContent',
      event_time: Math.floor(Date.now() / 1000),
      event_id: `vc_${productId}_${sessionId}`,
      event_source_url: pageUrl,
      action_source: 'website',
      user_data: {
        client_ip_address: clientIP,
        client_user_agent: userAgent,
        fbc: fbcCookie,
        fbp: fbpCookie,
      },
      custom_data: {
        content_ids: [productId],
        content_type: 'product',
        content_name: productName,
        content_category: category,
        currency: 'USD',
        value: productPrice,
      },
    },
  ],
};
```

### 3.7 Event Deduplication with Meta Pixel

**How Deduplication Works**:
- Meta deduplicates events using `event_name` + `event_id`
- Same `event_id` sent within 48 hours = deduplicated
- Browser Pixel and Server CAPI should use SAME `event_id`

**Implementation Pattern**:
```typescript
// Generate event_id on page load (shared between Pixel and CAPI)
function generateEventId(eventType: string): string {
  const timestamp = Date.now();
  const random = crypto.randomUUID().slice(0, 8);
  return `${eventType}_${timestamp}_${random}`;
}

// Browser (Meta Pixel) - in your React component
fbq('track', 'Purchase', {
  currency: 'USD',
  value: 142.52,
  content_ids: ['123'],
}, { eventID: eventId }); // Pass eventID in 4th parameter

// Server (CAPI) - in your API route
const event = {
  event_name: 'Purchase',
  event_id: eventId, // SAME event_id as Pixel
  // ... other fields
};
```

### 3.8 User Data Parameters and Hashing Requirements

**Fields That MUST Be Hashed (SHA256)**:
| Parameter | Field Key | Format Before Hashing |
|-----------|-----------|----------------------|
| Email | `em` | Lowercase, trim whitespace |
| Phone | `ph` | Digits only, include country code |
| First Name | `fn` | Lowercase, trim |
| Last Name | `ln` | Lowercase, trim |
| City | `ct` | Lowercase, no spaces |
| State | `st` | 2-letter state code, lowercase |
| Zip | `zp` | First 5 digits (US) |
| Country | `country` | 2-letter ISO code, lowercase |
| Date of Birth | `db` | YYYYMMDD format |
| Gender | `ge` | 'm' or 'f' |
| External ID | `external_id` | Your customer ID |

**Fields That Should NOT Be Hashed**:
| Parameter | Field Key | Format |
|-----------|-----------|--------|
| Client IP | `client_ip_address` | IPv4 or IPv6 |
| User Agent | `client_user_agent` | Full UA string |
| Click ID | `fbc` | From `_fbc` cookie |
| Browser ID | `fbp` | From `_fbp` cookie |
| Subscription ID | `subscription_id` | Plain text |

**Hashing Implementation**:
```typescript
import crypto from 'crypto';

function hashSHA256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function normalizeAndHashEmail(email: string): string {
  return hashSHA256(email.toLowerCase().trim());
}

function normalizeAndHashPhone(phone: string): string {
  // Remove all non-digits, keep country code
  return hashSHA256(phone.replace(/\D/g, ''));
}

function normalizeAndHashName(name: string): string {
  return hashSHA256(name.toLowerCase().trim());
}

function normalizeAndHashCity(city: string): string {
  return hashSHA256(city.toLowerCase().replace(/\s/g, ''));
}
```

### 3.9 Best Practices for event_id and event_time

**event_id Best Practices**:
```typescript
// DO: Include uniqueness factors
const eventId = `purchase_${orderId}_${userId}_${timestamp}`;

// DO: Make it deterministic for same event
const eventId = `atc_${productId}_${sessionId}`; // Same session = same ID

// DON'T: Random-only (can't dedupe across Pixel/CAPI)
const eventId = crypto.randomUUID(); // Bad for deduplication
```

**event_time Best Practices**:
```typescript
// MUST be Unix timestamp in SECONDS (not milliseconds)
const eventTime = Math.floor(Date.now() / 1000);

// Maximum age: 7 days
// If event_time > 7 days ago, entire request rejected

// For batch uploads, use actual event time, not upload time
const eventTime = Math.floor(orderCreatedAt.getTime() / 1000);
```

### 3.10 Test Event Code

For testing without affecting live data:

1. Go to Events Manager → Your Pixel → Test Events
2. Generate Test Event Code (e.g., `TEST12345`)
3. Include in payload:

```typescript
const payload = {
  data: [event],
  test_event_code: 'TEST12345', // Only for testing!
};
```

---

## 4. Messenger Conversations API

### 4.1 Required Permissions

| Permission | Purpose | App Review |
|------------|---------|------------|
| `pages_messaging` | Send and receive messages | Yes |
| `pages_manage_metadata` | Subscribe to webhooks | Yes |
| `pages_read_engagement` | Read page content | Yes |
| `pages_show_list` | List user's pages | No |

**Page Access Token Required**: Yes, with `pages_messaging` permission.

### 4.2 Page Messaging Webhook Subscription

**Step 1: Subscribe App to Page Messaging**
```typescript
// Subscribe page to receive message webhooks
POST /v24.0/{PAGE_ID}/subscribed_apps
{
  "subscribed_fields": ["messages", "messaging_postbacks", "messaging_optins"],
  "access_token": "{PAGE_ACCESS_TOKEN}"
}
```

**Step 2: Configure Webhook in App Dashboard**
- Object: `page`
- Callback URL: `https://yourdomain.com/api/webhooks/facebook`
- Verify Token: Your secret token
- Fields: `messages`, `messaging_postbacks`

### 4.3 Fetching Conversations

**Endpoint**: `GET /{PAGE_ID}/conversations`

**Query Parameters**:
```typescript
interface ConversationParams {
  fields?: string;  // 'participants,messages.limit(1),updated_time,unread_count'
  limit?: number;   // Default 25, max 100
  after?: string;   // Pagination cursor
  folder?: 'inbox' | 'other' | 'done'; // Filter by folder
}
```

**Example**:
```typescript
async function fetchConversations(
  pageId: string,
  accessToken: string,
  limit: number = 25
) {
  const fields = [
    'id',
    'participants',
    'updated_time',
    'unread_count',
    'message_count',
    'messages.limit(1){from,message,created_time}',
  ].join(',');

  const response = await fetch(
    `https://graph.facebook.com/v24.0/${pageId}/conversations?` +
    `fields=${fields}&limit=${limit}&access_token=${accessToken}`
  );
  
  return response.json();
}
```

**Response Structure**:
```json
{
  "data": [
    {
      "id": "t_123456789",
      "participants": {
        "data": [
          { "id": "111111", "name": "Customer Name" },
          { "id": "222222", "name": "Your Page" }
        ]
      },
      "updated_time": "2026-02-03T12:00:00+0000",
      "unread_count": 2,
      "message_count": 15,
      "messages": {
        "data": [
          {
            "from": { "id": "111111", "name": "Customer" },
            "message": "Hi, I have a question about my order",
            "created_time": "2026-02-03T12:00:00+0000"
          }
        ]
      }
    }
  ],
  "paging": {
    "cursors": {
      "before": "QVFIUm...",
      "after": "QVFIUn..."
    }
  }
}
```

### 4.4 Fetching Messages for a Conversation

**Endpoint**: `GET /{CONVERSATION_ID}/messages`

```typescript
async function fetchMessages(
  conversationId: string,
  accessToken: string,
  limit: number = 50
) {
  const fields = [
    'id',
    'from{id,name}',
    'to{data{id,name}}',
    'message',
    'attachments{id,mime_type,name,image_data,video_data}',
    'created_time',
  ].join(',');

  const response = await fetch(
    `https://graph.facebook.com/v24.0/${conversationId}/messages?` +
    `fields=${fields}&limit=${limit}&access_token=${accessToken}`
  );
  
  return response.json();
}
```

### 4.5 Sending Messages via API

**Endpoint**: `POST /{PAGE_ID}/messages`

**Basic Text Message**:
```typescript
async function sendMessage(
  pageId: string,
  recipientId: string, // PSID of customer
  message: string,
  accessToken: string
) {
  const response = await fetch(
    `https://graph.facebook.com/v24.0/${pageId}/messages?access_token=${accessToken}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recipient: { id: recipientId },
        message: { text: message },
        messaging_type: 'RESPONSE', // or 'UPDATE', 'MESSAGE_TAG'
      }),
    }
  );
  
  return response.json();
}
```

**Response**:
```json
{
  "recipient_id": "111111111",
  "message_id": "m_aWdpZD..."
}
```

### 4.6 24-Hour Messaging Window

**Standard Messaging Policy**:
- You can respond to customers for **24 hours** after their last message
- After 24 hours, you need **message tags** for specific use cases
- Violation can result in messaging restrictions

**Message Tags** (for messages outside 24-hour window):
```typescript
type MessageTag = 
  | 'CONFIRMED_EVENT_UPDATE'  // Event reminders
  | 'POST_PURCHASE_UPDATE'    // Order updates, shipping notifications
  | 'ACCOUNT_UPDATE'          // Account/billing changes
  | 'HUMAN_AGENT';            // Human takeover from bot (requires approval)
```

**Sending with Message Tag**:
```typescript
async function sendMessageWithTag(
  pageId: string,
  recipientId: string,
  message: string,
  tag: MessageTag,
  accessToken: string
) {
  const response = await fetch(
    `https://graph.facebook.com/v24.0/${pageId}/messages?access_token=${accessToken}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recipient: { id: recipientId },
        message: { text: message },
        messaging_type: 'MESSAGE_TAG',
        tag: tag,
      }),
    }
  );
  
  return response.json();
}
```

### 4.7 HUMAN_AGENT Permission Requirements

**Requirements for HUMAN_AGENT tag**:
1. Must have **live humans** responding (not bots)
2. Must be responding to customer-initiated conversation
3. App must pass additional review for this permission
4. Limited to **7 days** after last customer message

**How to Apply**:
1. Go to App Dashboard → App Review → Permissions and Features
2. Request `human_agent` permission
3. Submit business verification
4. Explain use case (customer support, order inquiries, etc.)

### 4.8 Messenger Webhook Events

**Message Received**:
```json
{
  "object": "page",
  "entry": [{
    "id": "PAGE_ID",
    "time": 1706961200000,
    "messaging": [{
      "sender": { "id": "CUSTOMER_PSID" },
      "recipient": { "id": "PAGE_ID" },
      "timestamp": 1706961200000,
      "message": {
        "mid": "m_AbCdEf...",
        "text": "Hello!"
      }
    }]
  }]
}
```

**Message Read**:
```json
{
  "object": "page",
  "entry": [{
    "messaging": [{
      "sender": { "id": "CUSTOMER_PSID" },
      "recipient": { "id": "PAGE_ID" },
      "timestamp": 1706961200000,
      "read": { "watermark": 1706961199000 }
    }]
  }]
}
```

---

## 5. Common Error Codes and Solutions

### 5.1 Error 200 - Permission Error

**Meaning**: The access token doesn't have required permissions.

**Causes**:
- User didn't grant all requested permissions
- Token refreshed without all permissions
- Permission was revoked by user

**Solution**:
```typescript
// Check token permissions
GET /me/permissions?access_token={TOKEN}

// Response shows granted permissions
{
  "data": [
    { "permission": "pages_messaging", "status": "granted" },
    { "permission": "pages_manage_metadata", "status": "declined" }
  ]
}

// Re-request declined permissions via OAuth
const reauth_url = `https://www.facebook.com/dialog/oauth?` +
  `client_id=${APP_ID}&` +
  `redirect_uri=${REDIRECT_URI}&` +
  `scope=pages_messaging,pages_manage_metadata&` +
  `auth_type=rerequest`; // Force re-request
```

### 5.2 Error 190 - Invalid OAuth Access Token

**Subcodes**:
| Subcode | Meaning | Solution |
|---------|---------|----------|
| 460 | Password changed | Re-authenticate user |
| 463 | Token expired | Refresh token |
| 467 | Invalid access token | Re-authenticate |
| 492 | Session expired | Re-authenticate |

**Solution for Token Expiry (463)**:
```typescript
async function refreshLongLivedToken(existingToken: string) {
  const response = await fetch(
    `https://graph.facebook.com/v24.0/oauth/access_token?` +
    `grant_type=fb_exchange_token&` +
    `client_id=${APP_ID}&` +
    `client_secret=${APP_SECRET}&` +
    `fb_exchange_token=${existingToken}`
  );
  
  const data = await response.json();
  // data.access_token = new long-lived token (60 days)
  // data.expires_in = seconds until expiry
  return data;
}
```

### 5.3 Error 4, 17, 32 - Rate Limiting

| Code | Type | Description |
|------|------|-------------|
| 4 | App-level | Too many calls to platform from app |
| 17 | User-level | User has made too many calls |
| 32 | Page-level | Page rate limit reached |

**Headers to Check**:
```typescript
// Response headers contain rate limit info
const headers = response.headers;
const callCount = headers.get('X-App-Usage'); // JSON with call_count, total_time, total_cputime
const businessCallCount = headers.get('X-Business-Use-Case-Usage');
```

**Solutions**:
```typescript
// 1. Implement exponential backoff
async function requestWithRetry(url: string, maxRetries = 3) {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.error?.code === 4 || data.error?.code === 17) {
        const delay = Math.pow(2, attempt) * 1000;
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      
      return data;
    } catch (error) {
      if (attempt === maxRetries - 1) throw error;
    }
  }
}

// 2. Use batch requests to reduce call count
// 50 individual calls → 1 batch call

// 3. Cache responses where appropriate
// Product data, page info, etc.
```

**Rate Limits Reference**:
- Graph API: ~200 calls/user/hour
- Marketing API: 300,000 + 40 * ads_running calls/day
- Platform rate limit: varies by endpoint

### 5.4 Commerce Merchant Settings Not Found

**Error**: `"commerce_merchant_settings_id is not a valid ID"`

**Causes**:
- Commerce account not set up on the Page
- Wrong Commerce Account ID format
- Token doesn't have `commerce_manage_accounts` permission

**Solutions**:

1. **Verify Commerce Account exists**:
```typescript
// Get commerce accounts for the page
GET /{PAGE_ID}?fields=commerce_merchant_settings&access_token={TOKEN}
```

2. **Verify via Business Manager**:
```typescript
// List commerce accounts in business
GET /{BUSINESS_ID}/commerce_merchant_settings?access_token={TOKEN}
```

3. **Create Commerce Account if missing**:
   - Go to [Commerce Manager](https://business.facebook.com/commerce_manager)
   - Create new Commerce Account
   - Link to your Facebook Page
   - Link to your Catalog

4. **Check ID format**:
```typescript
// Correct format examples
const cmsId = "123456789012345"; // Numeric ID
const cmsId = "cms_123456789012345"; // With prefix

// API accepts both, but be consistent
```

### 5.5 Other Common Errors

| Code | Name | Description | Solution |
|------|------|-------------|----------|
| 1 | Unknown | Temporary error | Retry request |
| 2 | Service | Temporary service issue | Retry with backoff |
| 10 | Permission denied | App lacks feature | Check App Review status |
| 100 | Invalid parameter | Malformed request | Check parameter format |
| 102 | Session expired | OAuth session invalid | Re-authenticate |
| 613 | Calls limit | Per-method limit | Rate limit, backoff |
| 803 | Invalid ID | ID doesn't exist | Verify object ID |

---

## 6. Implementation Code Examples

### 6.1 Complete Order Polling Service

```typescript
// src/lib/integrations/facebook/order-polling-service.ts
import { prisma } from '@/lib/prisma';
import { decrypt } from './encryption';

const POLL_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

interface PollResult {
  imported: number;
  acknowledged: number;
  errors: string[];
}

export async function pollFacebookOrders(storeId: string): Promise<PollResult> {
  const result: PollResult = { imported: 0, acknowledged: 0, errors: [] };

  try {
    // Get integration
    const integration = await prisma.facebookIntegration.findUnique({
      where: { storeId },
    });

    if (!integration?.commerceAccountId || !integration.isActive) {
      return result;
    }

    const accessToken = decrypt(integration.accessToken);
    const cmsId = integration.commerceAccountId;

    // Fetch orders in CREATED state
    const ordersResponse = await fetch(
      `https://graph.facebook.com/v24.0/${cmsId}/commerce_orders?` +
      `state=CREATED&` +
      `fields=id,order_status,created,buyer_details,items,shipping_address,estimated_payment_details&` +
      `limit=50&` +
      `access_token=${accessToken}`
    );

    const ordersData = await ordersResponse.json();

    if (ordersData.error) {
      result.errors.push(`API Error: ${ordersData.error.message}`);
      return result;
    }

    const orders = ordersData.data || [];

    for (const metaOrder of orders) {
      try {
        // Check if already imported
        const existing = await prisma.facebookOrder.findUnique({
          where: { facebookOrderId: metaOrder.id },
        });

        if (existing) continue;

        // Create order in database
        const order = await createOrderFromMeta(storeId, metaOrder);
        result.imported++;

        // Acknowledge order on Facebook
        await acknowledgeOrder(metaOrder.id, order.id, accessToken);
        result.acknowledged++;
      } catch (error) {
        result.errors.push(`Order ${metaOrder.id}: ${error.message}`);
      }
    }

    // Update integration sync timestamp
    await prisma.facebookIntegration.update({
      where: { id: integration.id },
      data: { lastOrderSyncAt: new Date() },
    });

    return result;
  } catch (error) {
    result.errors.push(`Poll error: ${error.message}`);
    return result;
  }
}

async function createOrderFromMeta(storeId: string, metaOrder: any) {
  const payment = metaOrder.estimated_payment_details;
  
  return prisma.order.create({
    data: {
      storeId,
      status: 'PENDING',
      customerName: metaOrder.buyer_details?.name,
      customerEmail: metaOrder.buyer_details?.email,
      customerPhone: metaOrder.buyer_details?.phone,
      shippingAddress: metaOrder.shipping_address,
      subtotal: parseFloat(payment?.subtotal?.amount || '0'),
      shippingCost: parseFloat(payment?.shipping?.amount || '0'),
      tax: parseFloat(payment?.tax?.amount || '0'),
      total: parseFloat(payment?.total_amount?.amount || '0'),
      currency: payment?.total_amount?.currency || 'USD',
      source: 'FACEBOOK',
      facebookOrder: {
        create: {
          facebookOrderId: metaOrder.id,
          storeId,
          channel: 'FACEBOOK_SHOP',
          orderStatus: 'CREATED',
          orderData: metaOrder,
        },
      },
      items: {
        create: metaOrder.items.map((item: any) => ({
          productId: null, // Match by retailer_id in background job
          quantity: item.quantity,
          unitPrice: parseFloat(item.price_per_unit?.amount || '0'),
          facebookRetailerId: item.retailer_id,
        })),
      },
    },
    include: { facebookOrder: true },
  });
}

async function acknowledgeOrder(
  metaOrderId: string,
  merchantRef: string,
  accessToken: string
) {
  const response = await fetch(
    `https://graph.facebook.com/v24.0/${metaOrderId}/acknowledgement?access_token=${accessToken}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        idempotency_key: crypto.randomUUID(),
        merchant_order_reference: merchantRef,
      }),
    }
  );

  const data = await response.json();
  if (data.error) {
    throw new Error(data.error.message);
  }
  return data;
}
```

### 6.2 Conversions API Integration

```typescript
// src/lib/integrations/facebook/conversions-service.ts
import crypto from 'crypto';

interface ConversionEventParams {
  eventName: string;
  eventId?: string;
  eventSourceUrl: string;
  userData: {
    email?: string;
    phone?: string;
    firstName?: string;
    lastName?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    country?: string;
    clientIp: string;
    userAgent: string;
    fbc?: string;
    fbp?: string;
    externalId?: string;
  };
  customData?: {
    currency?: string;
    value?: number;
    contentIds?: string[];
    contentType?: 'product' | 'product_group';
    contentName?: string;
    numItems?: number;
    orderId?: string;
    contents?: Array<{ id: string; quantity: number; item_price?: number }>;
  };
}

export class FacebookConversionsService {
  private pixelId: string;
  private accessToken: string;
  private apiVersion = 'v24.0';
  private testEventCode?: string;

  constructor(pixelId: string, accessToken: string, testEventCode?: string) {
    this.pixelId = pixelId;
    this.accessToken = accessToken;
    this.testEventCode = testEventCode;
  }

  async trackPurchase(
    orderId: string,
    total: number,
    currency: string,
    items: Array<{ id: string; quantity: number; price: number }>,
    userData: ConversionEventParams['userData'],
    eventSourceUrl: string
  ) {
    return this.sendEvent({
      eventName: 'Purchase',
      eventId: `purchase_${orderId}`,
      eventSourceUrl,
      userData,
      customData: {
        currency,
        value: total,
        contentIds: items.map(i => i.id),
        contentType: 'product',
        numItems: items.reduce((sum, i) => sum + i.quantity, 0),
        orderId,
        contents: items.map(i => ({
          id: i.id,
          quantity: i.quantity,
          item_price: i.price,
        })),
      },
    });
  }

  async trackAddToCart(
    productId: string,
    productName: string,
    price: number,
    currency: string,
    userData: ConversionEventParams['userData'],
    eventSourceUrl: string
  ) {
    return this.sendEvent({
      eventName: 'AddToCart',
      eventId: `atc_${productId}_${Date.now()}`,
      eventSourceUrl,
      userData,
      customData: {
        currency,
        value: price,
        contentIds: [productId],
        contentType: 'product',
        contentName: productName,
      },
    });
  }

  async trackViewContent(
    productId: string,
    productName: string,
    category: string,
    price: number,
    currency: string,
    userData: ConversionEventParams['userData'],
    eventSourceUrl: string
  ) {
    return this.sendEvent({
      eventName: 'ViewContent',
      eventId: `vc_${productId}_${Date.now()}`,
      eventSourceUrl,
      userData,
      customData: {
        currency,
        value: price,
        contentIds: [productId],
        contentType: 'product',
        contentName: productName,
      },
    });
  }

  private async sendEvent(params: ConversionEventParams) {
    const event = {
      event_name: params.eventName,
      event_time: Math.floor(Date.now() / 1000),
      event_id: params.eventId || `${params.eventName}_${Date.now()}`,
      event_source_url: params.eventSourceUrl,
      action_source: 'website',
      user_data: this.formatUserData(params.userData),
      custom_data: params.customData ? this.formatCustomData(params.customData) : undefined,
    };

    const payload: any = { data: [event] };
    if (this.testEventCode) {
      payload.test_event_code = this.testEventCode;
    }

    const response = await fetch(
      `https://graph.facebook.com/${this.apiVersion}/${this.pixelId}/events?access_token=${this.accessToken}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );

    return response.json();
  }

  private formatUserData(userData: ConversionEventParams['userData']) {
    const formatted: Record<string, any> = {};

    // Hash PII
    if (userData.email) formatted.em = [this.hash(userData.email.toLowerCase().trim())];
    if (userData.phone) formatted.ph = [this.hash(userData.phone.replace(/\D/g, ''))];
    if (userData.firstName) formatted.fn = [this.hash(userData.firstName.toLowerCase().trim())];
    if (userData.lastName) formatted.ln = [this.hash(userData.lastName.toLowerCase().trim())];
    if (userData.city) formatted.ct = [this.hash(userData.city.toLowerCase().replace(/\s/g, ''))];
    if (userData.state) formatted.st = [this.hash(userData.state.toLowerCase().trim())];
    if (userData.zipCode) formatted.zp = [this.hash(userData.zipCode.replace(/\s/g, ''))];
    if (userData.country) formatted.country = [this.hash(userData.country.toLowerCase())];
    if (userData.externalId) formatted.external_id = [this.hash(userData.externalId)];

    // Non-hashed
    if (userData.clientIp) formatted.client_ip_address = userData.clientIp;
    if (userData.userAgent) formatted.client_user_agent = userData.userAgent;
    if (userData.fbc) formatted.fbc = userData.fbc;
    if (userData.fbp) formatted.fbp = userData.fbp;

    return formatted;
  }

  private formatCustomData(customData: NonNullable<ConversionEventParams['customData']>) {
    const formatted: Record<string, any> = {};

    if (customData.currency) formatted.currency = customData.currency;
    if (customData.value !== undefined) formatted.value = customData.value;
    if (customData.contentIds) formatted.content_ids = customData.contentIds;
    if (customData.contentType) formatted.content_type = customData.contentType;
    if (customData.contentName) formatted.content_name = customData.contentName;
    if (customData.numItems) formatted.num_items = customData.numItems;
    if (customData.orderId) formatted.order_id = customData.orderId;
    if (customData.contents) formatted.contents = customData.contents;

    return formatted;
  }

  private hash(value: string): string {
    return crypto.createHash('sha256').update(value).digest('hex');
  }
}
```

---

## 7. App Review Requirements

### 7.1 Permissions Requiring App Review

| Permission | Use Case | Review Required |
|------------|----------|-----------------|
| `pages_messaging` | Send/receive Messenger messages | Yes |
| `pages_manage_metadata` | Manage page webhooks | Yes |
| `commerce_account_manage_orders` | Manage orders | Yes |
| `commerce_account_read_orders` | Read orders | Yes |
| `catalog_management` | Manage product catalogs | Yes |
| `human_agent` | Message outside 24h window | Yes + Extra verification |

### 7.2 App Review Process

1. **Business Verification**:
   - Verify business identity
   - Upload business documents
   - ~2-5 business days

2. **Permission Request**:
   - Explain use case for each permission
   - Provide screen recordings of functionality
   - Show how user data is handled

3. **Technical Review**:
   - Valid OAuth redirect URIs
   - Working webhook endpoints
   - Proper error handling

4. **Review Timeline**:
   - Standard: 2-7 business days
   - Complex (human_agent): 2-4 weeks

### 7.3 Development Mode vs Live Mode

**Development Mode** (No review needed):
- Only app admins, developers, testers can use
- Add testers via App Dashboard → Roles
- Full API access for testing

**Live Mode** (Review required):
- All Facebook users can authorize
- Must pass App Review
- Required for production

---

## Official Documentation Links

**Commerce Platform**:
- Overview: https://developers.facebook.com/docs/commerce-platform/
- Order Management: https://developers.facebook.com/docs/commerce-platform/order-management
- Catalog API: https://developers.facebook.com/docs/commerce-platform/catalog

**Conversions API**:
- Getting Started: https://developers.facebook.com/docs/marketing-api/conversions-api
- Payload Helper: https://developers.facebook.com/docs/marketing-api/conversions-api/payload-helper
- Parameters Reference: https://developers.facebook.com/docs/marketing-api/conversions-api/parameters

**Messenger Platform**:
- Overview: https://developers.facebook.com/docs/messenger-platform/
- Webhook Events: https://developers.facebook.com/docs/messenger-platform/webhooks
- Send API: https://developers.facebook.com/docs/messenger-platform/send-messages

**Webhooks**:
- Setup Guide: https://developers.facebook.com/docs/graph-api/webhooks/getting-started
- Reference: https://developers.facebook.com/docs/graph-api/webhooks/reference

**Error Handling**:
- Error Codes: https://developers.facebook.com/docs/graph-api/guides/error-handling
- Rate Limiting: https://developers.facebook.com/docs/graph-api/overview/rate-limiting

---

**Document Version**: 1.0  
**Last Updated**: February 3, 2026  
**Maintained By**: StormCom Engineering Team
