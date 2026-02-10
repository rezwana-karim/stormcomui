# Pathao Courier Integration Implementation Guide

## Overview

This guide provides complete implementation details for the Pathao Courier Integration in StormCom. Pathao is Bangladesh's leading logistics provider with 40% market share, offering same-day delivery in Dhaka and 2-5 day nationwide delivery.

## Features Implemented

### 1. Database Schema ✅
- **ShippingStatus Enum**: PENDING, PROCESSING, SHIPPED, IN_TRANSIT, OUT_FOR_DELIVERY, DELIVERED, FAILED, RETURNED, CANCELLED
- **Order Model Updates**:
  - `shippingStatus: ShippingStatus` - Tracks delivery status
  - `shippedAt: DateTime?` - Timestamp when order was shipped
- **Store Model Updates** (Multi-tenant credentials):
  - `pathaoClientId: String?` - OAuth client ID
  - `pathaoClientSecret: String?` - OAuth client secret
  - `pathaoRefreshToken: String?` - OAuth refresh token
  - `pathaoStoreId: Int?` - Pathao pickup store ID
  - `pathaoMode: String?` - "sandbox" or "production"

### 2. Pathao Service (`src/lib/services/pathao.service.ts`) ✅

**Features**:
- OAuth 2.0 authentication with 55-minute token caching
- Automatic token refresh before expiry
- Multi-tenant support via singleton factory pattern
- Comprehensive error handling

**Methods**:
```typescript
// Authentication
async authenticate(): Promise<string>

// Location APIs
async getCities(): Promise<PathaoCity[]>
async getZones(cityId: number): Promise<PathaoZone[]>
async getAreas(zoneId: number): Promise<PathaoArea[]>

// Shipping Operations
async calculatePrice(params): Promise<PriceCalculation>
async createConsignment(params): Promise<ConsignmentResponse>
async trackConsignment(consignmentId): Promise<TrackingInfo>
async getShippingLabel(consignmentId): Promise<Buffer>
```

**Factory Function**:
```typescript
// Get service instance for a specific organization
const pathaoService = await getPathaoService(organizationId);
```

### 3. API Routes ✅

All routes implement multi-tenant authorization checks.

#### Authentication Testing
```
GET /api/shipping/pathao/auth?organizationId=xxx
```
Tests OAuth authentication for a store.

#### Location APIs
```
GET /api/shipping/pathao/cities?organizationId=xxx
GET /api/shipping/pathao/zones/[cityId]?organizationId=xxx
GET /api/shipping/pathao/areas/[zoneId]?organizationId=xxx
```

#### Shipping Operations
```
POST /api/shipping/pathao/calculate-price
Body: {
  organizationId: string,
  itemType: 1 | 2 | 3,  // 1=Document, 2=Parcel, 3=Fragile
  deliveryType: 48 | 12, // 48=Normal, 12=On-demand
  itemWeight: number,
  recipientCity: number,
  recipientZone: number
}

POST /api/shipping/pathao/create
Body: { orderId: string }

GET /api/shipping/pathao/track/[consignmentId]
GET /api/shipping/pathao/label/[consignmentId]
```

#### Webhook Handler
```
POST /api/webhooks/pathao
Body: {
  consignment_id: string,
  order_status: string,
  delivery_time?: string,
  failure_reason?: string
}
```

**Supported Statuses**:
- `Pickup_Requested` → PROCESSING
- `Pickup_Successful` → SHIPPED
- `On_The_Way` / `In_Transit` → IN_TRANSIT
- `Out_For_Delivery` → OUT_FOR_DELIVERY
- `Delivered` → DELIVERED
- `Delivery_Failed` → FAILED
- `Returned` / `Return_Completed` → RETURNED
- `Cancelled` → CANCELLED

### 4. Public Tracking Page ✅

**Route**: `/track/[consignmentId]`

**Features**:
- Beautiful UI with timeline visualization
- Real-time tracking information from Pathao
- Delivery person details (when available)
- Estimated delivery date
- Link to Pathao website
- Fully responsive design

## Configuration

### Store Setup

