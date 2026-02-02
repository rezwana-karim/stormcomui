# Facebook Commerce Order Webhook Error - Resolution

## ⚠️ Critical Finding

**The "Webhook subscription errors: commerce_order" error is NOT actually an error** - it's a misunderstanding of how Facebook Commerce Platform works.

## The Issue

The integration attempted to subscribe to `commerce_order` webhooks, but **Facebook Commerce Platform does NOT support traditional webhooks for order events**.

## The Solution: Order Polling

Instead of webhooks, Facebook requires a **polling-based approach** to retrieve new orders.

### Polling Mechanism

#### Recommended Configuration
- **Polling Interval**: 5-15 minutes
- **Method**: HTTP polling to Facebook Graph API
- **Endpoint**: `/{commerce-manager-id}/commerce_orders`

#### Implementation Pattern

```typescript
// Order Polling Service
const pollFacebookOrders = async (cmsId: string, accessToken: string) => {
  try {
    const response = await fetch(
      `https://graph.facebook.com/v24.0/${cmsId}/commerce_orders?` +
      `state=CREATED&` +
      `fields=id,buyer_details,channel,merchant_order_id,order_status,items&` +
      `access_token=${accessToken}`
    );

    const data = await response.json();

    // Process new orders
    for (const order of data.data) {
      // 1. Save order to database
      await saveOrder(order);

      // 2. REQUIRED: Acknowledge order (moves from CREATED to IN_PROGRESS)
      await acknowledgeOrder(order.id, accessToken);
    }

    // Handle pagination
    if (data.paging?.next) {
      // Fetch next page recursively or iteratively
      await fetchNextPage(data.paging.next);
    }

    return {
      success: true,
      ordersProcessed: data.data.length,
    };
  } catch (error) {
    console.error('Order polling error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};

// Acknowledge Order (REQUIRED)
const acknowledgeOrder = async (orderId: string, accessToken: string) => {
  const response = await fetch(
    `https://graph.facebook.com/v24.0/${orderId}/acknowledge_order`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        idempotency_key: crypto.randomUUID(),
        access_token: accessToken,
      }),
    }
  );

  return response.json();
};
```

### Batch Acknowledgement (High Volume)

For stores processing 10+ orders per poll:

```typescript
const acknowledgeOrdersBatch = async (
  cmsId: string,
  orderIds: string[],
  accessToken: string
) => {
  const response = await fetch(
    `https://graph.facebook.com/v24.0/${cmsId}/acknowledge_orders_batch`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        idempotency_key: crypto.randomUUID(),
        orders: orderIds.map((id) => ({ id })),
        access_token: accessToken,
      }),
    }
  );

  return response.json();
};
```

## Implementation Steps

### 1. Remove Webhook Subscription Logic

**Files to Update:**
- Remove any webhook subscription code for `commerce_order` events
- Update health check to not flag missing webhook as error

### 2. Create Polling Service

**New File:** `src/lib/integrations/facebook/order-polling-service.ts`

```typescript
import { prisma } from '@/lib/prisma';
import { FacebookGraphAPIClient } from './facebook-graph-api-client';

export class FacebookOrderPollingService {
  /**
   * Poll for new Facebook orders and import them to the system
   */
  static async pollOrders(integrationId: string) {
    // Get integration with decrypted access token
    const integration = await prisma.facebookIntegration.findUnique({
      where: { id: integrationId },
      include: { store: true },
    });

    if (!integration || !integration.isActive) {
      return { success: false, error: 'Integration not active' };
    }

    // Decrypt access token
    const accessToken = decrypt(integration.encryptedAccessToken);

    // Get Commerce Manager ID
    const cmsId = await this.getCommerceManagerId(accessToken);

    if (!cmsId) {
      return { success: false, error: 'Commerce Manager ID not found' };
    }

    // Poll for new orders
    const result = await this.fetchNewOrders(cmsId, accessToken, integration.storeId);

    return result;
  }

  /**
   * Fetch new orders from Facebook
   */
  private static async fetchNewOrders(
    cmsId: string,
    accessToken: string,
    storeId: string
  ) {
    try {
      const response = await fetch(
        `https://graph.facebook.com/v24.0/${cmsId}/commerce_orders?` +
          `state=CREATED&` +
          `fields=id,buyer_details,channel,merchant_order_id,order_status,items,created_time&` +
          `access_token=${accessToken}`
      );

      const data = await response.json();

      if (data.error) {
        throw new Error(data.error.message);
      }

      const orders = data.data || [];
      const processedOrders = [];

      for (const order of orders) {
        // Save order to database
        const savedOrder = await this.saveOrder(order, storeId);

        // Acknowledge order with Facebook
        await this.acknowledgeOrder(order.id, accessToken);

        processedOrders.push(savedOrder);
      }

      return {
        success: true,
        ordersProcessed: processedOrders.length,
        orders: processedOrders,
      };
    } catch (error) {
      console.error('Order polling error:', error);
      return {
        success: false,
        error: error.message,
        ordersProcessed: 0,
      };
    }
  }

  /**
   * Save Facebook order to database
   */
  private static async saveOrder(fbOrder: any, storeId: string) {
    // Check if order already exists
    const existing = await prisma.facebookOrder.findUnique({
      where: { facebookOrderId: fbOrder.id },
    });

    if (existing) {
      return existing; // Skip duplicates
    }

    // Create new order
    const order = await prisma.facebookOrder.create({
      data: {
        facebookOrderId: fbOrder.id,
        storeId: storeId,
        buyerName: fbOrder.buyer_details?.name,
        buyerEmail: fbOrder.buyer_details?.email,
        channel: fbOrder.channel,
        orderStatus: fbOrder.order_status?.state || 'CREATED',
        rawData: fbOrder,
        createdAt: new Date(fbOrder.created_time),
      },
    });

    return order;
  }

