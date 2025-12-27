# Complete Facebook App Configuration Guide

## 🎯 Purpose
This guide provides **step-by-step instructions** for configuring your Facebook App (ID: `897721499580400`) to work with `codestormhub.live` domain for OAuth integration.

## ⚠️ Critical Error You're Experiencing

**Error Code**: `1349048`  
**Error Message**: "Can't load URL: The domain of this URL isn't included in the app's domains."

**Root Cause**: The domain `codestormhub.live` is not added to your Facebook App's allowed domains list.

---

## 📋 Prerequisites

Before starting, ensure you have:
- ✅ Facebook App created (App ID: 897721499580400)
- ✅ Admin or Developer role on the Facebook App
- ✅ Access to Facebook Developer Dashboard
- ✅ Production domain: `codestormhub.live`
- ✅ Environment variables set correctly

---

## 🚀 Step-by-Step Configuration

### Step 1: Access Facebook App Dashboard

1. **Go to Facebook Developers Console**:
   ```
   https://developers.facebook.com/apps/897721499580400
   ```

2. **Login** with your Facebook account that has admin/developer access

3. **Select your app** from the dashboard if not already selected

### Step 2: Configure App Domains (CRITICAL)

This is the **main fix** for error 1349048.

1. **Navigate to**: Settings → Basic (left sidebar)

2. **Scroll down** to find **"App Domains"** field

3. **Add your domain** (without protocol or www):
   ```
   codestormhub.live
   ```
   
   ⚠️ **Important Format Rules**:
   - ❌ DON'T include: `https://`, `http://`, or `www.`
   - ✅ DO use: Just the base domain: `codestormhub.live`
   - 📝 Each domain on a new line if you have multiple

4. **Click "Add Domain"** button

5. **Example of correct entry**:
   ```
   App Domains:
   ┌─────────────────────┐
   │ codestormhub.live   │
   │                     │
   └─────────────────────┘
   ```

### Step 3: Configure Valid OAuth Redirect URIs

1. **Still in**: Settings → Basic

2. **Scroll down** to find **"Valid OAuth Redirect URIs"** field
   - This might be under "Client OAuth Settings" section
   - Click "Add Platform" if you don't see it, select "Website"

3. **Add your callback URL** (full HTTPS URL):
   ```
   https://www.codestormhub.live/api/facebook/auth/callback
   ```
   
   ⚠️ **Important Format Rules**:
   - ✅ Include full URL with `https://`
   - ✅ Include subdomain if you use `www.`
   - ✅ Include the complete path `/api/facebook/auth/callback`
   - 🔐 Must be HTTPS in production (HTTP only allowed for localhost)

4. **Add localhost for development** (optional but recommended):
   ```
   http://localhost:3000/api/facebook/auth/callback
   ```

5. **Example of correct entries**:
   ```
   Valid OAuth Redirect URIs:
   ┌──────────────────────────────────────────────────────────┐
   │ https://www.codestormhub.live/api/facebook/auth/callback│
   │ http://localhost:3000/api/facebook/auth/callback        │
   └──────────────────────────────────────────────────────────┘
   ```

### Step 4: Configure Site URL (Optional but Recommended)

1. **Still in**: Settings → Basic

2. **Scroll down** to find **"Website" platform**
   - If not added, click "Add Platform" → "Website"

3. **Add Site URL**:
   ```
   https://www.codestormhub.live
   ```

4. **Privacy Policy URL** (if required):
   ```
   https://www.codestormhub.live/privacy
   ```

### Step 5: Client OAuth Settings

1. **Navigate to**: Settings → Basic → Client OAuth Settings

2. **Ensure these are ENABLED**:
   - ☑️ Client OAuth Login
   - ☑️ Web OAuth Login
   - ☑️ Enforce HTTPS

3. **Allowed Domains for JavaScript SDK** (if using):
   ```
   codestormhub.live
   www.codestormhub.live
   ```

### Step 6: Save Changes

1. **Scroll to bottom** of the page

2. **Click "Save Changes"** button

3. **Wait for confirmation** message

4. **Changes take effect**: Immediately to 10 minutes maximum

### Step 7: Verify App Mode