1. **Obtain Pathao Credentials**:
   - Sign up at [Pathao Courier](https://pathao.com/courier)
   - Get API credentials from merchant dashboard
   - Collect: Client ID, Client Secret, Refresh Token
   - Note your Store ID (pickup location)

2. **Configure Store in Database**:
```sql
UPDATE "Store"
SET 
  "pathaoClientId" = 'your_client_id',
  "pathaoClientSecret" = 'your_client_secret',
  "pathaoRefreshToken" = 'your_refresh_token',
  "pathaoStoreId" = 123,
  "pathaoMode" = 'sandbox'  -- or 'production'
WHERE "organizationId" = 'your_org_id';
```

### Shipping Address Format

For Pathao consignment creation, shipping addresses must include:

```typescript
{
  name: string,           // or firstName + lastName
  phone: string,
  address: string,        // or line1
  line2?: string,
  city: string,
  pathao_city_id: number,  // REQUIRED: From Pathao cities API
  pathao_zone_id: number,  // REQUIRED: From Pathao zones API
  pathao_area_id: number   // REQUIRED: From Pathao areas API
}
```

## Usage Examples

### 1. Create Consignment

```typescript
// API call
const response = await fetch('/api/shipping/pathao/create', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ orderId: 'order_xxx' })
});

const data = await response.json();
// {
//   success: true,
//   consignment_id: "CONS123456",
//   tracking_url: "https://pathao.com/track/CONS123456",
//   order_status: "Pickup_Requested"
// }
```

### 2. Calculate Shipping Price

```typescript
const response = await fetch('/api/shipping/pathao/calculate-price', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    organizationId: 'org_xxx',
    itemType: 2,        // Parcel
    deliveryType: 48,   // Normal
    itemWeight: 1.5,    // kg
    recipientCity: 1,   // Dhaka
    recipientZone: 100  // Gulshan
  })
});

const data = await response.json();
// {
//   success: true,
//   price: 60,
//   estimatedDays: 1,
//   currency: "BDT"
// }
```

### 3. Track Consignment

```typescript
const response = await fetch('/api/shipping/pathao/track/CONS123456');
const data = await response.json();
// {
//   success: true,
//   tracking: {
//     status: "On_The_Way",
//     statusMessage: "Out for delivery",
//     pickupTime: "2024-01-15T10:30:00Z",
//     deliveryTime: null,
//     deliveryPerson: {
//       name: "Karim Ahmed",
//       phone: "+8801712345678"
//     }
//   }
// }
```

### 4. Customer Tracking

Direct customers to:
```
https://yourdomain.com/track/CONS123456
```

This displays a beautiful tracking page with order timeline and delivery status.

## Multi-Tenant Security

All API routes implement two-level authorization:

1. **Organization Membership Check**:
```typescript
const membership = await prisma.membership.findUnique({
  where: {
    userId_organizationId: {
      userId: session.user.id,
      organizationId
    }
  }
});
```

2. **Store Staff Check** (for order-specific operations):
```typescript
const isStoreStaff = await prisma.storeStaff.findUnique({
  where: {
    userId_storeId: {
      userId: session.user.id,
      storeId: order.storeId
    },
    isActive: true
  }
});
```

Credentials are stored per-store in the database, ensuring complete tenant isolation.

## Error Handling

### Common Errors

1. **Pathao credentials not configured**:
```json
{
  "error": "Pathao credentials not configured for this organization"
}
```
**Solution**: Configure store with Pathao credentials.

2. **Missing Pathao zone information**:
```json
{
  "error": "Shipping address missing Pathao zone information..."
}
```
**Solution**: Ensure shipping address includes `pathao_city_id`, `pathao_zone_id`, and `pathao_area_id`.

3. **Authentication failed**:
```json
{
  "error": "Pathao authentication failed: 401 Unauthorized"
}
```
**Solution**: Verify credentials and refresh token are valid.

### Retry Logic

- Token authentication: Automatic retry with fresh token
- API failures: Implement exponential backoff in client code
- Webhook failures: Pathao retries up to 3 times

## Webhook Setup

1. **Configure in Pathao Dashboard**:
   - Webhook URL: `https://yourdomain.com/api/webhooks/pathao`
   - Events: All order status updates

2. **Security** (TODO):
   - Add webhook signature verification
   - Use HTTPS only
   - Validate payload structure

## Testing

### Sandbox Mode

Use `pathaoMode = "sandbox"` for testing:
- Base URL: `https://hermes-api.p-stageenv.xyz`
- Test credentials from Pathao sandbox
- No real shipments created

### Production Mode

Use `pathaoMode = "production"` for live shipments:
- Base URL: `https://api-hermes.pathao.com`
- Real shipments created
- Actual delivery charges apply

## Performance Considerations

1. **Token Caching**: Tokens cached for 55 minutes to minimize API calls
2. **Singleton Pattern**: One service instance per organization (reuses connections)
3. **Lazy Loading**: Service instances created only when needed

## Monitoring

Monitor these metrics:
- Authentication success rate
- Consignment creation success rate
- Webhook delivery rate (target: >95%)
- Average delivery time
- Failed delivery rate (target: <5%)

## Future Enhancements

- [ ] Bulk consignment creation (CSV import)
- [ ] Automated pickup request scheduling
- [ ] COD reconciliation dashboard
- [ ] Address validation with zone auto-complete
- [ ] Email notifications for status updates
- [ ] Webhook signature verification
- [ ] Retry logic for failed webhooks
- [ ] Delivery performance analytics
- [ ] Multi-courier fallback support

## API Documentation

Full Pathao API documentation: https://pathao.com/courier-api-docs

## Support

For issues or questions:
- Pathao Support: support@pathao.com
- Technical Support: https://pathao.com/developer-support

---

**Implementation Date**: December 11, 2024  
**Version**: 1.0.0  
**Status**: Phase 1 Complete (Core functionality implemented)
