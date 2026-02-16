# Facebook/Meta Shop Integration - New Features Documentation

**Last Updated**: February 1, 2026  
**Version**: 1.1.0  
**Status**: Production Ready

## Overview

This document covers the newly implemented features for the Facebook/Meta Shop integration, including batch status tracking, manual order synchronization, and Messenger policy compliance.

---

## 1. Batch Product Sync with Progress Tracking

### Feature Description

Track the progress of large product sync operations (1000+ products) with real-time status updates, error reporting, and completion notifications.

### Database Model

```prisma
model FacebookBatchJob {
  id           String    @id @default(cuid())
  storeId      String
  batchHandle  String?   // Facebook batch handle (if using FB Batch API)
  status       String    // pending, in_progress, completed, failed
  totalItems   Int
  successCount Int       @default(0)
  errorCount   Int       @default(0)
  errors       String?   // JSON array of error details
  startedAt    DateTime  @default(now())
  completedAt  DateTime?
  
  store        Store     @relation(...)
}
```

### API Endpoints

#### GET `/api/integrations/facebook/products/batch-status`

Check the status of a batch sync operation.

**Query Parameters**:
- `batchJobId` (required): The batch job ID to check

**Response**:
```json
{
  "id": "batch_123",
  "status": "in_progress",
  "totalItems": 1000,
  "successCount": 750,
  "errorCount": 10,
  "progress": 76,
  "errors": [
    {
      "productId": "prod_456",
      "error": "Invalid image URL"
    }
  ],
  "startedAt": "2026-02-01T10:00:00Z",
  "completedAt": null
}
```

#### POST `/api/integrations/facebook/products/batch-status`

Poll batch status until completion (with exponential backoff).

**Request Body**:
```json
{
  "batchJobId": "batch_123",
  "storeId": "store_456"
}
```

**Response**: Same as GET endpoint (returns when complete or times out)

### Service Functions

```typescript
// In product-sync-service.ts

// Check batch status once
async checkBatchStatus(batchJobId: string): Promise<BatchStatus>

// Poll until completion with exponential backoff
async pollBatchStatus(
  batchJobId: string,
  options?: {
    maxAttempts?: number;      // Default: 60
    initialDelay?: number;     // Default: 1000ms
    maxDelay?: number;         // Default: 30000ms
    onProgress?: (progress: number) => void;
  }
): Promise<BatchStatus>
```

### UI Component

**Location**: `src/components/batch-sync-progress.tsx`

**Usage**:
```tsx
import { BatchSyncProgress } from '@/components/batch-sync-progress';

<BatchSyncProgress batchJobId={batchJob.id} />
```

**Features**:
- Progress bar (0-100%)
- Status badge with color coding
- Product counts (X of Y synced, Z errors)
- Auto-refresh every 3 seconds while in_progress
- Collapsible error list
- Timestamps

---

## 2. Manual Order Synchronization

### Feature Description

Manually trigger order status updates to Facebook, including shipment tracking, cancellations, and refunds.

### API Endpoints

#### POST `/api/integrations/facebook/orders/[orderId]/sync-status`

Sync general order status to Facebook based on current StormCom order status.

**Response**:
```json
{
  "success": true,
  "facebookOrderId": "fb_order_123",
  "status": "SHIPPED",
  "message": "Order status synced successfully"
}
```

#### POST `/api/integrations/facebook/orders/[orderId]/sync-shipment`

Sync shipment tracking information to Facebook.

**Request Body** (optional overrides):
```json
{
  "trackingNumber": "1Z999AA10123456784",
  "carrier": "UPS",
  "shippedAt": "2026-02-01T10:00:00Z"
}
```

**Response**:
```json
{
  "success": true,
  "facebookOrderId": "fb_order_123",
  "status": "SHIPPED",
  "trackingNumber": "1Z999AA10123456784",
  "carrier": "UPS",
  "message": "Shipment synced successfully"
}
```

#### POST `/api/integrations/facebook/orders/[orderId]/sync-cancellation`

Notify Facebook that an order has been cancelled.

**Response**:
```json
{
  "success": true,
  "facebookOrderId": "fb_order_123",
  "status": "CANCELLED",
  "message": "Cancellation synced successfully"
}
```

#### POST `/api/integrations/facebook/orders/[orderId]/sync-refund`