1. **Check top-right corner** of dashboard

2. **Current mode indicator**:
   - 🟢 **Live Mode**: Available to all users (required for production)
   - 🟡 **Development Mode**: Only role users (for testing)

3. **To switch to Live Mode**:
   - Complete all required fields
   - Add Privacy Policy URL
   - Add Terms of Service URL (if applicable)
   - Toggle the switch in top-right corner

⚠️ **Note**: If in Development Mode, only users with roles (Admin, Developer, Tester) on your app can use OAuth.

---

## 🔍 Verification Checklist

After configuration, verify these settings:

### In Facebook App Dashboard:

- [ ] **App Domains** contains: `codestormhub.live`
- [ ] **Valid OAuth Redirect URIs** contains: `https://www.codestormhub.live/api/facebook/auth/callback`
- [ ] **Site URL** contains: `https://www.codestormhub.live`
- [ ] **Client OAuth Login** is ENABLED
- [ ] **Web OAuth Login** is ENABLED
- [ ] **App Mode** is set appropriately (Live for production, Development for testing)
- [ ] Changes saved successfully

### In Your Application:

- [ ] Environment variable `NEXT_PUBLIC_APP_URL="https://www.codestormhub.live"` is set
- [ ] Environment variable `FACEBOOK_APP_ID="897721499580400"` is set
- [ ] Environment variable `FACEBOOK_APP_SECRET` is set
- [ ] Application redeployed after env changes

### Testing:

- [ ] Navigate to: `https://www.codestormhub.live/dashboard/integrations`
- [ ] Click "Connect Facebook Page"
- [ ] OAuth URL shows correct redirect_uri: `https://www.codestormhub.live/...`
- [ ] OAuth dialog loads without domain error
- [ ] Can grant permissions and complete OAuth flow

---

## 🎨 Visual Reference

### Facebook App Dashboard Layout

```
┌─────────────────────────────────────────────────────────┐
│ Facebook App Dashboard - Settings → Basic                │
├─────────────────────────────────────────────────────────┤
│                                                           │
│ App ID: 897721499580400                                  │
│ App Secret: [Show] [Hidden]                              │
│                                                           │
│ Display Name: Your App Name                              │
│                                                           │
│ App Domains:                                              │
│ ┌──────────────────────┐                                 │
│ │ codestormhub.live    │  ← MUST BE HERE                │
│ └──────────────────────┘                                 │
│                                                           │
│ Privacy Policy URL:                                       │
│ https://www.codestormhub.live/privacy                    │
│                                                           │
│ Terms of Service URL:                                     │
│ https://www.codestormhub.live/terms                      │
│                                                           │
│ ──────────────────────────────────────────────           │
│                                                           │
│ Client OAuth Settings                                     │
│                                                           │
│ ☑ Client OAuth Login                                     │
│ ☑ Web OAuth Login                                        │
│ ☑ Enforce HTTPS                                          │
│                                                           │
│ Valid OAuth Redirect URIs:                                │
│ ┌──────────────────────────────────────────────────┐     │
│ │ https://www.codestormhub.live/api/facebook/...  │     │
│ │ http://localhost:3000/api/facebook/...          │     │
│ └──────────────────────────────────────────────────┘     │
│                                                           │
│ Allowed Domains for the JavaScript SDK:                  │
│ ┌──────────────────────┐                                 │
│ │ codestormhub.live    │                                 │
│ │ www.codestormhub.live│                                 │
│ └──────────────────────┘                                 │
│                                                           │
│                         [Save Changes]                    │
└─────────────────────────────────────────────────────────┘
```

---

## 🐛 Troubleshooting

### Issue 1: Still Getting Domain Error After Adding Domain

**Possible Causes**:
1. Domain format incorrect (included `https://` or `www.`)
2. Changes not saved
3. Caching (wait 5-10 minutes)
4. Wrong app selected

**Solutions**:
1. **Double-check domain format**:
   - Must be: `codestormhub.live`
   - NOT: `https://codestormhub.live` or `www.codestormhub.live`

2. **Verify saved**:
   - Refresh Facebook App Dashboard
   - Check if domain still appears in App Domains field

