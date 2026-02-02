# Meta Conversions API Implementation Guide

**Version**: v24.0 (Graph API)  
**Last Updated**: January 17, 2026  
**Target Platform**: StormCom (Next.js 16)

---

## Table of Contents

1. [Overview](#overview)
2. [Why Use Conversions API](#why-use-conversions-api)
3. [Setup Requirements](#setup-requirements)
4. [Implementation](#implementation)
5. [Event Reference](#event-reference)
6. [Data Processing Options](#data-processing-options)
7. [Testing & Validation](#testing--validation)
8. [Best Practices](#best-practices)

---

## Overview

The Conversions API (CAPI) creates a direct connection between your marketing data and Meta's systems, enabling reliable attribution and measurement without relying solely on browser-based tracking.

### Key Benefits

| Benefit | Description |
|---------|-------------|
| **Improved Signal Quality** | Server-side events aren't blocked by ad blockers |
| **Better Attribution** | Match customer interactions across devices |
| **Data Control** | You control what data is sent and when |
| **Redundancy** | Works alongside Meta Pixel for complete coverage |
| **Reduced CPA** | Better optimization leads to lower costs |

### Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│     Browser     │     │   StormCom      │     │      Meta       │
│   (Meta Pixel)  │     │    Server       │     │     Systems     │
└────────┬────────┘     └────────┬────────┘     └────────┬────────┘
         │                       │                       │
         │ ① PageView (JS)       │                       │
         │──────────────────────────────────────────────►│
         │                       │                       │
         │ ② User Action         │                       │
         │──────────────────────►│                       │
         │                       │ ③ Server Event        │
         │                       │──────────────────────►│
         │                       │                       │
         │                       │    ④ Deduplicated     │
         │                       │    (via event_id)     │
```

---

## Why Use Conversions API

### Data Loss from Browser-Only Tracking

| Issue | Impact |
|-------|--------|
| Ad blockers | 25-40% of users block tracking |
| Cookie restrictions | ITP/ETP limits cookie lifetime |
| Network failures | Intermittent tracking loss |
| Page abandonment | Events lost on fast navigation |

### Conversions API Advantages

1. **Server-side reliability**: Events sent from your server, not blocked
2. **Richer data**: Include offline conversions, CRM data, backend events
3. **Better matching**: Use hashed customer identifiers (email, phone)
4. **Deduplication**: Match browser and server events via `event_id`

---

## Setup Requirements

### 1. Meta Pixel

You need an existing Meta Pixel ID. Create one in [Events Manager](https://www.facebook.com/events_manager).

### 2. Access Token

Generate a system user access token with these permissions:
- `ads_management`
- `ads_read`

Or use a pixel-specific access token from Events Manager.

### 3. Environment Variables

```env
# .env.local
META_PIXEL_ID=123456789012345
META_ACCESS_TOKEN=your_system_user_access_token
```

---

## Implementation

### Basic Event Sending

```typescript
// src/lib/meta/conversions.ts
import crypto from 'crypto';

interface UserData {
  email?: string;
  phone?: string;
  firstName?: string;
  lastName?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  clientIpAddress?: string;
  clientUserAgent?: string;
  fbc?: string;  // Facebook click ID cookie
  fbp?: string;  // Facebook browser ID cookie
  externalId?: string;
}

interface CustomData {
  currency?: string;
  value?: number;
  contentIds?: string[];
  contentType?: 'product' | 'product_group';
  contentName?: string;
  contentCategory?: string;
  numItems?: number;
  orderId?: string;
  searchString?: string;
  status?: string;
}

interface ServerEvent {
  eventName: string;
  eventTime: number;
  eventId: string;
  eventSourceUrl?: string;
  actionSource: 'website' | 'app' | 'email' | 'phone_call' | 'chat' | 'other';
  userData: UserData;
  customData?: CustomData;
}

export class MetaConversionsAPI {
  private pixelId: string;
  private accessToken: string;
  private apiVersion = 'v24.0';

  constructor(pixelId: string, accessToken: string) {
    this.pixelId = pixelId;
    this.accessToken = accessToken;
  }

  /**
   * Send events to Conversions API
   */
  async sendEvents(events: ServerEvent[], testEventCode?: string) {
    const payload: any = {
      data: events.map(event => this.formatEvent(event)),
    };

    // Test mode
    if (testEventCode) {
      payload.test_event_code = testEventCode;
    }

    const url = `https://graph.facebook.com/${this.apiVersion}/${this.pixelId}/events?access_token=${this.accessToken}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Conversions API Error: ${JSON.stringify(error)}`);
    }

    return response.json();
  }

  /**
   * Send single event (convenience method)
   */
  async sendEvent(event: ServerEvent, testEventCode?: string) {
    return this.sendEvents([event], testEventCode);
  }

  private formatEvent(event: ServerEvent) {
    return {
      event_name: event.eventName,
      event_time: event.eventTime,
      event_id: event.eventId,
      event_source_url: event.eventSourceUrl,
      action_source: event.actionSource,
      user_data: this.formatUserData(event.userData),
      custom_data: event.customData ? this.formatCustomData(event.customData) : undefined,
    };
  }

  private formatUserData(userData: UserData) {
    const formatted: any = {};

    // Hash PII fields
    if (userData.email) {
      formatted.em = this.hashValue(userData.email.toLowerCase().trim());
    }
    if (userData.phone) {
      // Remove non-digits and hash
      formatted.ph = this.hashValue(userData.phone.replace(/\D/g, ''));
    }
    if (userData.firstName) {
      formatted.fn = this.hashValue(userData.firstName.toLowerCase().trim());
    }
    if (userData.lastName) {
      formatted.ln = this.hashValue(userData.lastName.toLowerCase().trim());
    }
    if (userData.city) {
      formatted.ct = this.hashValue(userData.city.toLowerCase().replace(/\s/g, ''));
    }
    if (userData.state) {
      formatted.st = this.hashValue(userData.state.toLowerCase().trim());
    }
    if (userData.zipCode) {
      formatted.zp = this.hashValue(userData.zipCode.replace(/\s/g, ''));
    }
    if (userData.country) {
      formatted.country = this.hashValue(userData.country.toLowerCase().trim());
    }

    // Non-hashed fields
    if (userData.clientIpAddress) {
      formatted.client_ip_address = userData.clientIpAddress;
    }
    if (userData.clientUserAgent) {
      formatted.client_user_agent = userData.clientUserAgent;
    }
    if (userData.fbc) {
      formatted.fbc = userData.fbc;
    }
    if (userData.fbp) {
      formatted.fbp = userData.fbp;
    }
    if (userData.externalId) {
      formatted.external_id = this.hashValue(userData.externalId);
    }

    return formatted;
  }

  private formatCustomData(customData: CustomData) {
    const formatted: any = {};

    if (customData.currency) formatted.currency = customData.currency;
    if (customData.value !== undefined) formatted.value = customData.value;
    if (customData.contentIds) formatted.content_ids = customData.contentIds;
    if (customData.contentType) formatted.content_type = customData.contentType;
    if (customData.contentName) formatted.content_name = customData.contentName;
    if (customData.contentCategory) formatted.content_category = customData.contentCategory;
    if (customData.numItems) formatted.num_items = customData.numItems;
    if (customData.orderId) formatted.order_id = customData.orderId;
    if (customData.searchString) formatted.search_string = customData.searchString;
    if (customData.status) formatted.status = customData.status;

    return formatted;
  }

  private hashValue(value: string): string {
    return crypto.createHash('sha256').update(value).digest('hex');
  }
}
```

### Next.js Integration

```typescript
// src/lib/meta/tracking.ts
import { MetaConversionsAPI } from './conversions';
import { headers, cookies } from 'next/headers';

const conversionsApi = new MetaConversionsAPI(
  process.env.META_PIXEL_ID!,
  process.env.META_ACCESS_TOKEN!
);

/**
 * Get user data from request context
 */
async function getUserDataFromRequest() {
  const headersList = await headers();
  const cookieStore = await cookies();

  return {
    clientIpAddress: headersList.get('x-forwarded-for')?.split(',')[0] || 
                     headersList.get('x-real-ip') || undefined,
    clientUserAgent: headersList.get('user-agent') || undefined,
    fbc: cookieStore.get('_fbc')?.value,
    fbp: cookieStore.get('_fbp')?.value,
  };
}

/**
 * Generate unique event ID for deduplication
 */
function generateEventId(): string {
  return `${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;
}

/**
 * Track page view (server-side)
 */
export async function trackPageView(url: string, userData: Partial<UserData> = {}) {
  const requestData = await getUserDataFromRequest();
  const eventId = generateEventId();

  await conversionsApi.sendEvent({
    eventName: 'PageView',
    eventTime: Math.floor(Date.now() / 1000),
    eventId,
    eventSourceUrl: url,
    actionSource: 'website',
    userData: { ...requestData, ...userData },
  });

  return eventId;  // Return for client-side deduplication
}

/**
 * Track product view
 */
export async function trackViewContent(
  url: string,
  product: { id: string; name: string; category: string; price: number; currency: string },
  userData: Partial<UserData> = {}
) {
  const requestData = await getUserDataFromRequest();
  const eventId = generateEventId();

  await conversionsApi.sendEvent({
    eventName: 'ViewContent',
    eventTime: Math.floor(Date.now() / 1000),
    eventId,
    eventSourceUrl: url,
    actionSource: 'website',
    userData: { ...requestData, ...userData },
    customData: {
      contentIds: [product.id],
      contentType: 'product',
      contentName: product.name,
      contentCategory: product.category,
      value: product.price,
      currency: product.currency,
    },
  });

  return eventId;
}

/**
 * Track add to cart
 */
export async function trackAddToCart(
  url: string,
  items: Array<{ id: string; quantity: number; price: number }>,
  currency: string,
  userData: Partial<UserData> = {}
) {
  const requestData = await getUserDataFromRequest();
  const eventId = generateEventId();

  const totalValue = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  await conversionsApi.sendEvent({
    eventName: 'AddToCart',
    eventTime: Math.floor(Date.now() / 1000),
    eventId,
    eventSourceUrl: url,
    actionSource: 'website',
    userData: { ...requestData, ...userData },
    customData: {
      contentIds: items.map(i => i.id),
      contentType: 'product',
      value: totalValue,
      currency,
      numItems: items.reduce((sum, i) => sum + i.quantity, 0),
    },
  });

  return eventId;
}

/**
 * Track checkout initiation
 */
export async function trackInitiateCheckout(
  url: string,
  items: Array<{ id: string; quantity: number; price: number }>,
  currency: string,
  userData: Partial<UserData> = {}
) {
  const requestData = await getUserDataFromRequest();
  const eventId = generateEventId();

  const totalValue = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  await conversionsApi.sendEvent({
    eventName: 'InitiateCheckout',
    eventTime: Math.floor(Date.now() / 1000),
    eventId,
    eventSourceUrl: url,
    actionSource: 'website',
    userData: { ...requestData, ...userData },
    customData: {
      contentIds: items.map(i => i.id),
      contentType: 'product',
      value: totalValue,
      currency,
      numItems: items.reduce((sum, i) => sum + i.quantity, 0),
    },
  });

  return eventId;
}

/**
 * Track purchase (most important event)
 */
export async function trackPurchase(
  url: string,
  order: {
    id: string;
    items: Array<{ id: string; quantity: number; price: number }>;
    total: number;
    currency: string;
  },
  customer: {
    email: string;
    phone?: string;
    firstName?: string;
    lastName?: string;
    address?: {
      city?: string;
      state?: string;
      zipCode?: string;
      country?: string;
    };
  }
) {
  const requestData = await getUserDataFromRequest();
  const eventId = generateEventId();

  await conversionsApi.sendEvent({
    eventName: 'Purchase',
    eventTime: Math.floor(Date.now() / 1000),
    eventId,
    eventSourceUrl: url,
    actionSource: 'website',
    userData: {
      ...requestData,
      email: customer.email,
      phone: customer.phone,
      firstName: customer.firstName,
      lastName: customer.lastName,
      city: customer.address?.city,
      state: customer.address?.state,
      zipCode: customer.address?.zipCode,
      country: customer.address?.country,
    },
    customData: {
      contentIds: order.items.map(i => i.id),
      contentType: 'product',
      value: order.total,
      currency: order.currency,
      orderId: order.id,
      numItems: order.items.reduce((sum, i) => sum + i.quantity, 0),
    },
  });

  return eventId;
}
```

### API Route for Client Events

```typescript
// src/app/api/tracking/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { MetaConversionsAPI } from '@/lib/meta/conversions';

const conversionsApi = new MetaConversionsAPI(
  process.env.META_PIXEL_ID!,
  process.env.META_ACCESS_TOKEN!
);

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { eventName, eventId, eventSourceUrl, userData, customData } = body;

    // Validate required fields
    if (!eventName || !eventId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Add server-side user data
    const serverUserData = {
      clientIpAddress: request.headers.get('x-forwarded-for')?.split(',')[0] ||
                       request.headers.get('x-real-ip') || undefined,
      clientUserAgent: request.headers.get('user-agent') || undefined,
    };

    await conversionsApi.sendEvent({
      eventName,
      eventTime: Math.floor(Date.now() / 1000),
      eventId,
      eventSourceUrl,
      actionSource: 'website',
      userData: { ...serverUserData, ...userData },
      customData,
    });

    return NextResponse.json({ success: true, eventId });
  } catch (error) {
    console.error('Tracking error:', error);
    return NextResponse.json(
      { error: 'Tracking failed' },
      { status: 500 }
    );
  }
}
```

### Client-Side with Deduplication

```typescript
// src/hooks/useMetaTracking.ts
'use client';

import { useCallback } from 'react';

declare global {
  interface Window {
    fbq?: (...args: any[]) => void;
  }
}

export function useMetaTracking() {
  /**
   * Track event on both client (Pixel) and server (CAPI)
   * Uses same event_id for deduplication
   */
  const trackEvent = useCallback(async (
    eventName: string,
    params?: Record<string, any>
  ) => {
    // Generate shared event ID
    const eventId = `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

    // 1. Send via Meta Pixel (client-side)
    if (typeof window !== 'undefined' && window.fbq) {
      window.fbq('track', eventName, params, { eventID: eventId });
    }

    // 2. Send via Conversions API (server-side)
    try {
      await fetch('/api/tracking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventName,
          eventId,
          eventSourceUrl: window.location.href,
          customData: params,
        }),
      });
    } catch (error) {
      console.error('Server tracking failed:', error);
    }
  }, []);

  return {
    trackPageView: () => trackEvent('PageView'),
    trackViewContent: (params: any) => trackEvent('ViewContent', params),
    trackAddToCart: (params: any) => trackEvent('AddToCart', params),
    trackInitiateCheckout: (params: any) => trackEvent('InitiateCheckout', params),
    trackPurchase: (params: any) => trackEvent('Purchase', params),
    trackSearch: (searchString: string) => trackEvent('Search', { search_string: searchString }),
    trackCustom: trackEvent,
  };
}
```

---

## Event Reference

### Standard Events

| Event | Description | Required Parameters |
|-------|-------------|---------------------|
| `PageView` | Page loaded | None |
| `ViewContent` | Product/content viewed | `content_ids`, `content_type` |
| `Search` | Search performed | `search_string` |
| `AddToCart` | Item added to cart | `content_ids`, `value`, `currency` |
| `AddToWishlist` | Item saved to wishlist | `content_ids`, `value`, `currency` |
| `InitiateCheckout` | Checkout started | `content_ids`, `value`, `currency` |
| `AddPaymentInfo` | Payment info added | `content_ids`, `value`, `currency` |
| `Purchase` | Purchase completed | `content_ids`, `value`, `currency`, `order_id` |
| `Lead` | Lead form submitted | None (custom params optional) |
| `CompleteRegistration` | Registration completed | None (custom params optional) |
| `Subscribe` | Subscription started | `value`, `currency`, `predicted_ltv` |

### User Data Parameters

| Parameter | Description | Hashing |
|-----------|-------------|---------|
| `em` | Email address | SHA256 |
| `ph` | Phone number (digits only) | SHA256 |
| `fn` | First name | SHA256 |
| `ln` | Last name | SHA256 |
| `ct` | City (no spaces) | SHA256 |
| `st` | State/Province (2-letter code) | SHA256 |
| `zp` | ZIP/Postal code | SHA256 |
| `country` | Country (2-letter ISO) | SHA256 |
| `db` | Date of birth (YYYYMMDD) | SHA256 |
| `ge` | Gender (m/f) | SHA256 |
| `client_ip_address` | IP address | None |
| `client_user_agent` | User agent | None |
| `fbc` | Facebook click ID | None |
| `fbp` | Facebook browser ID | None |
| `external_id` | Your user ID | SHA256 |

### Customer Information Parameters (CIP)

Enhanced matching with additional user data:

| Parameter | Description |
|-----------|-------------|
| `lead_id` | Facebook Lead ID |
| `subscription_id` | Subscription identifier |
| `fb_login_id` | Facebook Login user ID |

---

## Data Processing Options

### Limited Data Use (LDU)

For California Consumer Privacy Act (CCPA) compliance:

```typescript
await conversionsApi.sendEvent({
  // ... event data
  data_processing_options: ['LDU'],
  data_processing_options_country: 1,  // US
  data_processing_options_state: 1000, // California
});
```

### GDPR Compliance

Only send events for users who have consented:

```typescript
// Check consent before tracking
if (userConsent.marketing === true) {
  await trackPurchase(url, order, customer);
}
```

---

## Testing & Validation

### Test Events

Use `test_event_code` to send events in test mode:

```typescript
// Get test code from Events Manager
const TEST_EVENT_CODE = 'TEST12345';

await conversionsApi.sendEvent(event, TEST_EVENT_CODE);
```

### Events Manager Validation

1. Go to [Events Manager](https://www.facebook.com/events_manager)
2. Select your Pixel
3. Click "Test Events" tab
4. View received test events

### Event Match Quality (EMQ)

Check how well your user data matches Meta's users:

| Score | Quality | Recommendation |
|-------|---------|----------------|
| 10 | Excellent | Maintain current parameters |
| 7-9 | Good | Consider adding more user data |
| 4-6 | Fair | Add email, phone, or address |
| 1-3 | Poor | Significantly improve user data |

### Deduplication Verification

Ensure `event_id` matches between Pixel and CAPI:

```javascript
// Pixel
fbq('track', 'Purchase', params, { eventID: 'abc123' });

// CAPI
{ event_id: 'abc123', /* ... */ }
```

---

## Best Practices

### 1. Always Deduplicate

Use the same `event_id` for browser and server events:

```typescript
const eventId = generateEventId();

// Browser
fbq('track', 'Purchase', params, { eventID: eventId });

// Server
await conversionsApi.sendEvent({ eventId, /* ... */ });
```

### 2. Send Rich User Data

More data = better matching = better optimization:

```typescript
// Good
userData: {
  email: 'user@example.com',
  phone: '+1234567890',
  firstName: 'John',
  lastName: 'Doe',
  city: 'New York',
  state: 'NY',
  zipCode: '10001',
  country: 'US',
}

// Minimal
userData: {
  email: 'user@example.com',
}
```

### 3. Capture Facebook Click/Browser IDs

Pass `fbc` and `fbp` cookies for better attribution:

```typescript
// Read from cookies
const fbc = cookies().get('_fbc')?.value;
const fbp = cookies().get('_fbp')?.value;

userData: {
  fbc,
  fbp,
  // ... other data
}
```

### 4. Use Accurate Event Times

Send `event_time` as Unix timestamp (seconds) when event occurred:

```typescript
// Current time
eventTime: Math.floor(Date.now() / 1000)

// Historical event (within 7 days)
eventTime: Math.floor(orderCreatedAt.getTime() / 1000)
```

### 5. Batch Events When Possible

Send multiple events in one request to reduce API calls:

```typescript
await conversionsApi.sendEvents([
  event1,
  event2,
  event3,
]);
```

### 6. Handle Errors Gracefully

Don't block user experience on tracking failures:

```typescript
try {
  await trackPurchase(order, customer);
} catch (error) {
  // Log but don't block
  console.error('Tracking failed:', error);
}
```

---

## Monitoring & Debugging

### Event Delivery Diagnostics

In Events Manager:
1. Select Pixel → Diagnostics tab
2. Check for issues:
   - Event deduplication rate
   - Parameter validation errors
   - Server errors

### Common Issues

| Issue | Solution |
|-------|----------|
| Events not received | Check access token permissions |
| High deduplication rate | Verify event_id uniqueness |
| Low match quality | Add more user parameters |
| Invalid parameters | Check parameter formatting |

---

*For latest documentation, visit [developers.facebook.com/docs/marketing-api/conversions-api](https://developers.facebook.com/docs/marketing-api/conversions-api)*
