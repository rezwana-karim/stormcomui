# Facebook OAuth Development Mode Troubleshooting

**Last Updated**: January 18, 2026  
**Issue**: OAuth redirect returns `error=missing_params` with no `code` parameter

---

## Problem: Silent Authorization Failure

### Symptoms

When attempting to connect Facebook integration, the OAuth flow completes but redirects back to:

```
http://localhost:3000/dashboard/integrations?error=missing_params&message=Missing+authorization+code%2C+state%2C+or+page+ID#_=_
```

**Key observations:**
- User sees Facebook permission dialog
- User accepts permissions
- Facebook redirects back to the app
- **BUT**: No `code` parameter in callback URL
- **AND**: No `error` parameter from Facebook
- Only the fragment `#_=_` is present (Facebook's security marker)

---

## Root Cause: Development Mode Access Restrictions

### Why This Happens

When a Facebook App is in **Development mode** with **STANDARD access** level:

1. **Only specific app roles can authorize the app**:
   - Administrators
   - Developers
   - Testers
   - Analysts

2. **Unauthorized users experience "silent failure"**:
   - Facebook shows the permission dialog
   - User can accept permissions
   - **Facebook does NOT return a `code` parameter**
   - **Facebook does NOT return an `error` parameter**
   - The authorization silently fails

3. **This is by design** - Facebook restricts Development mode apps to team members only for security and privacy

---

## Solution: Add Facebook Account as Tester

### Step 1: Access Facebook App Dashboard

1. Go to [developers.facebook.com/apps](https://developers.facebook.com/apps)
2. Select your app (App ID: `897721499580400` for StormCom)
3. Navigate to **App Roles** in the left sidebar

### Step 2: Add User as Tester

1. Click on **Testers** tab
2. Click **Add Testers** button
3. Enter the Facebook account username or email
4. Click **Submit**

### Step 3: Accept Invitation

1. The Facebook account will receive an invitation notification
2. User must **accept the Tester role invitation**
3. Can be done via:
   - Facebook notifications
   - Direct link: `https://developers.facebook.com/apps/{APP_ID}/roles/test-users/`

### Step 4: Wait for Propagation

- **Wait 1-2 minutes** for the role to propagate through Facebook's systems
- Clear browser cookies/cache if needed

---

## Alternative: Use App Review (Production)

If you need to allow any Facebook user to authorize:

1. Go to App Dashboard → **Settings** → **Advanced**
2. Change **App Mode** from "Development" to "Live"
3. Complete **App Review** process:
   - Submit required permissions for review
   - Complete Business Verification
   - Provide test credentials and step-by-step instructions
   - Wait for Facebook approval (typically 2-7 days)

**Note**: For StormCom development/testing, using Tester roles is recommended.

---

## Verify Configuration

### Required Settings in Facebook App

#### 1. Valid OAuth Redirect URIs

Go to **Facebook Login** → **Settings** → **Valid OAuth Redirect URIs**

Must include:
```
http://localhost:3000/api/integrations/facebook/oauth/callback
https://yourdomain.com/api/integrations/facebook/oauth/callback
```

**Important**: Must match **EXACTLY** (protocol, domain, port, path)

#### 2. App Domains

Go to **Settings** → **Basic** → **App Domains**

Must include:
```
localhost
yourdomain.com
```

---

## Testing the Fix

After adding the Facebook account as a Tester:

1. **Clear browser data**:
   ```bash
   # Chrome DevTools → Application → Clear storage
   ```

2. **Restart dev server**:
   ```bash
   npm run dev
   ```

3. **Test OAuth flow**:
   - Navigate to: `http://localhost:3000/dashboard/integrations/facebook`
   - Click **Connect Facebook Page**
   - Log in with the Facebook account (now a Tester)
   - Accept permissions
   - Should redirect with `code` parameter

4. **Verify success**:
   - Should redirect to: `/dashboard/integrations/facebook?success=true&page={PAGE_NAME}`
   - Check database for `facebookIntegration` record
   - Verify encrypted tokens are stored

---

## Debugging OAuth Callback

### Check What Parameters Facebook Returns

Add logging to callback route (`src/app/api/integrations/facebook/oauth/callback/route.ts`):

```typescript
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  
  // Log ALL parameters Facebook sent
  console.log('OAuth Callback - All params:', Object.fromEntries(searchParams.entries()));
  
  const code = searchParams.get('code');
  const error = searchParams.get('error');
  const errorReason = searchParams.get('error_reason');
  const errorDescription = searchParams.get('error_description');
  
  console.log('code:', code);
  console.log('error:', error);
  console.log('error_reason:', errorReason);
  
  // ... rest of handler
}
```

### Expected Responses

**✅ Success (Authorized Tester)**:
```
code: AQD... (long authorization code)
state: abc123def456...
page_id: 1234567890 (optional)
```

**❌ User Denied Permissions**:
```
error: access_denied
error_reason: user_denied
error_description: Permissions error
```

**❌ Silent Failure (Unauthorized User)**:
```
(No parameters at all - only fragment #_=_)
```

---

## Environment Variables

Ensure `.env` includes:

```bash
# Facebook App Credentials
FACEBOOK_APP_ID="897721499580400"
FACEBOOK_APP_SECRET="17547258a5cf7e17cbfc73ea701e95ab"

# OAuth Callback URL Base
NEXTAUTH_URL="http://localhost:3000"

# Access Level
FACEBOOK_ACCESS_LEVEL="STANDARD"  # Development mode with team members only
# FACEBOOK_ACCESS_LEVEL="ADVANCED"  # Production mode after App Review

# Token Encryption (32-byte key for AES-256)
TOKEN_ENCRYPTION_KEY="stormcom_fb_token_encrypt_key_2025_secure"
```

---

## FAQ

### Q: Can I test with a fake Facebook account?

**A**: No. Facebook requires valid accounts. However, you can:
- Use your personal Facebook account as a Tester
- Create a test user via App Dashboard → Roles → Test Users
- Test users are Facebook-managed accounts for testing only

### Q: How many Testers can I add?

**A**: Up to 100 Testers per app

### Q: Do Testers need special permissions?

**A**: No. Testers can:
- Authorize the app in Development mode
- See the app's permission dialogs
- Test all features as a regular user would

**Testers CANNOT**:
- Access the app's settings or code
- See other testers
- Make changes to the app

### Q: What's the difference between STANDARD and ADVANCED access?

| Feature | STANDARD | ADVANCED |
|---------|----------|----------|
| Available immediately | ✅ Yes | ❌ No (requires App Review) |
| Team members only | ✅ Yes | ❌ No (all users) |
| Full API access | ✅ Yes | ✅ Yes |
| Production use | ❌ No | ✅ Yes |
| Business Verification | ❌ Not required | ✅ Required |

---

## StormCom-Specific Notes

### Current Configuration

- **App ID**: `897721499580400`
- **Access Level**: `STANDARD` (Development)
- **Callback URL**: `http://localhost:3000/api/integrations/facebook/oauth/callback`
- **Required Scopes**:
  - `pages_manage_metadata`
  - `pages_read_engagement`
  - `pages_show_list`
  - `pages_messaging`
  - `catalog_management`
  - `business_management`

### Testing Accounts Required

To test the Facebook integration, you need:

1. **StormCom Dashboard Account** (already seeded):
   - Email: `owner@example.com`
   - Password: `Test123!@#`
   - Role: Organization Owner

2. **Facebook Account** (must be added as Tester):
   - Your personal Facebook account
   - Must accept Tester invitation
   - Must manage at least one Facebook Page

### Testing Workflow

1. Add Facebook account as Tester (see Step 2 above)
2. Log into StormCom dashboard: `http://localhost:3000/login`
3. Navigate to: **Dashboard** → **Integrations** → **Facebook**
4. Click **Connect Facebook Page**
5. Log into Facebook (as Tester account)
6. Accept permissions
7. Select a Page (if you manage multiple Pages)
8. Verify success redirect

---

## Additional Resources

- [Facebook Login Documentation](https://developers.facebook.com/docs/facebook-login)
- [App Development Mode](https://developers.facebook.com/docs/development/build-and-test/app-development)
- [App Review Process](https://developers.facebook.com/docs/app-review)
- [OAuth 2.0 Best Practices](https://developers.facebook.com/docs/facebook-login/security)

---

## Support

If you continue to experience issues after following this guide:

1. Verify the Facebook account is listed as a Tester
2. Check browser console for errors
3. Review server logs for OAuth callback details
4. Confirm `.env` variables are set correctly
5. Ensure Facebook App settings match exactly

For StormCom development questions, see: `docs/facebook-meta-docs/META_INTEGRATION_COMPREHENSIVE_GUIDE.md`
