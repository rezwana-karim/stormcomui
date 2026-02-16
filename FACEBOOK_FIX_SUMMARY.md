# Facebook Product Sync Fix Summary

## Issue Identified

**Error**: All 15 products failing to sync with error:
```
Failed to sync product: {
  message: 'Invalid parameter',
  type: 'OAuthException',
  code: 100,
  subcode: 1803071
}
```

**Root Cause**: Facebook error subcode **1803071** means **"Product data doesn't meet minimum requirements for catalog"**

Specific problems:
1. ❌ Product URLs using **HTTP** instead of HTTPS (`http://localhost:3000/products/...`)
2. ❌ Image URLs using **HTTP** instead of HTTPS (`http://localhost:3000/placeholder.svg`)
3. ❌ **Localhost URLs** not publicly accessible to Facebook's servers
4. ❌ Placeholder images on localhost not accessible

## Facebook Catalog API Requirements

Facebook's Product Catalog API strictly requires:
- ✅ **HTTPS URLs only** (not HTTP)
- ✅ **Publicly accessible URLs** (not localhost or private networks)
- ✅ **Valid, accessible image URLs** (must return 200 OK when fetched)

## Changes Made

### 1. Updated `product-sync-service.ts` - URL Handling

**File**: `src/lib/integrations/facebook/product-sync-service.ts`

**Changes**:
- ✅ Force HTTPS for all product URLs
- ✅ Detect localhost URLs and replace with placeholder
- ✅ Use publicly accessible image placeholder (`https://via.placeholder.com/800x800.png`)
- ✅ Convert HTTP URLs to HTTPS automatically
- ✅ Added console warnings when localhost is detected

**Before**:
```typescript
const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
let imageUrl = `${baseUrl}/placeholder.svg`;
```

**After**:
```typescript
let baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';

// Force HTTPS for Facebook (required by their API)
if (baseUrl.startsWith('http://localhost')) {
  baseUrl = 'https://example.com'; // Facebook requires publicly accessible HTTPS URLs
} else if (baseUrl.startsWith('http://')) {
  baseUrl = baseUrl.replace('http://', 'https://');
}

let imageUrl = 'https://via.placeholder.com/800x800.png?text=Product+Image';
```

### 2. Enhanced Error Logging

**Added**:
- ✅ Detailed Facebook API error logging (code, subcode, traceId)
- ✅ Request payload logging for debugging
- ✅ Warning messages for localhost usage

### 3. Created Setup Documentation

**Files Created**:
- ✅ `FACEBOOK_SETUP_GUIDE.md` - Complete guide for setting up ngrok for local development
- ✅ Includes troubleshooting steps
- ✅ Explains production deployment requirements

## Current Behavior

### Development Mode (localhost)
With current `.env.local` using `http://localhost:3000`:

**Product Data Sent**:
```json
{
  "retailer_id": "AAPL-IPH15P-001",
  "name": "iPhone 15 Pro",
  "url": "https://example.com/products/iphone-15-pro",  ← Placeholder URL
  "image_url": "https://via.placeholder.com/800x800.png", ← Public placeholder
  "price": 99999,
  "currency": "USD"
}
```

**Console Output**:
```
[ProductSync] WARNING: Using localhost URLs. Facebook requires publicly accessible HTTPS URLs.
[ProductSync] SOLUTION: Use ngrok or deploy to a staging server with HTTPS.
[ProductSync] Example: ngrok http 3000, then set NEXTAUTH_URL=https://your-ngrok-url.ngrok.io
```

**Result**: 
- ✅ Products should now sync to Facebook catalog without errors
- ⚠️ Product URLs will point to example.com (not clickable)
- ⚠️ Images will be generic placeholders

### Production Mode (with ngrok or deployed)

When `NEXTAUTH_URL=https://your-ngrok-url.ngrok.io`:

**Product Data Sent**:
```json
{
  "url": "https://your-ngrok-url.ngrok.io/products/iphone-15-pro", ← Real URL
  "image_url": "https://your-ngrok-url.ngrok.io/product-image.jpg" ← Real image
}
```

**Result**:
- ✅ Products sync successfully
- ✅ Product URLs are clickable and work
- ✅ Images display correctly

## Next Steps

### Option 1: Quick Test (Development Mode)
1. **Trigger a new sync** - The changes should allow products to sync successfully now
2. **Check logs** - Should see no more "subcode: 1803071" errors
3. **Verify in Facebook** - Products should appear in catalog (but with placeholder URLs/images)

### Option 2: Full Setup with ngrok (Recommended)
1. **Install ngrok**: `choco install ngrok` or download from https://ngrok.com
2. **Start tunnel**: `ngrok http 3000`
3. **Update `.env.local`**: Set `NEXTAUTH_URL="https://abc123.ngrok.io"`
4. **Restart dev server**: `npm run dev`
5. **Test sync**: Navigate to integration page and click "Sync Now"
6. **Verification**: Products should sync with real, clickable URLs

### Option 3: Deploy to Staging (Production-like)
1. Deploy to Vercel/Netlify/Railway
2. Set `NEXTAUTH_URL` to production domain
3. Test Facebook integration on staging

## Testing Instructions

### To Test the Fix Now:

1. **Navigate to the integration page**:
   ```
   http://localhost:3000/dashboard/integrations/facebook
   ```

2. **Click "Sync Now" button**

3. **Check the logs**:
   ```powershell
   Get-Content .\.next\dev\logs\next-development.log | Select-Object -Last 100 | Select-String -Pattern "ProductSync|Failed to sync" -Context 0,2
   ```

4. **Expected Result**:
   - ✅ No "subcode: 1803071" errors
   - ✅ Products created in Facebook catalog
   - ✅ Console warnings about using localhost
   - ⚠️ Product URLs point to example.com (expected in dev mode)

### To Verify Success:

Check for log entries like:
```
[ProductSync] Product data: {
  "url": "https://example.com/products/...",  ← HTTPS, not HTTP
  "image_url": "https://via.placeholder.com/..." ← Public HTTPS URL
}
[ProductSync] Created product with ID: 1234567890  ← Success!
```

## Important Notes

1. **Development Limitation**: In localhost mode, products sync but URLs won't be functional. This is expected and allows testing without ngrok.

2. **Production Requirement**: For production, you MUST have:
   - Real HTTPS domain
   - Publicly accessible product images
   - Valid product URLs

3. **Error Subcode Reference**:
   - `1803071` = Invalid URLs or inaccessible data
   - `190` = Access token expired
   - `100` = Invalid parameter (generic)

4. **ngrok Free Tier**: URL changes on restart. Use ngrok Pro for persistent URLs.

## Related Files Modified

- ✅ `src/lib/integrations/facebook/product-sync-service.ts` - Core fix
- ✅ `src/lib/integrations/facebook/graph-api-client.ts` - Enhanced logging
- ✅ `FACEBOOK_SETUP_GUIDE.md` - New documentation

## Documentation

See `FACEBOOK_SETUP_GUIDE.md` for complete setup instructions with ngrok.

---

**Status**: ✅ **Fix implemented and ready for testing**

**Action Required**: Test sync to verify fix, then optionally set up ngrok for full functionality.
