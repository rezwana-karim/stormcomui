# Abandoned Cart Recovery System

A comprehensive, production-grade abandoned cart recovery system for StormCom's multi-vendor SaaS eCommerce platform.

## Overview

This system enables automated recovery of abandoned shopping carts through Facebook Messenger, with future support for email and SMS channels. It features multi-vendor isolation, Meta policy compliance, secure recovery tokens, and comprehensive analytics.

## Features

- **Cart Persistence**: Server-side cart storage with guest-to-user merge capability
- **Abandonment Detection**: Configurable per-vendor timeouts with cron-based detection
- **Multi-Channel Recovery**: Facebook Messenger (active), Email & SMS (planned)
- **Meta Policy Compliance**: 24-hour messaging window, proper message tags
- **Secure Recovery Links**: HMAC-signed tokens with configurable expiration
- **Multi-Vendor Isolation**: Separate recovery campaigns per store
- **Comprehensive Analytics**: Funnel analysis, channel comparison, ROI tracking
- **Vendor Dashboard**: Self-service configuration and metrics visualization

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Frontend                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │  Cart Page   │  │  Recovery    │  │   Vendor     │          │
│  │  (Customer)  │  │  Restore     │  │  Dashboard   │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                        API Routes                                │
│  /api/cart/*          Cart CRUD operations                      │
│  /api/recovery/*      Cart restoration                          │
│  /api/dashboard/*/    Analytics & config                        │
│  /api/cron/*          Background jobs                           │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                        Services                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │ CartService  │  │ Abandonment  │  │  Recovery    │          │
│  │              │  │ Detection    │  │  Token       │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │  Messenger   │  │  Recovery    │  │  Analytics   │          │
│  │  Recovery    │  │ Orchestrator │  │  Service     │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      External Services                           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │  Facebook    │  │   Meta       │  │   Prisma     │          │
│  │  Graph API   │  │   CAPI       │  │   (Postgres) │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
└─────────────────────────────────────────────────────────────────┘
```

## Environment Variables

Add these to your `.env.local`:

```bash
# Required for cart recovery
RECOVERY_TOKEN_SECRET="your-32-character-secret-here"    # HMAC signing key
RECOVERY_TOKEN_EXPIRY_HOURS="72"                         # Token expiration (default: 72)
CRON_SECRET="your-cron-secret-here"                      # Cron job authorization

# Required for Messenger recovery (existing Facebook integration)
FACEBOOK_APP_ID="your-facebook-app-id"
FACEBOOK_APP_SECRET="your-facebook-app-secret"
META_ENCRYPTION_KEY="your-encryption-key"

# Optional - Meta Conversions API (for retargeting)
META_PIXEL_ID="your-pixel-id"
META_ACCESS_TOKEN="your-access-token"

# Application URL (for recovery links)
NEXT_PUBLIC_APP_URL="https://your-domain.com"
```

## Database Schema

The system adds these models to your Prisma schema:

### Enums

- `CartStatus`: ACTIVE, ABANDONED, RECOVERED, CONVERTED, EXPIRED
- `RecoveryMessageStatus`: PENDING, SENT, DELIVERED, FAILED, CLICKED, CONVERTED
- `RecoveryChannel`: MESSENGER, EMAIL, SMS

### Models

- `Cart`: Shopping cart with items, user association, and status tracking
- `CartItem`: Individual cart items with product references
- `AbandonedCartEvent`: Abandonment detection records
- `RecoveryMessage`: Sent recovery messages with delivery/conversion tracking
- `RecoveryToken`: Secure recovery URL tokens
- `MessengerSubscriber`: Customer PSID for Messenger communication
- `VendorRecoveryConfig`: Per-vendor recovery settings
- `RecoveryAnalytics`: Daily aggregated metrics

## API Endpoints

### Cart API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/cart` | Get current cart |
| POST | `/api/cart` | Add item to cart |
| PATCH | `/api/cart` | Update cart (contact, discount) |
| DELETE | `/api/cart` | Clear cart |
| PATCH | `/api/cart/items/[id]` | Update item quantity |
| DELETE | `/api/cart/items/[id]` | Remove item |
| POST | `/api/cart/checkout/initiate` | Start checkout |

### Recovery API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/recovery/restore?token=xxx` | Restore cart (redirect) |
| POST | `/api/recovery/restore` | Restore cart (API) |

### Dashboard API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard/[storeId]/recovery/analytics` | Get analytics |
| GET | `/api/dashboard/[storeId]/recovery/config` | Get config |
| PATCH | `/api/dashboard/[storeId]/recovery/config` | Update config |

### Cron Endpoints

| Method | Endpoint | Schedule | Description |
|--------|----------|----------|-------------|
| POST | `/api/cron/detect-abandoned` | Every 5 min | Detect abandoned carts |
| POST | `/api/cron/send-recovery` | Every 5 min | Send recovery messages |
| POST | `/api/cron/cleanup` | Every hour | Clean expired data |
| POST | `/api/cron/aggregate-analytics` | Daily 00:05 | Aggregate metrics |

## Cron Job Setup

### Vercel Cron (vercel.json)

```json
{
  "crons": [
    {
      "path": "/api/cron/detect-abandoned",
      "schedule": "*/5 * * * *"
    },
    {
      "path": "/api/cron/send-recovery",
      "schedule": "*/5 * * * *"
    },
    {
      "path": "/api/cron/cleanup",
      "schedule": "0 * * * *"
    },
    {
      "path": "/api/cron/aggregate-analytics",
      "schedule": "5 0 * * *"
    }
  ]
}
```

### External Cron Service

Set up cron jobs with the Authorization header:

```bash
# Every 5 minutes - Detect abandoned carts
curl -X POST https://your-domain.com/api/cron/detect-abandoned \
  -H "Authorization: Bearer YOUR_CRON_SECRET"

