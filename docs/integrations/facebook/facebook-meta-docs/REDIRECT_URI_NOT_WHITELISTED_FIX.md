# Facebook OAuth Redirect URI Not Whitelisted - Fix Guide

## Issue Summary

**Error Message:** "URL blocked: This redirect failed because the redirect URI is not white-listed in the app's client OAuth settings."

**Root Cause:** The redirect URI `http://localhost:3000/api/integrations/facebook/oauth/callback` is not configured in the Facebook App's Valid OAuth Redirect URIs list.

**Impact:** OAuth flow cannot proceed - Facebook blocks the redirect before user authorization.

---

## Quick Fix (5 minutes)

### Step 1: Access Facebook App Settings

1. Go to [Facebook Developers](https://developers.facebook.com/)
2. Click on **"My Apps"** in the top right
3. Select your app: **StormComUI** (App ID: `897721499580400`)

### Step 2: Navigate to Facebook Login Settings

1. In the left sidebar, find **"Products"** section
2. Click on **"Facebook Login"** (if not added, add it first via "+ Add Product")
3. Click on **"Settings"** under Facebook Login

### Step 3: Add Redirect URI

1. Find the **"Valid OAuth Redirect URIs"** field
2. Add the following URI on a new line:
   ```
   http://localhost:3000/api/integrations/facebook/oauth/callback
   ```
3. If you plan to deploy to production, also add:
   ```
   https://yourdomain.com/api/integrations/facebook/oauth/callback
   ```
4. Click **"Save Changes"** button at the bottom

### Step 4: Verify OAuth Settings

Ensure the following settings are **ENABLED**:

- ✅ **Client OAuth Login**: ON
- ✅ **Web OAuth Login**: ON
- ✅ **Use Strict Mode for Redirect URIs**: ON (recommended)
- ✅ **Enforce HTTPS**: OFF (for localhost development)

---

## Detailed Configuration Checklist

### Facebook Login Product Settings

| Setting | Value | Notes |
|---------|-------|-------|
| **Valid OAuth Redirect URIs** | `http://localhost:3000/api/integrations/facebook/oauth/callback` | Development |
| **Valid OAuth Redirect URIs** | `https://yourdomain.com/api/integrations/facebook/oauth/callback` | Production |
| **Client OAuth Login** | ON | Required for OAuth flow |
| **Web OAuth Login** | ON | Required for web apps |
| **Use Strict Mode for Redirect URIs** | ON | Security best practice |
| **Enforce HTTPS** | OFF | Allow HTTP for localhost |

### App Domains Configuration

1. Go to **Settings > Basic** in your Facebook App
2. Under **App Domains**, add:
   - `localhost` (for development)
   - `yourdomain.com` (for production)
3. Save changes

---

## Testing the Fix

After configuring the redirect URI:

1. **Wait 1-2 minutes** for Facebook's cache to update
2. In StormCom, navigate to **Dashboard > Integrations > Facebook**
3. Click **"Connect Facebook Page"**
4. You should now see the Facebook authorization page (not the "URL blocked" error)
5. Log in with your Facebook account (Administrator role)
6. Select the page to connect (e.g., "CodeStorm Hub")
7. Grant the requested permissions
8. You should be redirected back to StormCom with a success message

---

## Common Issues After Fix

### Issue: Still seeing "URL blocked" error

**Causes:**
1. Facebook's cache hasn't updated yet (wait 2-5 minutes)
2. Redirect URI has typo or extra spaces
3. Changes weren't saved properly

**Solution:**
- Clear browser cache and try again
- Double-check the URI matches exactly: `http://localhost:3000/api/integrations/facebook/oauth/callback`
- Verify "Save Changes" was clicked in Facebook App settings

### Issue: HTTPS error on localhost

**Cause:** "Enforce HTTPS" is enabled

**Solution:**
- In Facebook Login Settings, set **"Enforce HTTPS"** to OFF
- This allows HTTP for localhost development
- Re-enable for production deployment

### Issue: Authorization page shows but returns error

**Possible Causes:**
1. **Development Mode restriction** (only Admin/Developer/Tester can authorize)
2. **Missing permissions** (some scopes may require app review)
3. **Token exchange failure** (check server logs)

**Solution:**
- Check server terminal for error logs
- Verify your Facebook account has Administrator role on the app
- See [OAUTH_DEVELOPMENT_MODE_TROUBLESHOOTING.md](./OAUTH_DEVELOPMENT_MODE_TROUBLESHOOTING.md) for Development mode issues

---

## Production Deployment Checklist

Before going live:

- [ ] Add production redirect URI: `https://yourdomain.com/api/integrations/facebook/oauth/callback`
- [ ] Add production domain to "App Domains"
- [ ] Enable "Enforce HTTPS" in Facebook Login Settings
- [ ] Update `NEXTAUTH_URL` environment variable to production URL
- [ ] Test OAuth flow on production environment
- [ ] Submit app for review if using advanced permissions
- [ ] Switch app from Development Mode to Live Mode (after review approval)

---

## Environment Variables

Ensure your `.env.local` has the correct configuration:

```env
FACEBOOK_APP_ID=897721499580400
FACEBOOK_APP_SECRET=your_app_secret_here
NEXTAUTH_URL=http://localhost:3000  # Development
# NEXTAUTH_URL=https://yourdomain.com  # Production
```

---

## Related Documentation

- [Facebook Login - Getting Started](https://developers.facebook.com/docs/facebook-login/web)
- [OAuth Redirect URIs](https://developers.facebook.com/docs/facebook-login/security#redirect-uris)
- [OAUTH_DEVELOPMENT_MODE_TROUBLESHOOTING.md](./OAUTH_DEVELOPMENT_MODE_TROUBLESHOOTING.md) - Development mode issues
- [ERROR_100_FIX_COMPLETE.md](./ERROR_100_FIX_COMPLETE.md) - API Error #100 (deprecated 'perms' field)

---

## Browser Test Results

**Test Date:** January 17, 2026  
**Environment:** Development (localhost:3000)  
**App ID:** 897721499580400  
**User Role:** Administrator

**Error Screenshot:** `page-2026-01-17T23-03-57-090Z.png`

**Error Details:**
```
URL blocked: This redirect failed because the redirect URI is not white-listed 
in the app's client OAuth settings. Make sure that the client and web OAuth 
logins are on and add all your app domains as valid OAuth redirect URIs.
```

**OAuth Request URL:**
```
https://www.facebook.com/dialog/oauth?
  client_id=897721499580400
  &redirect_uri=http://localhost:3000/api/integrations/facebook/oauth/callback
  &state=c93c17d1c6ea79211aa5e3c101dc5d27eb2634d1acf7355ce301c888d91dbdaa
  &scope=pages_manage_metadata,pages_read_engagement,pages_show_list,pages_messaging,catalog_management,business_management
  &response_type=code
  &auth_type=rerequest
```

**Resolution:** Add redirect URI to Facebook App's Valid OAuth Redirect URIs list.

---

## Summary

The OAuth flow was blocked because the redirect URI `http://localhost:3000/api/integrations/facebook/oauth/callback` is not configured in your Facebook App settings. This is a mandatory configuration step that must be completed in the Facebook Developers portal before the OAuth flow can succeed.

**Action Required:** Follow the Quick Fix steps above to add the redirect URI to your Facebook App configuration.

Once configured, the OAuth flow will proceed normally and you'll be able to connect your Facebook Page to StormCom successfully.