3. **Clear cache**:
   - Wait 10 minutes
   - Clear browser cache
   - Try incognito mode

4. **Verify correct app**:
   - Check App ID in URL: `apps/897721499580400`
   - Check App ID in code matches dashboard

### Issue 2: "This app is in development mode"

**Cause**: App not switched to Live Mode

**Solution**:
1. Complete required fields (Privacy Policy, etc.)
2. Switch toggle in top-right to "Live"
3. OR add testers: Dashboard → Roles → Testers

### Issue 3: "Redirect URI Mismatch"

**Cause**: OAuth Redirect URI not exactly matching

**Solution**:
1. Check for exact match including:
   - Protocol (`https://` vs `http://`)
   - Subdomain (`www.` vs none)
   - Path (`/api/facebook/auth/callback`)
   - No trailing slash

2. Both must match:
   - Facebook App setting: `https://www.codestormhub.live/api/facebook/auth/callback`
   - Code generates: `https://www.codestormhub.live/api/facebook/auth/callback`

### Issue 4: Environment Variable Not Working

**Cause**: `NEXT_PUBLIC_APP_URL` not set on deployment platform

**Solution - Vercel**:
```bash
vercel env add NEXT_PUBLIC_APP_URL
# Enter: https://www.codestormhub.live
vercel --prod  # Redeploy
```

**Solution - Other platforms**:
1. Add environment variable in platform dashboard
2. Ensure it's a **build-time variable** (not runtime only)
3. Redeploy application

### Issue 5: "Invalid OAuth state"

**Cause**: OAuth state mismatch or expired

**Solution**:
1. Clear browser cookies for your domain
2. Start OAuth flow again from beginning
3. Check database: Ensure `oauthState` is stored before redirecting

---

## 📊 Quick Reference Table

| Setting | Location | Value | Format |
|---------|----------|-------|--------|
| **App Domains** | Settings → Basic | `codestormhub.live` | Domain only, no protocol |
| **OAuth Redirect URI** | Settings → Basic → Client OAuth | `https://www.codestormhub.live/api/facebook/auth/callback` | Full HTTPS URL |
| **Site URL** | Settings → Basic → Website | `https://www.codestormhub.live` | Full HTTPS URL |
| **Client OAuth Login** | Settings → Basic | ☑ Enabled | Toggle |
| **Web OAuth Login** | Settings → Basic | ☑ Enabled | Toggle |
| **App Mode** | Top-right toggle | Live (production) / Development (testing) | Toggle |

---

## 🔐 Security Best Practices

### 1. Environment Variables
```bash
# Production - NEVER commit these to git
FACEBOOK_APP_ID="897721499580400"
FACEBOOK_APP_SECRET="your_secret_here"  # Keep secret!
NEXT_PUBLIC_APP_URL="https://www.codestormhub.live"
FACEBOOK_ACCESS_LEVEL="STANDARD"  # or "ADVANCED"
```

### 2. HTTPS Requirements
- ✅ **Production**: MUST use HTTPS
- ✅ **Development**: Can use HTTP for localhost only
- ❌ **Never**: HTTP in production

### 3. App Secret Protection
- Store in environment variables only
- Never expose in client-side code
- Never commit to version control
- Rotate if compromised

### 4. OAuth State Validation
- Always verify `state` parameter in callback
- Use random, unique state per request
- Store in database for verification
- Clear after successful OAuth

---

## 📝 Testing Procedure

### Local Testing (Development)

1. **Set environment**:
   ```bash
   NEXT_PUBLIC_APP_URL="http://localhost:3000"
   FACEBOOK_ACCESS_LEVEL="STANDARD"
   ```

2. **Add localhost to Facebook App**:
   - OAuth Redirect URI: `http://localhost:3000/api/facebook/auth/callback`

3. **Run application**:
   ```bash
   npm run dev
   ```

4. **Test OAuth**:
   - Go to: `http://localhost:3000/dashboard/integrations`
   - Click "Connect Facebook Page"
   - Verify OAuth works locally

### Production Testing

1. **Set environment on deployment platform**:
   ```bash
   NEXT_PUBLIC_APP_URL="https://www.codestormhub.live"
   FACEBOOK_ACCESS_LEVEL="STANDARD"  # Start with Standard
   ```

