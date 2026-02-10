# Pathao Admin UI Configuration Guide

## Overview

The Pathao Admin UI provides a user-friendly interface for store owners and administrators to configure Pathao Courier integration directly from the dashboard. No database access or technical knowledge required.

## Access the Configuration Page

**URL Pattern**: `/dashboard/stores/[storeId]/shipping`

**Example**: `https://yourdomain.com/dashboard/stores/clx123abc456/shipping`

### Who Can Access

Only users with the following roles can access and modify Pathao settings:
- **OWNER** - Organization owner
- **ADMIN** - Organization administrator  
- **STORE_ADMIN** - Store-level administrator

## Configuration Steps

### 1. Navigate to Shipping Settings

1. Log in to your dashboard
2. Go to "Stores" from the sidebar
3. Select your store
4. Navigate to the "Shipping" or "Settings" section
5. Access the Pathao configuration page

### 2. Obtain Pathao API Credentials

Before configuring, you need to obtain credentials from Pathao:

1. **Sign up** at [pathao.com/courier](https://pathao.com/courier)
2. **Log in** to [Pathao Merchant Dashboard](https://merchant.pathao.com)
3. Navigate to **API Settings** or **Developer** section
4. Generate or copy your:
   - Client ID
   - Client Secret
   - Refresh Token
   - Store ID (pickup location)

### 3. Configure Settings

#### Environment Mode

Select the appropriate environment:

- **Sandbox (Testing)**: Use for development and testing
  - API Base URL: `https://hermes-api.p-stageenv.xyz`
  - No real shipments created
  - Free testing environment
  - Use test credentials from Pathao sandbox

- **Production (Live)**: Use for real business operations
  - API Base URL: `https://api-hermes.pathao.com`
  - Real shipments created
  - Actual delivery charges apply
  - Use production credentials

**⚠️ Important**: Always test with sandbox mode first before switching to production!

#### Enter API Credentials

1. **Client ID** (Required)
   - Your Pathao API client identifier
   - Example: `abc123def456`

2. **Client Secret** (Required)
   - Your secret key for authentication
   - Click the eye icon to show/hide
   - Kept encrypted in database

3. **Refresh Token** (Required)
   - Used to generate access tokens
   - Click the eye icon to show/hide
   - Never expires unless regenerated

4. **Pathao Store ID** (Required)
   - Your pickup location ID
   - Example: `123`
   - This is where Pathao will collect parcels from

### 4. Test Connection (Optional but Recommended)

Before saving, you can test the connection:

1. Fill in all required fields
2. Click **"Test Connection"** button
3. Wait for validation (2-5 seconds)
4. Success: You'll see "Connection successful!" with token details
5. Failure: Error message will show what went wrong

**Common Test Errors**:
- "Authentication failed" - Check credentials are correct
- "Could not retrieve organization ID" - System error, retry
- "Failed to save settings before testing" - Form validation error

### 5. Save Settings

1. Review all entered information
2. Click **"Save Settings"** button
3. Wait for confirmation toast
4. Settings are now active for your store

## Features

### Status Badge

Shows current configuration status:
- **Configured** (Green) - All credentials entered
- **Not Configured** (Gray) - Missing credentials

### Current Configuration Display

Shows masked version of your settings:
- Mode: Sandbox or Production
- Client ID: `••••••••1234` (last 4 chars visible)
- Store ID: Full ID visible

### Security Features

- **Password Fields**: Secrets hidden by default with toggle visibility
- **Masked Responses**: API responses mask sensitive data
- **Multi-Tenant Isolation**: Each store has separate credentials
- **Role-Based Access**: Only authorized users can view/modify

### Help Documentation

Built-in help section includes:
- Step-by-step setup instructions
- Links to Pathao merchant dashboard
- Link to Pathao API documentation
- Testing best practices

## API Integration

### Saving Settings

When you save settings, the system:

1. Validates all input fields (Client ID, Secret, Token, Store ID)
2. Checks user authorization (OWNER/ADMIN/STORE_ADMIN)
3. Updates Store table in database:
   ```sql
   UPDATE "Store" SET
     "pathaoClientId" = 'your_client_id',
     "pathaoClientSecret" = 'your_client_secret',
     "pathaoRefreshToken" = 'your_refresh_token',
     "pathaoStoreId" = 123,
     "pathaoMode" = 'sandbox'
   WHERE "id" = 'your_store_id';
   ```
4. Clears cached Pathao service instance (forces fresh auth on next use)
5. Returns success confirmation

### Testing Connection

When you test connection, the system:

1. Saves settings temporarily
2. Retrieves organization ID for the store
3. Calls Pathao OAuth endpoint to generate access token
4. Verifies token generation succeeded
5. Returns token length as confirmation
6. Does NOT create any shipments or orders

## Using Pathao After Configuration

Once configured, Pathao integration is automatically available for:

### 1. Order Fulfillment

When processing orders:
1. Go to Orders dashboard
2. Select an order for fulfillment
3. Choose "Create Pathao Shipment" action
4. System automatically:
   - Validates shipping address has Pathao zone IDs
   - Calculates order weight from items
   - Determines COD amount (if applicable)
   - Creates consignment via Pathao API
   - Stores tracking number in order
   - Updates order status to SHIPPED

### 2. Rate Calculation

During checkout:
1. Customer enters shipping address
2. System calls `/api/shipping/pathao/calculate-price`
3. Displays shipping cost and estimated delivery time
4. Customer sees: "Delivery by Pathao: ৳60 (1-2 days)"

### 3. Tracking

After shipment:
1. Customer receives tracking link: `/track/CONS123456`
2. Public tracking page shows:
   - Current delivery status
   - Delivery person details (when assigned)
   - Estimated delivery date
   - Order timeline with timestamps

### 4. Webhook Updates

Pathao sends automatic status updates:
- Pickup Requested → Order status: PROCESSING
- Pickup Successful → Order status: SHIPPED
- On The Way → Order status: IN_TRANSIT
- Delivered → Order status: DELIVERED

## Troubleshooting

### Issue: "Pathao credentials not configured"

**Solution**: 
- Ensure all 4 fields are filled in (Client ID, Secret, Token, Store ID)
- Click "Save Settings" before attempting to use Pathao
- Check you're using correct store ID

### Issue: "Authentication failed"

**Solution**:
- Verify credentials are correct (copy from Pathao dashboard)
- Check you're using the right environment (sandbox vs production)
- Ensure refresh token hasn't expired
- Try regenerating credentials in Pathao dashboard

### Issue: "Insufficient permissions"

**Solution**:
- Only OWNER, ADMIN, or STORE_ADMIN can configure Pathao
- Contact your organization owner to grant proper role
- Check you're logged in with correct account

### Issue: "Failed to create consignment"

**Solution**:
- Verify Pathao is configured (check status badge)
- Ensure shipping address has pathao_city_id, pathao_zone_id, pathao_area_id
- Check Pathao Store ID is valid pickup location
- Verify account has sufficient balance (production only)

## Security Best Practices

1. **Use Sandbox First**: Always test with sandbox before production
2. **Rotate Credentials**: Periodically regenerate API credentials
3. **Limit Access**: Only grant configuration access to trusted users
4. **Monitor Usage**: Check Pathao merchant dashboard for API usage
5. **Secure Tokens**: Never share credentials publicly or in code

## Support Resources

### Pathao Resources
- **Merchant Dashboard**: [merchant.pathao.com](https://merchant.pathao.com)
- **API Documentation**: [pathao.com/courier-api-docs](https://pathao.com/courier-api-docs)
- **Support Email**: support@pathao.com
- **Developer Support**: Via merchant dashboard chat

### StormCom Resources
- **Implementation Guide**: `docs/PATHAO_INTEGRATION_GUIDE.md`
- **Technical Summary**: `docs/PATHAO_IMPLEMENTATION_SUMMARY.md`
- **Database Schema**: `prisma/schema.prisma` (Store model)

## FAQ

**Q: Can I use different Pathao accounts for different stores?**  
A: Yes! Each store has its own separate Pathao configuration. Configure each store independently.

**Q: What happens if I switch from sandbox to production?**  
A: You need to update all credentials with production values. Sandbox credentials won't work in production mode.

**Q: How do I get Pathao Store ID (pickup location)?**  
A: Log in to Pathao merchant dashboard → Pickup Locations → Note the ID number for your primary location.

**Q: Can customers see my Pathao credentials?**  
A: No. Credentials are stored securely in the database and never exposed to customers or in API responses.

**Q: What if Pathao API is down?**  
A: Orders can still be processed manually. Webhook updates will retry automatically when API is back online.

**Q: How much does Pathao integration cost?**  
A: Pathao charges per delivery based on weight, zone, and delivery type. No additional fees for API integration. Check Pathao merchant dashboard for current rates.

---

**Last Updated**: December 20, 2024  
**Version**: 1.0.0  
**Status**: Production Ready
