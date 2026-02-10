# Pathao Integration Testing Guide

## Quick Navigation to Pathao Features

### 1. Access Pathao Shipping Settings
**URL**: `/dashboard/stores/[storeId]/shipping`

**Steps**:
1. Log in as Super Admin or Store Owner
   - Super Admin: `superadmin@example.com` / `SuperAdmin123!@#`
   - Store Owner: `owner@example.com` / `Test123!@#`

2. Navigate to: `http://localhost:3000/dashboard/stores/clqm1j4k00000l8dw8z8r8z8r/shipping`
   - Replace `clqm1j4k00000l8dw8z8r8z8r` with your store ID
   - For Demo Store, use: `clqm1j4k00000l8dw8z8r8z8r`

### 2. Access Pathao Shipments Management
**URL**: `/dashboard/stores/[storeId]/shipping/shipments`

**Steps**:
1. From shipping settings page, click "View Shipments" in the Quick Links card
2. Or directly navigate to: `http://localhost:3000/dashboard/stores/clqm1j4k00000l8dw8z8r8z8r/shipping/shipments`

---

## Test Scenarios

### Scenario 1: Configure Pathao Credentials
1. Go to shipping settings page
2. Enter credentials:
   - **Client ID**: `y5eVQGOdEP` (pre-configured)
   - **Client Secret**: `LzfKVBGJvCo0pwtAMk7N4zi68flleqzqSnQLyNo1` (pre-configured)
   - **Username**: Your Pathao merchant email
   - **Password**: Your Pathao merchant password
   - **Mode**: Sandbox or Production
3. Click "Test Connection"
4. If successful, select your Pathao store from dropdown
5. Toggle "Enable Pathao Shipping" ON
6. Click "Save Settings"

### Scenario 2: View and Manage Shipments
1. Go to shipments page
2. See dashboard with:
   - Total shipments count
   - Pending shipments (orders without Pathao shipping)
   - Shipped count
3. Use search bar to find specific orders
4. Filter by order status
5. Select orders and click "Create Shipments" for bulk creation

### Scenario 3: Create Single Shipment
1. From order details page, go to Pathao Shipment Panel
2. Select delivery city, zone, and area
3. Review order details
4. Click "Create Shipment"
5. View tracking number and status

### Scenario 4: Track Shipment
1. From shipments list, click on a shipped order
2. Click "Track" button
3. View tracking timeline with status updates

---

## Issues Found During Testing

### 1. Session/Authentication Issues
**Problem**: Redirecting to dashboard when trying to access protected routes directly
**Status**: Under investigation
**Workaround**: Navigate through the UI instead of direct URL access

### 2. API Fetch Errors
**Problem**: Console errors showing "Failed to fetch stores" and "Failed to fetch analytics"
**Locations**: 
- Store selector component
- Dashboard analytics
**Status**: Needs debugging
**Possible Causes**:
- API routes not responding
- Authentication token issues
- CORS or network configuration

### 3. Store Navigation
**Problem**: Difficult to find the shipping page from main navigation
**Suggestion**: Add shipping link to store management menu

---

## Complete Order-to-Shipment Workflow

### Step 1: Create an Order
1. Go to storefront: `/store/demo-store`
2. Add products to cart
3. Complete checkout with shipping address

### Step 2: View Order in Dashboard
1. Go to Orders: `/dashboard/orders`
2. Click on the order
3. Verify order status is "PENDING" or "CONFIRMED"

### Step 3: Configure Pathao (One-time)
1. Go to: `/dashboard/stores/[storeId]/shipping`
2. Configure credentials
3. Test connection
4. Enable integration

### Step 4: Create Shipment
**Option A: From Order Details**
1. Open order details
2. Scroll to "Pathao Shipment Panel"
3. Select delivery location
4. Click "Create Shipment"

**Option B: Bulk from Shipments Page**
1. Go to: `/dashboard/stores/[storeId]/shipping/shipments`
2. Select multiple pending orders
3. Click "Create Shipments"
4. Confirm bulk creation

### Step 5: Track Shipment
1. From shipments page or order details
2. Click "Track" button
3. View real-time status updates

### Step 6: Update Order Status
- Order status automatically updates based on Pathao delivery status
- Possible statuses:
  - PENDING → PROCESSING → SHIPPED → DELIVERED
  - Or CANCELLED/RETURNED

---

## Files Created/Updated

### New Files
1. `src/app/dashboard/stores/[storeId]/shipping/shipments/page.tsx`
   - Shipments dashboard with stats
   
2. `src/app/dashboard/stores/[storeId]/shipping/shipments/shipments-client.tsx`
   - Client component for shipment management
   - Features: search, filter, bulk operations
   
3. `src/app/api/shipping/pathao/shipments/route.ts`
   - API endpoint for fetching orders with Pathao status

### Updated Files
1. `src/app/dashboard/stores/[storeId]/shipping/pathao-settings-form.tsx`
   - Added username/password fields
   - Added store selector dropdown
   - Added enable/disable toggle
   - Updated help section with pre-configured credentials
   
