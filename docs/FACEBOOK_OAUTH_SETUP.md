# Facebook OAuth Setup Guide

## Overview

This guide explains how to configure Facebook OAuth for the StormCom Facebook Shop integration, covering both **Standard Access** (development/testing) and **Advanced Access** (production).

## Access Levels

### Standard Access (Development/Testing)
- ✅ **Works immediately** - No app review required
- ⚠️ **Limited to team members** - Only users with Role on your app (admin, developer, tester)
- ⚠️ **Limited Pages** - Only Pages owned by Business Manager connected to your app
- 🎯 **Use case**: Development, testing, internal tools

### Advanced Access (Production)
- ❌ **Requires app review** - 3-7 days per permission
- ❌ **Requires business verification** - 1-3 weeks
- ✅ **Works with any user** - Public production deployment
- ✅ **Full functionality** - All commerce features available
- 🎯 **Use case**: Production deployment with external users

## Quick Start

### 1. Set Environment Variables

#### For Development/Testing (Standard Access)
```bash
# .env or .env.local
FACEBOOK_APP_ID="your_app_id"
FACEBOOK_APP_SECRET="your_app_secret"
FACEBOOK_ACCESS_LEVEL="STANDARD"
NEXT_PUBLIC_APP_URL="http://localhost:3000"  # or your dev URL
```

#### For Production (Advanced Access)
```bash
# Production environment variables
FACEBOOK_APP_ID="your_app_id"
FACEBOOK_APP_SECRET="your_app_secret"
FACEBOOK_ACCESS_LEVEL="ADVANCED"
NEXT_PUBLIC_APP_URL="https://www.codestormhub.live"  # your production domain
```

### 2. Configure Facebook App

