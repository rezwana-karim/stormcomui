# Facebook Shop Integration Setup Guide

## Problem: Localhost URLs Don't Work with Facebook

Facebook's Catalog API requires:
- ✅ **HTTPS URLs only** (not HTTP)
- ✅ **Publicly accessible URLs** (not localhost)
- ✅ **Valid, accessible image URLs**

When using `localhost:3000`, you'll get this error:
```
Failed to sync product: {
  message: 'Invalid parameter',
  type: 'OAuthException',
  code: 100,
  subcode: 1803071  ← This means "URLs don't meet minimum requirements"
}
```

## Solution: Use ngrok for Local Development

### Option 1: ngrok (Recommended for Development)

1. **Install ngrok**
   ```bash
   # Download from https://ngrok.com/download
   # Or use chocolatey (Windows)
   choco install ngrok
   
   # Or use npm
   npm install -g ngrok
   ```

2. **Start ngrok tunnel**
   ```bash
   # In a new terminal, run:
   ngrok http 3000
   ```
   
   You'll see output like:
   ```
   Forwarding   https://abc123.ngrok.io -> http://localhost:3000
   ```

3. **Update environment variables**
   
   In `.env.local`, update `NEXTAUTH_URL`:
   ```env
   NEXTAUTH_URL="https://abc123.ngrok.io"
   ```
   
   **IMPORTANT**: 
   - ⚠️ ngrok URLs change every time you restart (free tier)
   - ⚠️ You must update `.env.local` with the new URL each time
   - ⚠️ Restart your dev server after changing NEXTAUTH_URL

4. **Restart dev server**
   ```bash
   # Stop current dev server (Ctrl+C)
   npm run dev
   ```

5. **Test product sync**
   - Go to https://abc123.ngrok.io/dashboard/integrations/facebook
   - Click "Sync Now"
   - Products should now sync successfully! ✅

### Option 2: ngrok Pro (Persistent URLs)

If you have ngrok Pro, you can use a fixed domain:
```bash
ngrok http 3000 --domain=your-subdomain.ngrok.io
```

Then in `.env.local`:
```env
NEXTAUTH_URL="https://your-subdomain.ngrok.io"
```

### Option 3: Deploy to Staging Server

For production-like testing:

1. Deploy to Vercel/Netlify/Railway with HTTPS
2. Update `.env` on the server with the real URL
3. Test Facebook integration there

## Verification

After setup, check the logs for:
```
[ProductSync] Product data: {
  "url": "https://abc123.ngrok.io/products/...",  ← Should be HTTPS
  "image_url": "https://via.placeholder.com/..."  ← Should be HTTPS
}
```

## Current Behavior (Development Mode)

When `NEXTAUTH_URL` contains "localhost", the code:
- ✅ Replaces product URLs with `https://example.com/products/...`
- ✅ Uses `https://via.placeholder.com/800x800.png` for images
- ⚠️ Shows warning: "Using localhost URLs. Facebook requires publicly accessible HTTPS URLs."

**This allows the sync to proceed without errors**, but Facebook users won't be able to visit the product pages or see real images. Use ngrok for full functionality!

## Troubleshooting

### Error: "Invalid parameter" (subcode 1803071)
- ✅ Make sure NEXTAUTH_URL uses HTTPS
- ✅ Verify URL is publicly accessible (test in browser)
- ✅ Check that ngrok tunnel is running

### Error: "OAuthException" (code 190)
- ❌ Access token expired
- ❌ Page token invalid
- **Solution**: Reconnect your Facebook Page in the integration settings

### Products sync but images missing
- ❌ Image URLs are not publicly accessible
- **Solution**: 
  1. Upload product images to a CDN (Cloudinary, AWS S3, etc.)
  2. Or use ngrok to make local images accessible

## Production Deployment

For production:
1. Deploy to a server with HTTPS (Vercel, Netlify, etc.)
2. Set `NEXTAUTH_URL` to your production domain
3. Upload real product images to a CDN
4. Remove placeholder.com image URLs

---

**Need help?** Check Facebook's error codes: https://developers.facebook.com/docs/graph-api/using-graph-api/error-handling/