2. `src/app/dashboard/stores/[storeId]/shipping/page.tsx`
   - Updated to pass new fields to form component
   
3. `src/components/shipping/pathao-shipment-panel.tsx`
   - Fixed Order interface compatibility
   - Added helper functions for address/customer data

---

## Database Schema

### Store Model - Pathao Fields
```prisma
model Store {
  // ... other fields
  
  // Pathao Courier Integration
  pathaoClientId      String?    // API Client ID
  pathaoClientSecret  String?    // API Client Secret
  pathaoUsername      String?    // Merchant username/email
  pathaoPassword      String?    // Merchant password
  pathaoRefreshToken  String?    // OAuth refresh token
  pathaoAccessToken   String?    // Current access token
  pathaoTokenExpiry   DateTime?  // Token expiration time
  pathaoStoreId       Int?       // Selected Pathao store/warehouse ID
  pathaoStoreName     String?    // Pathao store name
  pathaoMode          String     @default("sandbox") // "sandbox" or "production"
  pathaoEnabled       Boolean    @default(false)     // Integration enabled
}
```

### Order Model - Pathao Fields
```prisma
model Order {
  // ... other fields
  
  // Pathao Shipment Tracking
  pathaoConsignmentId String?  // Pathao consignment ID
  pathaoTrackingCode  String?  // Tracking code for customer
  pathaoStatus        String?  // Current delivery status
  pathaoCityId        Int?     // Delivery city ID
  pathaoZoneId        Int?     // Delivery zone ID
  pathaoAreaId        Int?     // Delivery area ID
}
```

---

## API Endpoints

### Configuration
- `POST /api/admin/stores/[storeId]/pathao/configure` - Save Pathao settings
- `POST /api/admin/stores/[storeId]/pathao/test` - Test connection and fetch stores

### Shipments
- `GET /api/shipping/pathao/shipments?storeId=...` - List orders with shipment status
- `POST /api/shipping/pathao/create` - Create new shipment
- `GET /api/shipping/pathao/track/[consignmentId]` - Track shipment

### Location Data
- `GET /api/shipping/pathao/cities` - Get all cities
- `GET /api/shipping/pathao/zones/[cityId]` - Get zones for city
- `GET /api/shipping/pathao/areas/[zoneId]` - Get areas for zone

### Pricing
- `POST /api/shipping/pathao/calculate-price` - Calculate shipping cost
- `GET /api/shipping/pathao/stores` - Get Pathao pickup stores

---

## Next Steps

1. **Fix API fetch errors** - Debug store selector and analytics API calls
2. **Test complete workflow** - Create test order and shipment end-to-end
3. **Add navigation links** - Make shipping page more discoverable
4. **Error handling** - Improve error messages and user feedback
5. **Webhook integration** - Implement Pathao webhook for status updates
6. **Documentation** - Add API documentation for all endpoints

---

## Quick Test Commands

```bash
# Start dev server
npm run dev

# Check database
npx prisma studio

# View logs
# Check terminal output for API errors

# Test API endpoints (using curl or Postman)
curl http://localhost:3000/api/shipping/pathao/cities

# Check build
npm run build
```

---

## Support & Troubleshooting

### Common Issues

**"Failed to fetch stores"**
- Check if server is running
- Check network tab in browser dev tools
- Verify API endpoint exists and returns data

**"Unauthorized access"**
- Verify user has OWNER, ADMIN, or STORE_ADMIN role
- Check session is valid
- Try logging out and back in

**"No stores found"**
- Ensure database has stores
- Run `npx prisma db seed` if needed
- Check store ownership/membership

**"Cannot find shipping page"**
- Navigate through: Dashboard → Stores → [Select Store] → Settings icon
- Or use direct URL with correct store ID

---

## Pre-configured Test Credentials

### Pathao API (Bangladesh Sandbox)
- **Client ID**: `y5eVQGOdEP`
- **Client Secret**: `LzfKVBGJvCo0pwtAMk7N4zi68flleqzqSnQLyNo1`
- **Base URL**: `https://courier-api-sandbox.pathao.com`

### StormCom App
- **Super Admin**: `superadmin@example.com` / `SuperAdmin123!@#`
- **Store Owner**: `owner@example.com` / `Test123!@#`
- **Demo Store ID**: `clqm1j4k00000l8dw8z8r8z8r`

---

## Browser Testing Checklist

- [ ] Login with Super Admin account
- [ ] Navigate to Demo Store shipping settings
- [ ] Enter Pathao credentials
- [ ] Test connection (should show stores)
- [ ] Select a Pathao store
- [ ] Enable integration
- [ ] Save settings
- [ ] Click "View Shipments" link
- [ ] Verify shipments page loads
- [ ] Check pending orders list
- [ ] Test search functionality
- [ ] Test filter dropdown
- [ ] Select an order
- [ ] Create shipment (test mode)
- [ ] View tracking information
- [ ] Check order status update

---

**Last Updated**: December 21, 2025
**Status**: Integration complete, testing in progress
**Version**: 1.0.0