2. **Deploy application**

3. **Verify configuration**:
   - Check deployment logs for correct env vars
   - Verify OAuth URL in network tab

4. **Test OAuth flow**:
   - Go to: `https://www.codestormhub.live/dashboard/integrations`
   - Click "Connect Facebook Page"
   - Verify OAuth dialog opens
   - Complete authorization
   - Verify successful connection

### Production Testing Checklist

- [ ] Domain added to Facebook App Domains
- [ ] OAuth Redirect URI added
- [ ] Environment variables set on deployment platform
- [ ] Application redeployed
- [ ] OAuth URL shows correct domain (not localhost)
- [ ] Facebook OAuth dialog loads without errors
- [ ] Can complete authorization
- [ ] Redirect back to application works
- [ ] Integration saved to database
- [ ] Success message displayed

---

## 🚨 Common Mistakes to Avoid

| ❌ Wrong | ✅ Correct | Explanation |
|---------|----------|-------------|
| `https://codestormhub.live` | `codestormhub.live` | App Domains should not include protocol |
| `www.codestormhub.live` | `codestormhub.live` | App Domains should be base domain |
| `codestormhub.live/api/...` | `https://www.codestormhub.live/api/...` | OAuth Redirect URIs need full URL |
| `http://www.codestormhub.live/...` | `https://www.codestormhub.live/...` | Production must use HTTPS |
| Not saving changes | Click "Save Changes" | Changes don't apply until saved |
| Testing immediately | Wait 5-10 minutes | Allow time for propagation |

---

## 📚 Additional Resources

### Official Documentation
- **Facebook Login**: https://developers.facebook.com/docs/facebook-login/
- **OAuth Settings**: https://developers.facebook.com/docs/facebook-login/security/#appsecret
- **App Domains**: https://developers.facebook.com/docs/facebook-login/web#domain
- **Error Codes**: https://developers.facebook.com/docs/graph-api/guides/error-handling/

### StormCom Documentation
- **OAuth Setup Guide**: `docs/FACEBOOK_OAUTH_SETUP.md`
- **Quick Fix Guide**: `FACEBOOK_OAUTH_FIX.md`
- **Environment Setup**: `.env.example`

### Support
- **Facebook Developer Community**: https://developers.facebook.com/community/
- **Stack Overflow**: Tag `facebook-graph-api`
- **Graph API Explorer**: https://developers.facebook.com/tools/explorer/

---

## ✅ Success Criteria

You'll know configuration is correct when:

1. ✅ OAuth URL generates with correct domain: `https://www.codestormhub.live/...`
2. ✅ Facebook OAuth dialog loads without domain error
3. ✅ Can see permissions request screen
4. ✅ Can click "Continue" / "Allow"
5. ✅ Redirects back to your application
6. ✅ No error parameters in callback URL
7. ✅ Integration saved successfully
8. ✅ Can see connected Page in dashboard

---

## 🎯 Next Steps After Configuration

Once Facebook OAuth is working:

1. **Test with team members** (if in Development Mode)
2. **Complete Business Verification** (for production)
3. **Request Advanced Access** (for all users)
4. **Switch to Advanced scopes** (for commerce features)
5. **Monitor token expiration** (refresh every 60 days)
6. **Set up webhooks** (for real-time order updates)

---

## 📞 Need Help?

If you're still experiencing issues after following this guide:

1. **Check logs**:
   - Application logs: Look for `[Facebook OAuth]` prefix
   - Browser console: Network tab for failed requests
   - Facebook App Dashboard: App Events for errors

2. **Verify configuration**:
   - Run through checklist again
   - Take screenshots of settings
   - Compare with examples in this guide

3. **Common issues**:
   - Domain format incorrect
   - Changes not saved
   - App in wrong mode
   - Environment variables not set
   - Cache needs clearing

4. **Get support**:
   - Facebook Developer Community
   - Review official documentation
   - Check application logs for specific error messages

---

**Last Updated**: December 27, 2025  
**App ID**: 897721499580400  
**Production Domain**: codestormhub.live  
**Documentation Version**: 1.0