Notify Facebook that an order has been refunded.

**Response**:
```json
{
  "success": true,
  "facebookOrderId": "fb_order_123",
  "status": "REFUNDED",
  "message": "Refund synced successfully"
}
```

### UI Component

**Location**: `src/components/facebook-order-sync-button.tsx`

**Usage**:
```tsx
import { FacebookOrderSyncButton } from '@/components/facebook-order-sync-button';

<FacebookOrderSyncButton order={order} />
```

**Features**:
- Dropdown menu with sync options
- Conditional options based on order status
- Loading state during API calls
- Toast notifications on success/error
- Only visible for Facebook orders

**Sync Options**:
- **Sync Status**: Always available
- **Sync Shipment**: Only if order status is SHIPPED
- **Sync Cancellation**: Only if order status is CANCELED
- **Sync Refund**: Only if order status is REFUNDED

---

## 3. Messenger 24-Hour Window Compliance

### Feature Description

Enforce Facebook's Messenger Platform policy which requires messaging within 24 hours of the last customer message, or using approved message tags.

### Service Functions

```typescript
// In messenger-service.ts

// Check if messaging is within 24-hour window
async checkMessagingWindow(conversationId: string): Promise<{
  withinWindow: boolean;
  lastCustomerMessageAt?: Date;
  hoursRemaining?: number;
}>

// Get available message tags
getAvailableMessageTags(): Array<{
  tag: string;
  name: string;
  description: string;
}>

// Send message with a tag (for outside window)
async sendMessageWithTag(
  recipientId: string,
  message: string,
  tag: string
): Promise<SendMessageResponse>

// Send message with automatic window check
async sendWithinWindow(
  conversationId: string,
  recipientId: string,
  message: string,
  tag?: string
): Promise<SendMessageResponse | null>
```

### Available Message Tags

| Tag | Name | Description | Use Case |
|-----|------|-------------|----------|
| `POST_PURCHASE_UPDATE` | Post-Purchase Update | Order confirmations, shipping notifications | After customer makes purchase |
| `CONFIRMED_EVENT_UPDATE` | Event Update | Event reminders or updates | For registered events |
| `ACCOUNT_UPDATE` | Account Update | Account changes or activity | Account-related notices |
| `HUMAN_AGENT` | Human Agent | Response from human agent | Customer support replies |

### UI Integration

**Location**: Modified `src/app/dashboard/integrations/facebook/messages/client.tsx`

**Features**:
- **Messaging Window Badge**: 
  - Green checkmark: "✓ Within window (Xh remaining)"
  - Red warning: "⚠️ Outside 24-hour window"
- **Warning Alert**: Shown when outside window
- **Message Tag Selector**: Dropdown with 4 approved tags
- **Policy Tooltip**: Explains Facebook's 24-hour rule
- **Send Button Enforcement**: Disabled when outside window AND no tag selected

**Workflow**:
1. System automatically calculates time since last customer message
2. If < 24 hours: Message sends normally
3. If > 24 hours: User must select a message tag
4. Selected tag is sent to backend with message

---

## 4. Error Handling

### Common Error Scenarios

#### Batch Sync Errors

```typescript
// Invalid product data
{
  "productId": "prod_123",
  "error": "Invalid image URL: must be HTTPS"
}

// Rate limit
{
  "productId": "prod_456",
  "error": "Rate limit exceeded, retry after 60 seconds"
}
```

#### Order Sync Errors

```typescript
// Order not from Facebook
{
  "error": "This order is not from Facebook"
}

// Integration inactive
{
  "error": "Facebook integration not active"
}
```

#### Messenger Errors

```typescript
// Outside window without tag
{
  "error": "Cannot send message outside 24-hour window without a message tag"
}

// Invalid tag
{
  "error": "Invalid message tag: INVALID_TAG"
}
```

---

## 5. Testing

### Testing Batch Sync

1. Trigger product sync with large batch (100+ products)
2. Note the returned `batchJobId`
3. Call `/api/integrations/facebook/products/batch-status?batchJobId=<id>`
4. Verify progress updates
5. Check error list if any products fail

### Testing Order Sync

1. Create a test order from Facebook
2. Update order status in StormCom (e.g., mark as SHIPPED)
3. Click "Sync to Facebook" button
4. Select appropriate sync option
5. Verify sync success in toast notification
6. Check Facebook order status updated