#### Standard Access Setup (Immediate)
1. Go to [Facebook Developers](https://developers.facebook.com/)
2. Select your app
3. Go to **App Roles** → Add team members as **Developers** or **Testers**
4. Go to **Settings** → **Basic** → Add redirect URI:
   ```
   http://localhost:3000/api/facebook/auth/callback
   ```
5. Team members can now test OAuth flow

#### Advanced Access Setup (For Production)
1. **Business Verification** (required first):
   - Go to **Settings** → **Business Verification**
   - Submit business documents
   - Wait 1-3 weeks for approval

2. **Request Advanced Access**:
   - Go to **App Review** → **Permissions and Features**
   - Request these permissions (one by one or batch):
     - `email`
     - `business_management` ⭐ (gateway permission - request first)
     - `catalog_management`
     - `commerce_account_read_orders`
     - `commerce_account_manage_orders`
     - `pages_show_list`
     - `pages_manage_metadata`
     - `pages_read_engagement`
     - `pages_messaging`
     - `instagram_business_basic`
     - `instagram_content_publish`

3. **For each permission**:
   - Provide detailed use case explanation
   - Show screencast of login flow
   - Explain data usage and privacy
   - Demonstrate permission usage
   - Mention dependencies (e.g., "business_management needed for catalog_management")

4. **Wait for approval**:
   - Standard permissions: 3-7 days
   - Commerce permissions: 2-4 weeks (stricter review)

5. **Add production redirect URI**:
   - Go to **Settings** → **Basic**
   - Add: `https://www.codestormhub.live/api/facebook/auth/callback`

## OAuth Scopes Explained

### Standard Access Scopes
```typescript
[
  'email',                      // User email
  'public_profile',             // User name, profile picture
  'pages_show_list',            // List Pages owned by user
  'pages_manage_metadata',      // Manage Page settings
  'pages_read_engagement',      // Read Page engagement metrics
]
```

**What you can do**:
- Connect Facebook Pages
- Read Page information
- Basic Page management
- Test OAuth flow

**Limitations**:
- Only works for app admins/developers/testers
- Cannot access external user Pages
- No commerce features

### Advanced Access Scopes
```typescript
[
  'email',                              // User email
  'business_management',                // Business Manager access (required for commerce)
  'catalog_management',                 // Manage product catalogs
  'commerce_account_read_orders',       // Read Facebook Shop orders
  'commerce_account_manage_orders',     // Update order status, fulfillment
  'pages_show_list',                    // List Pages
  'pages_manage_metadata',              // Page settings
  'pages_read_engagement',              // Page metrics
  'pages_messaging',                    // Messenger customer service
  'instagram_business_basic',           // Instagram Business account
  'instagram_content_publish',          // Publish to Instagram
]
```

**What you can do**:
- Full Facebook Shop integration
- Sync product catalogs
- Receive and manage orders
- Customer messaging via Messenger
- Instagram product tagging
- Works with any user

## Environment Variable Reference

### Required Variables

| Variable | Example | Description |
|----------|---------|-------------|
| `FACEBOOK_APP_ID` | `897721499580400` | Your Facebook App ID |
| `FACEBOOK_APP_SECRET` | `your_secret_here` | Your Facebook App Secret |
| `FACEBOOK_ACCESS_LEVEL` | `STANDARD` or `ADVANCED` | Controls which scopes to use |
| `NEXT_PUBLIC_APP_URL` | `https://www.codestormhub.live` | Your app's public URL |

### Optional Variables

| Variable | Example | Description |
|----------|---------|-------------|
| `FACEBOOK_WEBHOOK_VERIFY_TOKEN` | `stormcom_verify_2025` | Webhook verification token |
| `FACEBOOK_CLIENT_TOKEN` | `abc123...` | Facebook Client Token |
| `FACEBOOK_SYSTEM_USER_TOKEN` | `EAA...` | System User token for API calls |

## Deployment Checklist

### Development/Testing
- [ ] Set `FACEBOOK_ACCESS_LEVEL="STANDARD"`
- [ ] Add team members as app Developers/Testers
- [ ] Add localhost redirect URI to Facebook App
- [ ] Test OAuth with team member accounts
- [ ] Verify can connect Facebook Pages owned by Business Manager

### Staging
- [ ] Set `FACEBOOK_ACCESS_LEVEL="STANDARD"` or `"ADVANCED"`
- [ ] Add staging redirect URI to Facebook App
- [ ] Test with team accounts first
- [ ] If using Advanced: Verify scopes are approved

### Production
- [ ] ⚠️ **CRITICAL**: Set `NEXT_PUBLIC_APP_URL` correctly on deployment platform
- [ ] Set `FACEBOOK_ACCESS_LEVEL="ADVANCED"`
- [ ] Verify Business Verification is complete
- [ ] Verify all scopes have Advanced Access
- [ ] Add production redirect URI to Facebook App: `https://www.codestormhub.live/api/facebook/auth/callback`
- [ ] Test with non-team member account
- [ ] Monitor logs for scope errors

## Common Issues

### Issue: "Invalid Scopes" Error

**Symptoms**:
```
Invalid Scopes: email, commerce_account_read_orders, commerce_account_manage_orders
```

**Cause**: Your app only has Standard Access, but you're requesting Advanced Access scopes.

**Solutions**:
1. **Short-term (Testing)**:
   - Set `FACEBOOK_ACCESS_LEVEL="STANDARD"`
   - Test with team members only
   - Use basic Page connection features

2. **Long-term (Production)**:
   - Submit Business Verification
   - Request Advanced Access for each scope
   - Wait for approval (3-7 days per scope)
   - Set `FACEBOOK_ACCESS_LEVEL="ADVANCED"`

### Issue: Redirect URI showing localhost in production

**Symptoms**:
OAuth URL shows `localhost:3000` even in production deployment.

**Cause**: `NEXT_PUBLIC_APP_URL` not set on deployment platform.

**Solution**:
1. **Vercel**:
   ```bash
   vercel env add NEXT_PUBLIC_APP_URL
   # Enter: https://www.codestormhub.live
   ```

2. **Other platforms**:
   - Add environment variable in dashboard
   - Ensure it's set as build-time variable (not runtime only)
   - Redeploy after adding

3. **Verify**:
   ```bash
   # Check logs when OAuth initiates
   # Should see: [Facebook OAuth] Redirect URI: https://www.codestormhub.live/...
   ```

### Issue: "This content isn't available right now"

**Cause**: Facebook OAuth dialog can't load due to:
- Invalid App ID
- App in Development Mode with wrong user
- Redirect URI not whitelisted

**Solution**:
- Verify App ID is correct
- Check app is in "Live" mode or user has Role on app
- Ensure redirect URI is added to Facebook App settings

## Testing Guide

### Test with Standard Access
1. Add yourself as Developer/Tester in Facebook App
2. Set `FACEBOOK_ACCESS_LEVEL="STANDARD"`
3. Run locally: `npm run dev`
4. Go to: `http://localhost:3000/dashboard/integrations`
5. Click "Connect Facebook Page"
6. Should see Facebook OAuth dialog with limited scopes
7. Grant permissions
8. Should successfully connect Page you own via Business Manager

### Test with Advanced Access
1. Ensure Business Verification is complete
2. Ensure all scopes have Advanced Access
3. Set `FACEBOOK_ACCESS_LEVEL="ADVANCED"`
4. Test with non-team member account
5. Should see all scopes in OAuth dialog
6. Grant permissions
7. Should successfully connect any Page

## Facebook App Dashboard Reference

### Key Sections

1. **Settings → Basic**
   - App ID, App Secret
   - Valid OAuth Redirect URIs
   - App Domains

2. **App Review → Permissions and Features**
   - Request Advanced Access
   - Track approval status

3. **Settings → Business Verification**
   - Submit business documents
   - Track verification status

4. **Roles**
   - Add Developers, Testers, Admins
   - Manage team access

5. **Use Cases**
   - Select "Business"
   - Add use case details

## Resources

- [Facebook Access Levels](https://developers.facebook.com/docs/graph-api/overview/access-levels/)
- [Facebook Permissions Reference](https://developers.facebook.com/docs/permissions/)
- [Facebook Login for Business](https://developers.facebook.com/docs/facebook-login/guides/access-tokens/)
- [Instagram Platform API](https://developers.facebook.com/docs/instagram-platform/)
- [Messenger Platform](https://developers.facebook.com/docs/messenger-platform/)
- [Business Manager API](https://developers.facebook.com/docs/business-management-apis/)

## Timeline Expectations

| Phase | Duration | Action |
|-------|----------|--------|
| Standard Access | Immediate | Add team members, start testing |
| Business Verification | 1-3 weeks | Submit documents, wait for approval |
| Advanced Access Review | 3-7 days per scope | Submit use cases, wait for approval |
| Commerce Permissions | 2-4 weeks | Stricter review for commerce features |
| Production Ready | 4-6 weeks total | From start to full production |

## Next Steps

1. **Now**: Set up Standard Access, test with team
2. **Week 1**: Submit Business Verification
3. **Week 2-3**: Submit App Review for Advanced Access
4. **Week 4-6**: Testing and production launch

---

**Need Help?**
- Check [Facebook Developer Community](https://developers.facebook.com/community/)
- Review logs: `[Facebook OAuth]` prefix in console
- Test scopes: [Graph API Explorer](https://developers.facebook.com/tools/explorer/)