  /**
   * Acknowledge order with Facebook
   */
  private static async acknowledgeOrder(orderId: string, accessToken: string) {
    const response = await fetch(
      `https://graph.facebook.com/v24.0/${orderId}/acknowledge_order`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotency_key: crypto.randomUUID(),
          access_token: accessToken,
        }),
      }
    );

    const result = await response.json();

    if (result.error) {
      throw new Error(`Failed to acknowledge order: ${result.error.message}`);
    }

    return result;
  }

  /**
   * Get Commerce Manager ID from Facebook Business
   */
  private static async getCommerceManagerId(accessToken: string) {
    // Implementation depends on how CMS ID is stored
    // Could be in integration record or fetched from Facebook API
    // For now, assume it's stored in the integration
    return null; // TODO: Implement
  }
}
```

### 3. Set Up Cron Job

**Option A: Vercel Cron (Production)**

Add to `vercel.json`:

```json
{
  "crons": [
    {
      "path": "/api/cron/facebook-order-polling",
      "schedule": "*/10 * * * *"
    }
  ]
}
```

**Option B: Node-cron (Development)**

```typescript
// src/lib/cron/facebook-order-polling.ts
import cron from 'node-cron';
import { FacebookOrderPollingService } from '@/lib/integrations/facebook/order-polling-service';
import { prisma } from '@/lib/prisma';

// Run every 10 minutes
cron.schedule('*/10 * * * *', async () => {
  console.log('[Cron] Polling Facebook orders...');

  // Get all active Facebook integrations
  const integrations = await prisma.facebookIntegration.findMany({
    where: {
      isActive: true,
      orderImportEnabled: true,
    },
  });

  for (const integration of integrations) {
    try {
      const result = await FacebookOrderPollingService.pollOrders(integration.id);
      console.log(`[Cron] Polled orders for ${integration.pageName}:`, result);
    } catch (error) {
      console.error(`[Cron] Error polling orders for ${integration.id}:`, error);
    }
  }
});
```

### 4. Create API Endpoint for Manual Polling

**New File:** `src/app/api/integrations/facebook/orders/poll/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { FacebookOrderPollingService } from '@/lib/integrations/facebook/order-polling-service';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user's active integration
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

    if (!integration) {
      return NextResponse.json(
        { error: 'No Facebook integration found' },
        { status: 404 }
      );
    }

    // Poll for orders
    const result = await FacebookOrderPollingService.pollOrders(integration.id);

    return NextResponse.json(result);
  } catch (error) {
    console.error('Order polling error:', error);
    return NextResponse.json(
      { error: 'Failed to poll orders' },
      { status: 500 }
    );
  }
}
```

### 5. Update Health Check

**File:** `src/app/api/integrations/facebook/status/route.ts`

Remove the webhook check for `commerce_order` and update the health status logic:

```typescript
// OLD (INCORRECT)
const webhooksActive = await checkWebhookSubscriptions(integration.pageId);

// NEW (CORRECT)
const orderPollingEnabled = integration.orderImportEnabled;
const recommendations = [];

if (!orderPollingEnabled) {
  recommendations.push('Enable order import to start polling for Facebook orders');
}

// Don't flag missing webhook as error since it's not supported
```

### 6. Update UI

Add a "Poll Orders Now" button in the dashboard:

```tsx
<Button onClick={handlePollOrders} disabled={pollingOrders} size="sm" variant="outline">
  {pollingOrders ? (
    <>
      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
      Polling...
    </>
  ) : (
    <>
      <ShoppingBag className="mr-2 h-4 w-4" />
      Poll Orders
    </>
  )}
</Button>
```

## Testing

### Manual Test

```bash
# Test the polling endpoint
curl -X POST http://localhost:3000/api/integrations/facebook/orders/poll \
  -H "Cookie: your-session-cookie"
```

### Verify in Database

```sql
SELECT * FROM "FacebookOrder" ORDER BY "createdAt" DESC LIMIT 10;
```

## Best Practices

1. **Use Idempotency Keys**: Always include unique `idempotency_key` when acknowledging orders
2. **Handle Pagination**: Facebook limits results; implement pagination for stores with many orders
3. **Error Handling**: Log failures but don't stop entire polling process if one order fails
4. **Rate Limiting**: Respect Facebook's rate limits (see research document for details)
5. **Monitoring**: Track successful polls, failed polls, and orders processed
6. **Deduplication**: Check for existing orders before creating duplicates

## Performance Considerations

- **Polling Frequency**: 
  - Low volume stores: 15 minutes
  - Medium volume: 10 minutes
  - High volume: 5 minutes
  
- **Batch Processing**: For 100+ orders/poll, use batch acknowledgement API

- **Async Processing**: Consider using a job queue (Bull, BullMQ) for large order volumes

## References

- [Facebook Commerce Order Management Docs](https://developers.facebook.com/docs/commerce-platform/order-management)
- [List Orders API](https://developers.facebook.com/docs/graph-api/reference/commerce-order/)
- [Acknowledge Orders API](https://developers.facebook.com/docs/graph-api/reference/commerce-order/acknowledge-order)
- [Batch Acknowledgement API](https://developers.facebook.com/docs/commerce-platform/order-management/acknowledge-orders)

## Summary

✅ **Resolution**: Remove webhook subscription attempts for `commerce_order`  
✅ **Implementation**: Set up polling service with 5-15 minute intervals  
✅ **Result**: Health dashboard will no longer show "webhook error"  
✅ **Benefit**: Proper order import using Facebook's recommended approach
