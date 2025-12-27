# Complete Facebook OAuth Configuration Guide

**Last Updated:** December 27, 2025  
**App ID:** 897721499580400  
**Domain:** codestormhub.live  
**Based on:** Official Facebook Developer Documentation

---

## Table of Contents

1. [Facebook App Dashboard Configuration](#1-facebook-app-dashboard-configuration)
2. [App Mode Settings](#2-app-mode-settings)
3. [OAuth Settings](#3-oauth-settings)
4. [Domain Configuration](#4-domain-configuration)
5. [Common Error 1349048](#5-common-error-1349048)
6. [Business Verification](#6-business-verification)
7. [Best Practices](#7-best-practices)

---

## 1. Facebook App Dashboard Configuration

### Access Your App Settings

1. **Navigate to:** https://developers.facebook.com/apps/897721499580400
2. **Login** with your Facebook Developer account
3. **Select** your app from the dashboard

### Basic Settings (Settings > Basic)

**Location:** Left sidebar > Settings > Basic

#### Key Fields:

**App ID:**
- **Field:** App ID
- **Value:** `897721499580400` (automatically generated)
- **Usage:** Include in all API calls and SDK configurations

**App Secret:**
- **Field:** App Secret
- **Location:** Below App ID (click "Show")
- **⚠️ Security:** Never expose in client-side code
- **Usage:** Server-side authentication only
- **Reset:** Click "Reset App Secret" if compromised

**App Domains:**
- **Field:** App Domains
- **Location:** Middle of Basic Settings page
- **Format Required:** Domain only, NO protocol, NO path
- **Correct Format:** `codestormhub.live`
- **Incorrect Formats:**
  - ❌ `https://codestormhub.live`
  - ❌ `http://codestormhub.live`
  - ❌ `www.codestormhub.live` (add separately if needed)
  - ❌ `codestormhub.live/callback`

**Multiple Domains:**
- Enter each domain on a new line
- Example:
  ```
  codestormhub.live
  www.codestormhub.live
  ```

**Contact Email:**
- **Required for Live Mode**
- Receives developer notifications and alerts

**Privacy Policy URL:**
- **Required for Live Mode**
- Full URL: `https://codestormhub.live/privacy`

**Terms of Service URL:**
- **Required for Live Mode**
- Full URL: `https://codestormhub.live/terms`

**User Data Deletion URL:**
- **Required**
- Full URL: `https://codestormhub.live/data-deletion`

---

## 2. App Mode Settings

### Development Mode vs Live Mode

**Location:** Toggle in top toolbar of App Dashboard

### Development Mode

**Characteristics:**
- Default mode for new apps
- Only role users can use the app
- Only standard/advanced access level permissions available
- App not searchable publicly
- Test data visible only to role users
- **⚠️ Important:** Test data becomes visible to all users when switching to Live mode

**Who Can Use:**
- Administrators
- Developers
- Testers
- Analysts

**When to Use:**
- During active development
- Testing OAuth flows
- Debugging issues
- Before App Review completion

### Live Mode

**Characteristics:**
- App available to public
- Requires App Review for most permissions
- Consumer apps: Advanced Access permissions available to all, Standard Access only for role users
- App searchable in tools and APIs
- Listed in App Center (if eligible)

**Requirements Before Switching:**
- ✅ All basic settings completed (Contact Email, Privacy Policy, Terms, User Data Deletion)
- ✅ App Icon uploaded
- ✅ Category selected
- ✅ App Purpose defined
- ✅ OAuth redirect URIs configured
- ✅ Testing completed in Development mode
- ⚠️ Consider completing App Review first

**How to Switch:**
1. Click toggle in top toolbar
2. Review warnings about test data visibility
3. Confirm all required fields are completed
4. Click "Switch Mode"

**⚠️ Warning:** Once switched to Live, test posts/data created in Development mode become visible to all users.

---

## 3. OAuth Settings

### Location: Products > Facebook Login > Settings

**Path:** Left sidebar > Products > Facebook Login > Settings

### Client OAuth Settings

#### Valid OAuth Redirect URIs

**Field:** Valid OAuth Redirect URIs  
**Location:** Under "Client OAuth Settings" section

**Format Required:**
- **MUST** be full URL with HTTPS
- **MUST** match exactly (including query parameters)
- Exception: `state` parameter value is ignored

**For codestormhub.live:**

**Production URIs:**
```
https://codestormhub.live/api/facebook/auth/callback
https://www.codestormhub.live/api/facebook/auth/callback
```

**Development/Testing:**
```
https://localhost:3000/api/facebook/auth/callback
http://localhost:3000/api/facebook/auth/callback
```

**Format Rules:**
- ✅ `https://codestormhub.live/api/facebook/auth/callback`
- ✅ `https://codestormhub.live/callback?provider=facebook`
- ❌ `codestormhub.live/callback` (missing protocol)
- ❌ Wildcard paths like `https://codestormhub.live/*`

**How to Add:**
1. Navigate to Products > Facebook Login > Settings
2. Find "Valid OAuth Redirect URIs" field
3. Enter each URI on a new line
4. Click "Save Changes" at bottom

#### Client OAuth Login

**Toggle:** Login with the JavaScript SDK  
**Location:** Same section as Valid OAuth Redirect URIs

**Setting:**
- **Enable:** If using JavaScript SDK
- **Effect:** When enabled, requires "Allowed Domains for the JavaScript SDK"

#### Allowed Domains for the JavaScript SDK

**Field:** Allowed Domains for the JavaScript SDK  
**Appears:** Only when "Login with the JavaScript SDK" is enabled

**Format Required:**
- Domain only (no protocol, no path)
- HTTPS pages only for authentication

**For codestormhub.live:**
```
codestormhub.live
www.codestormhub.live
localhost
```

**Purpose:**
- Ensures access tokens only returned to authorized domains
- Prevents token hijacking
- Only HTTPS pages supported (except localhost)

#### Web OAuth Login

**Toggle:** Web OAuth Login  
**Default:** Enabled for web apps

**When to Disable:**
- Not building custom web login flow
- Not using JavaScript SDK on web
- Using only native mobile SDKs

#### Login from Devices

**Toggle:** Login from Devices  
**Purpose:** Enable OAuth for IoT devices

**When to Enable:**
- Building OAuth for desktop apps
- Building for TV/console apps
- IoT device authentication

### Enforce HTTPS

**Toggle:** Enforce HTTPS  
**Location:** Settings > Advanced > Security section  
**Default:** ON for apps created after March 2018

**Effect:**
- Requires HTTPS for all OAuth redirects
- Requires HTTPS for JavaScript SDK calls
- **Recommended:** Always keep enabled

---

## 4. Domain Configuration

### Understanding Domain Fields

#### App Domains vs Valid OAuth Redirect URIs

| Aspect | App Domains | Valid OAuth Redirect URIs |
|--------|-------------|---------------------------|
| **Location** | Settings > Basic | Products > Facebook Login > Settings |
| **Format** | Domain only | Full URL with protocol |
| **Purpose** | General app domain verification | Specific OAuth callback endpoints |
| **Example** | `codestormhub.live` | `https://codestormhub.live/api/facebook/auth/callback` |
| **Required** | For app installation, Graph API verification | For OAuth flow to work |
| **Wildcards** | No wildcards | No wildcards, exact match required |

### Domain Configuration Checklist for codestormhub.live

**Step 1: Add to App Domains (Settings > Basic)**

```
codestormhub.live
```

Optional (if using www subdomain):
```
www.codestormhub.live
```

**Step 2: Add OAuth Redirect URIs (Products > Facebook Login > Settings)**

```
https://codestormhub.live/api/facebook/auth/callback
```

**Step 3: Add to Allowed Domains for JavaScript SDK (if applicable)**

```
codestormhub.live
```

**Step 4: Verify HTTPS Configuration**

- ✅ SSL certificate valid for codestormhub.live
- ✅ Certificate includes www subdomain (or separate cert)
- ✅ No mixed content warnings
- ✅ HTTPS redirects configured (HTTP → HTTPS)

### Subdomain Configuration

**Question:** Do I need to add subdomains separately?

**Answer:** Yes, each subdomain must be explicitly added.

**Example:**
- If you add `codestormhub.live`, it does NOT automatically include `www.codestormhub.live`
- Must add both:
  ```
  codestormhub.live
  www.codestormhub.live
  api.codestormhub.live
  ```

**No Wildcard Support:**
- ❌ Cannot use `*.codestormhub.live`
- ✅ Must list each subdomain individually

### Multiple Domain Support

**Supported:** Yes, can add multiple domains

**Use Cases:**
- Main domain + www subdomain
- Development + staging + production domains
- Multiple branded domains

**Format:**
```
codestormhub.live
www.codestormhub.live
staging.codestormhub.live
```

### HTTPS Requirements

**Requirements:**
- **OAuth Redirect URIs:** MUST use HTTPS (except localhost)
- **JavaScript SDK:** HTTPS required for authentication actions
- **Graph API Calls:** HTTPS required
- **Exception:** `http://localhost:*` allowed for development

**Certificate Requirements:**
- Valid SSL/TLS certificate
- Certificate must cover all domains/subdomains used
- No self-signed certificates in production

---

## 5. Common Error 1349048

### Error Message

```
Can't Load URL: The domain of this URL isn't included in the app's domains.
To be able to load this URL, add all domains and subdomains of your app to the App Domains field in your app settings.
```

### What Causes This Error

1. **Missing from App Domains:**
   - Domain not added to Settings > Basic > App Domains

2. **Mismatched Format:**
   - Protocol included in App Domains field
   - Path included in App Domains field
   - Subdomain mismatch

3. **Missing OAuth Redirect URI:**
   - Callback URL not in Valid OAuth Redirect URIs list
   - Exact URL mismatch (including query params)

4. **Propagation Delay:**
   - Changes not yet propagated (rare, usually instant)

5. **Wrong App:**
   - Using wrong App ID in code
   - Multiple apps, configured wrong one

### Exact Steps to Fix

**Step 1: Add Domain to App Domains**

1. Go to https://developers.facebook.com/apps/897721499580400/settings/basic/
2. Find "App Domains" field
3. Enter: `codestormhub.live` (domain only, no https://)
4. If using www: Add `www.codestormhub.live` on next line
5. Click "Save Changes"

**Step 2: Add OAuth Redirect URI**

1. Go to https://developers.facebook.com/apps/897721499580400/fb-login/settings/
2. Find "Valid OAuth Redirect URIs"
3. Add exact callback URL:
   ```
   https://codestormhub.live/api/facebook/auth/callback
   ```
4. If using www subdomain, add:
   ```
   https://www.codestormhub.live/api/facebook/auth/callback
   ```
5. Click "Save Changes"

**Step 3: Verify Code Configuration**

Check your NextAuth configuration:

```typescript
// src/lib/auth.ts
FacebookProvider({
  clientId: process.env.FACEBOOK_CLIENT_ID!, // Should be "897721499580400"
  clientSecret: process.env.FACEBOOK_CLIENT_SECRET!,
})
```

Check your callback URL in .env.local:

```bash
NEXTAUTH_URL=https://codestormhub.live
# or
NEXTAUTH_URL=https://www.codestormhub.live
```

**Step 4: Clear Browser Cache**

1. Clear cookies for facebook.com
2. Clear browser cache
3. Try in incognito/private window
4. Test OAuth flow again

### Propagation Time

**Typical:** Immediate (0-30 seconds)  
**Maximum:** 5-10 minutes in rare cases

**If Still Failing After 10 Minutes:**
1. Verify App ID matches in code and dashboard
2. Check for typos in domain names
3. Verify app is in correct mode (Development/Live)
4. Check Facebook Platform Status: https://metastatus.com/

### Debugging Steps

**1. Verify App Domains:**

```bash
# Should show your domain in the list
curl "https://graph.facebook.com/897721499580400?fields=app_domains&access_token=YOUR_APP_ACCESS_TOKEN"
```

**2. Check OAuth Settings:**

```bash
# Verify redirect URIs
curl "https://graph.facebook.com/897721499580400?fields=oauth_redirect_uris&access_token=YOUR_APP_ACCESS_TOKEN"
```

**3. Test OAuth Flow:**

1. Open browser developer console
2. Initiate Facebook login
3. Check Network tab for redirect URL
4. Verify URL exactly matches configured URI
5. Check for any query parameters

**4. Common Mistakes:**

| Issue | Wrong | Correct |
|-------|-------|---------|
| Protocol in App Domains | `https://codestormhub.live` | `codestormhub.live` |
| Missing subdomain | Only `codestormhub.live` configured, using `www.codestormhub.live` | Add both domains |
| Path in App Domains | `codestormhub.live/callback` | `codestormhub.live` |
| HTTP in Redirect URI | `http://codestormhub.live/callback` | `https://codestormhub.live/callback` |
| Query params mismatch | Configured: `/callback`, Using: `/callback?foo=bar` | Configure: `/callback?foo=bar` |

---

## 6. Business Verification

### When It's Required

**Required for:**
- Accessing data you don't own (user data, page data from pages you don't manage)
- Advanced permissions beyond basic profile
- Certain products (WhatsApp Business API, Marketing API advanced features)
- Apps used by businesses to manage assets

**NOT Required for:**
- Basic Facebook Login (public_profile, email)
- Apps only used by role users
- Development mode testing
- Apps accessing only data you own

### How It Affects Domain Settings

**Before Verification:**
- Can still configure domains
- Can use Development mode
- Limited to basic permissions for non-role users

**After Verification:**
- Access to advanced permissions (after App Review)
- Can go Live with full functionality
- Business name displayed in login dialog

### Domain Settings Remain the Same

- Verification does NOT change domain configuration requirements
- Still need App Domains and OAuth Redirect URIs properly set
- Verification is separate from domain configuration

### Steps to Initiate

1. **Navigate to:** Settings > Basic > Business Verification section
2. **Click:** "Start Verification"
3. **Provide:**
   - Business name
   - Business address
   - Business phone number
   - Business website
   - Business documents (if required)

4. **Submit:** Application for review
5. **Wait:** 1-5 business days typically
6. **Status:** Check in Settings > Basic > Verification Status

**Alternative Path:**
- Connect app to verified Business Portfolio
- Go to https://business.facebook.com/
- Complete verification there
- Connect verified business to app

---

## 7. Best Practices

### Development vs Production Setup

#### Development Environment

**Configuration:**

```env
# .env.local (development)
FACEBOOK_CLIENT_ID=897721499580400
FACEBOOK_CLIENT_SECRET=your_dev_secret
NEXTAUTH_URL=http://localhost:3000
```

**App Domains:**
```
localhost
codestormhub.live (for testing production domain)
```

**OAuth Redirect URIs:**
```
http://localhost:3000/api/facebook/auth/callback
https://localhost:3000/api/facebook/auth/callback
https://codestormhub.live/api/facebook/auth/callback
```

**App Mode:** Development

#### Production Environment

**Configuration:**

```env
# .env.production
FACEBOOK_CLIENT_ID=897721499580400
FACEBOOK_CLIENT_SECRET=your_prod_secret
NEXTAUTH_URL=https://codestormhub.live
```

**App Domains:**
```
codestormhub.live
www.codestormhub.live
```

**OAuth Redirect URIs:**
```
https://codestormhub.live/api/facebook/auth/callback
https://www.codestormhub.live/api/facebook/auth/callback
```

**App Mode:** Live

### Testing with Localhost

**Allowed:**
- ✅ `http://localhost:3000`
- ✅ `https://localhost:3000`
- ✅ `http://127.0.0.1:3000`

**Configuration:**

1. Add to App Domains:
   ```
   localhost
   ```

2. Add to OAuth Redirect URIs:
   ```
   http://localhost:3000/api/facebook/auth/callback
   ```

3. Keep app in Development mode for localhost testing

**Best Practice:**
- Use separate Facebook app for local development
- OR add localhost URIs to existing app during development
- Remove localhost URIs before going Live

### Security Considerations

#### App Secret Protection

**DO:**
- ✅ Store in environment variables
- ✅ Never commit to version control
- ✅ Use server-side only
- ✅ Rotate if compromised
- ✅ Use .env.local (git-ignored)

**DON'T:**
- ❌ Expose in client-side JavaScript
- ❌ Include in mobile app binaries
- ❌ Log to console or files
- ❌ Share in public repositories
- ❌ Hard-code in source files

#### Access Token Security

**DO:**
- ✅ Use short-lived tokens (default)
- ✅ Exchange code for token server-side
- ✅ Validate tokens before use
- ✅ Check token origin (use debug endpoint)
- ✅ Implement token refresh logic

**DON'T:**
- ❌ Share tokens across apps
- ❌ Store long-lived tokens in cookies
- ❌ Use same token for multiple users
- ❌ Skip token validation

#### HTTPS Enforcement

**DO:**
- ✅ Enable "Enforce HTTPS" in Advanced Settings
- ✅ Use valid SSL certificates
- ✅ Redirect HTTP to HTTPS
- ✅ Use HSTS headers
- ✅ Test with SSL Labs

**DON'T:**
- ❌ Use self-signed certs in production
- ❌ Allow mixed content
- ❌ Disable HTTPS enforcement
- ❌ Use expired certificates

#### OAuth State Parameter

**Purpose:** Prevent CSRF attacks

**Implementation:**

```typescript
// NextAuth handles this automatically, but manual implementation:
const state = crypto.randomBytes(16).toString('hex');

// Store in session
session.oauthState = state;

// Add to OAuth URL
const oauthUrl = `https://www.facebook.com/v18.0/dialog/oauth?` +
  `client_id=${appId}&` +
  `redirect_uri=${redirectUri}&` +
  `state=${state}`;

// Verify on callback
if (req.query.state !== session.oauthState) {
  throw new Error('Invalid state parameter');
}
```

#### Strict Mode

**Location:** Products > Facebook Login > Settings > Use Strict Mode for Redirect URIs

**Enable:** Yes (required for all apps)

**Effect:**
- Requires exact match of redirect URIs
- No extra query parameters allowed (unless in configured URI)
- Prevents URI hijacking attacks

### Code Configuration

#### NextAuth Configuration (Next.js)

```typescript
// src/lib/auth.ts
import FacebookProvider from "next-auth/providers/facebook";

export const authOptions = {
  providers: [
    FacebookProvider({
      clientId: process.env.FACEBOOK_CLIENT_ID!,
      clientSecret: process.env.FACEBOOK_CLIENT_SECRET!,
      // Optional: specify scopes
      authorization: {
        params: {
          scope: "public_profile email",
        },
      },
    }),
  ],
  // Callbacks for additional processing
  callbacks: {
    async signIn({ user, account, profile }) {
      // Custom logic after Facebook sign-in
      return true;
    },
    async jwt({ token, account, profile }) {
      if (account) {
        token.accessToken = account.access_token;
        token.userId = profile.id;
      }
      return token;
    },
  },
};
```

#### Environment Variables

```bash
# .env.local (never commit to git)
FACEBOOK_CLIENT_ID=897721499580400
FACEBOOK_CLIENT_SECRET=your_app_secret_here
NEXTAUTH_URL=https://codestormhub.live
NEXTAUTH_SECRET=generate_random_secret_here
```

**Generate NEXTAUTH_SECRET:**

```bash
openssl rand -base64 32
```

### Testing Checklist

**Before Going Live:**

- [ ] App Domains configured correctly
- [ ] Valid OAuth Redirect URIs added
- [ ] HTTPS properly configured
- [ ] SSL certificate valid
- [ ] Test OAuth flow in Development mode
- [ ] Test with different browsers
- [ ] Test mobile responsive flow
- [ ] Verify error handling
- [ ] Check token expiration handling
- [ ] Test logout flow
- [ ] Verify user data deletion endpoint
- [ ] Check privacy policy is accessible
- [ ] Check terms of service is accessible
- [ ] Test with role users
- [ ] Document configuration for team
- [ ] Prepare App Review submission (if needed)

### Monitoring

**What to Monitor:**

1. **OAuth Success Rate:**
   - Track successful vs failed logins
   - Monitor redirect errors
   - Alert on increased error rates

2. **Token Validation Failures:**
   - Invalid tokens
   - Expired tokens
   - Mismatched app tokens

3. **Domain Errors:**
   - Error 1349048 occurrences
   - Redirect URI mismatches
   - HTTPS enforcement failures

4. **User Experience:**
   - Login flow completion time
   - Abandonment at OAuth step
   - Retry attempts

### Support Resources

**Official Documentation:**
- Facebook Login Docs: https://developers.facebook.com/docs/facebook-login
- OAuth Manual Flow: https://developers.facebook.com/docs/facebook-login/guides/advanced/manual-flow
- App Settings: https://developers.facebook.com/docs/development/create-an-app/app-dashboard/basic-settings
- Security Guide: https://developers.facebook.com/docs/facebook-login/security

**Tools:**
- App Dashboard: https://developers.facebook.com/apps/897721499580400
- Access Token Debugger: https://developers.facebook.com/tools/debug/accesstoken/
- Platform Status: https://metastatus.com/

**Community:**
- Developer Forum: https://www.facebook.com/groups/fbdevelopers/
- Stack Overflow: Tag with `facebook-graph-api` and `facebook-login`

**Support:**
- Bug Reporter: https://developers.facebook.com/support/bugs/
- Developer Support: https://developers.facebook.com/support/

---

## Quick Reference: Configuration for codestormhub.live

### Settings > Basic > App Domains
```
codestormhub.live
```

### Products > Facebook Login > Settings > Valid OAuth Redirect URIs
```
https://codestormhub.live/api/facebook/auth/callback
```

### Products > Facebook Login > Settings > Allowed Domains for JavaScript SDK
```
codestormhub.live
```

### Environment Variables (.env.local)
```bash
FACEBOOK_CLIENT_ID=897721499580400
FACEBOOK_CLIENT_SECRET=your_secret_here
NEXTAUTH_URL=https://codestormhub.live
NEXTAUTH_SECRET=your_nextauth_secret_here
```

### App Mode
- Development mode during testing
- Switch to Live mode when ready for public use

### HTTPS
- Enforce HTTPS: Enabled
- SSL certificate: Valid for codestormhub.live
- All OAuth redirects must use HTTPS

---

**Last Verification Date:** December 27, 2025  
**Facebook Graph API Version:** v18.0 (current stable)  
**Documentation Version:** Based on official Meta Developer Documentation

For the most up-to-date information, always refer to the official Facebook Developer documentation at https://developers.facebook.com/docs/