### Testing Messenger Compliance

1. Go to Messenger conversations page
2. Open a conversation
3. Observable behaviors:
   - If last customer message < 24h ago: Green badge, send enabled
   - If last customer message > 24h ago: Red badge, tag selector shown, send disabled without tag
4. Select a message tag when outside window
5. Send message and verify it includes the tag

---

## 6. Performance Considerations

### Batch Sync Polling

- Initial delay: 2 seconds
- Max delay: 10 seconds (exponential backoff)
- Max attempts: 30 (before timeout)
- Total maximum wait time: ~5 minutes

### Database Indexes

Ensure these indexes exist for optimal performance:

```sql
-- Batch jobs by store and status
CREATE INDEX idx_facebook_batch_jobs_store_status 
  ON facebook_batch_jobs(storeId, status);

-- Batch jobs by batchHandle
CREATE INDEX idx_facebook_batch_jobs_handle 
  ON facebook_batch_jobs(batchHandle) 
  WHERE batchHandle IS NOT NULL;

-- Messages by conversation and creation time
CREATE INDEX idx_facebook_messages_conversation_created 
  ON facebook_messages(conversationId, createdAt DESC);
```

### Rate Limiting

- Batch sync: Processes in chunks with 1-second delays
- Order sync: No built-in throttling (manual triggers)
- Messenger: Limited by Facebook's platform rate limits

---

## 7. Security & Compliance

### Authentication

All API endpoints require:
- Valid Next.js session
- User membership in the organization that owns the store
- Multi-tenancy validation on every request

### Facebook Policy Compliance

- ✅ 24-hour messaging window enforced
- ✅ Message tags properly implemented
- ✅ Order status updates as per Commerce Platform API
- ✅ Webhook signature validation
- ✅ PII hashing in Conversions API

### Data Privacy

- Access tokens encrypted at rest (AES-256-CBC)
- Webhook secrets encrypted
- API credentials never exposed to client
- Audit logging for all sync operations

---

## 8. Troubleshooting

### Batch Sync Not Progressing

1. Check batch job status in database
2. Verify Facebook integration is active
3. Check error logs for rate limiting
4. Ensure access token hasn't expired

### Order Sync Fails

1. Verify order has `facebookOrder` relation
2. Check Facebook integration status
3. Validate order status matches sync type
4. Check Facebook API errors in logs

### Messenger Send Blocked

1. Verify within 24-hour window or tag selected
2. Check Facebook page permissions
3. Ensure conversation exists in database
4. Validate access token has messaging permissions

---

## 9. Migration Guide

### From Previous Version

No migration required. New features are additive:

1. Run Prisma migration:
   ```bash
   npm run prisma:migrate:dev
   ```

2. Restart development server:
   ```bash
   npm run dev
   ```

3. New features automatically available in UI

---

## 10. API Reference Summary

| Endpoint | Method | Purpose | Auth Required |
|----------|--------|---------|---------------|
| `/api/integrations/facebook/products/batch-status` | GET | Check batch sync status | Yes |
| `/api/integrations/facebook/products/batch-status` | POST | Poll batch until complete | Yes |
| `/api/integrations/facebook/orders/[orderId]/sync-status` | POST | Sync order status | Yes |
| `/api/integrations/facebook/orders/[orderId]/sync-shipment` | POST | Sync shipment tracking | Yes |
| `/api/integrations/facebook/orders/[orderId]/sync-cancellation` | POST | Sync cancellation | Yes |
| `/api/integrations/facebook/orders/[orderId]/sync-refund` | POST | Sync refund | Yes |

---

## Additional Resources

- [Facebook Commerce Platform API](https://developers.facebook.com/docs/commerce-platform/)
- [Messenger Platform Policies](https://developers.facebook.com/docs/messenger-platform/policy/)
- [Meta Business Manager](https://business.facebook.com/)
- [StormComUI Integration Guide](./README.md)
- [Setup Guide](./SETUP_GUIDE.md)

---

## Support

For issues or questions:
1. Check troubleshooting section above
2. Review error logs in database: `FacebookWebhookLog` table
3. Check health monitoring dashboard
4. Contact development team

---

**Document Version**: 1.0  
**Last Review**: February 1, 2026  
**Next Review**: May 1, 2026