# Every 5 minutes - Send recovery messages
curl -X POST https://your-domain.com/api/cron/send-recovery \
  -H "Authorization: Bearer YOUR_CRON_SECRET"

# Every hour - Cleanup expired data
curl -X POST https://your-domain.com/api/cron/cleanup \
  -H "Authorization: Bearer YOUR_CRON_SECRET"

# Daily at 00:05 - Aggregate analytics
curl -X POST https://your-domain.com/api/cron/aggregate-analytics \
  -H "Authorization: Bearer YOUR_CRON_SECRET"
```

## Facebook Messenger Setup

### Prerequisites

1. **Facebook Page**: A Facebook Page connected to your store
2. **Facebook App**: Developer app with Messenger Platform
3. **Webhook**: Configured for page messaging

### Required Permissions

- `pages_messaging`
- `pages_read_engagement`
- `pages_manage_metadata`

### Message Tags

The system uses the `POST_PURCHASE_UPDATE` message tag for recovery messages sent outside the 24-hour window. This is compliant with Meta's policies for:
- Order updates
- Shipping notifications
- Abandoned cart reminders (when user initiated the conversation)

### Setup Steps

1. Go to **Store Dashboard > Integrations > Facebook**
2. Click **Connect Facebook Page**
3. Authorize the required permissions
4. Select your Facebook Page
5. Enable Messenger in **Store Dashboard > Cart Recovery > Settings**

## Vendor Configuration

### Dashboard Location

`/dashboard/stores/[storeId]/recovery`

### Available Settings

| Setting | Description | Default |
|---------|-------------|---------|
| Recovery Enabled | Master toggle | Off |
| Abandonment Threshold | Minutes before cart is abandoned | 60 |
| Max Recovery Attempts | Number of messages to send | 3 |
| 1st Attempt Delay | Minutes after abandonment | 30 |
| 2nd Attempt Delay | Minutes after abandonment | 1440 (24h) |
| 3rd Attempt Delay | Minutes after abandonment | 4320 (3d) |
| Messenger Enabled | Use Messenger channel | On |
| Discount Enabled | Offer recovery discount | Off |
| Discount Type | PERCENTAGE or FIXED | PERCENTAGE |
| Discount Value | Amount/percentage | null |
| Min Cart Value | Minimum for discount | null |
| Message Template | Recovery message text | Default |
| Subject Template | Notification title | Default |

### Template Variables

Use these in message templates:

- `{{customer_name}}` - Customer's first name
- `{{store_name}}` - Store name
- `{{cart_total}}` - Cart total amount
- `{{recovery_link}}` - Secure recovery URL
- `{{discount_code}}` - Auto-generated discount code (if enabled)

## Analytics

### Metrics Tracked

- **Carts Abandoned**: Total abandoned carts
- **Cart Value**: Total value of abandoned carts
- **Messages Sent**: Recovery messages dispatched
- **Delivery Rate**: Successful deliveries percentage
- **Click Rate**: Recovery link clicks
- **Recovery Rate**: Successful recoveries percentage
- **Revenue Recovered**: Total recovered revenue
- **Average Order Value**: Mean recovered order value

### Funnel Stages

1. Carts Abandoned
2. Messages Sent
3. Messages Delivered
4. Links Clicked
5. Carts Recovered

### Channel Comparison

Compare performance across:
- Messenger
- Email (coming soon)
- SMS (coming soon)

## Security

### Token Security

- HMAC-SHA256 signed recovery tokens
- Configurable expiration (default: 72 hours)
- Single-use tokens (marked used after restoration)
- Cart-bound tokens (cannot be reused for other carts)

### Multi-Tenancy

- All queries filtered by `storeId`
- Vendor isolation in recovery campaigns
- Separate analytics per vendor

### GDPR Compliance

- Customer data encrypted at rest
- Opt-out via Messenger (handled automatically)
- Data retention policies via cleanup cron
- Export/delete capabilities via customer API

## Testing

### Test Abandoned Cart Flow

1. Add items to cart (as guest or logged in)
2. Wait for abandonment threshold (or trigger manually)
3. Check `/api/cron/detect-abandoned` logs
4. Verify `AbandonedCartEvent` created
5. Check `/api/cron/send-recovery` logs
6. Verify Messenger message sent
7. Click recovery link
8. Verify cart restored

### Test Recovery Token

```bash
# Generate test token (requires cart ID)
curl -X POST http://localhost:3000/api/cart/checkout/initiate \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com"}'

# Validate token
curl http://localhost:3000/api/recovery/restore?token=xxx
```

## Troubleshooting

### Common Issues

**Cart not detected as abandoned**
- Check `abandonmentThresholdMinutes` in vendor config
- Verify cron job is running
- Check cart status is ACTIVE

**Messenger messages not sending**
- Verify Facebook integration is connected
- Check PSID exists in `MessengerSubscriber`
- Verify 24-hour window or message tag compliance
- Check Graph API error logs

**Recovery link not working**
- Check `RECOVERY_TOKEN_SECRET` is set
- Verify token hasn't expired
- Check cart hasn't already been recovered

**Analytics not showing**
- Run aggregate-analytics cron manually
- Check date range in dashboard
- Verify recovery config is enabled

### Logs

Key log entries to search:

```
"Cart abandoned" - Detection events
"Recovery message sent" - Successful sends
"Recovery message failed" - Failed sends
"Cart restored" - Successful recoveries
"Token validation failed" - Security events
```

## File Index

### Services

- `src/lib/services/cart/cart.service.ts` - Cart CRUD operations
- `src/lib/services/cart/abandonment.service.ts` - Abandonment detection
- `src/lib/services/cart/token.service.ts` - Recovery token management
- `src/lib/services/cart/messenger-recovery.service.ts` - Messenger integration
- `src/lib/services/cart/recovery-orchestrator.service.ts` - Recovery coordination
- `src/lib/services/cart/analytics.service.ts` - Metrics aggregation
- `src/lib/services/cart/types.ts` - Type definitions
- `src/lib/services/cart/index.ts` - Exports

### API Routes

- `src/app/api/cart/route.ts` - Cart API
- `src/app/api/cart/items/[id]/route.ts` - Cart item API
- `src/app/api/cart/checkout/initiate/route.ts` - Checkout initiation
- `src/app/api/recovery/restore/route.ts` - Cart restoration
- `src/app/api/dashboard/[storeId]/recovery/analytics/route.ts` - Analytics API
- `src/app/api/dashboard/[storeId]/recovery/config/route.ts` - Config API
- `src/app/api/cron/detect-abandoned/route.ts` - Detection cron
- `src/app/api/cron/send-recovery/route.ts` - Recovery cron
- `src/app/api/cron/cleanup/route.ts` - Cleanup cron
- `src/app/api/cron/aggregate-analytics/route.ts` - Analytics cron

### Dashboard

- `src/app/dashboard/stores/[storeId]/recovery/page.tsx` - Recovery page
- `src/app/dashboard/stores/[storeId]/recovery/_components/recovery-dashboard.tsx` - Main dashboard
- `src/app/dashboard/stores/[storeId]/recovery/_components/recovery-metrics-cards.tsx` - Metrics cards
- `src/app/dashboard/stores/[storeId]/recovery/_components/recovery-chart.tsx` - Trend chart
- `src/app/dashboard/stores/[storeId]/recovery/_components/recovery-funnel.tsx` - Funnel viz
- `src/app/dashboard/stores/[storeId]/recovery/_components/recovery-settings.tsx` - Settings form

## Future Enhancements

- [ ] Email recovery channel (Resend integration)
- [ ] SMS recovery channel (Twilio integration)
- [ ] A/B testing for message templates
- [ ] AI-powered send time optimization
- [ ] WhatsApp Business integration
- [ ] Advanced segmentation rules
- [ ] Customer lifetime value prediction
- [ ] Predictive abandonment detection
