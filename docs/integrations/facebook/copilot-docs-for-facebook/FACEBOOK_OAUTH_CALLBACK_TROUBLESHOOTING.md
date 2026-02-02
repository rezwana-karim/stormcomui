# Facebook OAuth 2.0 Callback Troubleshooting Guide

## Overview
Comprehensive guide for debugging Facebook OAuth callback issues when the authorization `code` parameter is missing or errors occur during authentication flow.

---

## 1. Missing `code` Parameter - Common Causes

### 1.1 User Denied Permission
**Symptom**: Redirect URL contains error parameters instead of `code`
```
https://your-app.com/callback?
  error_reason=user_denied
  &error=access_denied
  &error_description=Permissions+error
```

**Solution**:
- Check for `error` parameter first in callback handler
- Implement graceful error handling for declined permissions
- Show user-friendly message explaining why permissions are needed
- Provide option to retry authorization

```typescript
// src/app/api/integrations/facebook/oauth/callback/route.ts
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  
  // CHECK FOR ERRORS FIRST
  const error = searchParams.get('error');
  const errorReason = searchParams.get('error_reason');
  const errorDescription = searchParams.get('error_description');
  
  if (error) {
    console.error('OAuth error:', { error, errorReason, errorDescription });
    
    if (error === 'access_denied' && errorReason === 'user_denied') {
      return new Response('User denied permissions', { status: 403 });
    }
    
    return new Response(`OAuth error: ${errorDescription}`, { status: 400 });
  }
  
  // NOW CHECK FOR CODE
  const code = searchParams.get('code');
  if (!code) {
    return new Response('Missing authorization code', { status: 400 });
  }
  
  // Continue with code exchange...
}
```

---

### 1.2 App in Development Mode - User Not Authorized

**CRITICAL ISSUE**: Apps in **Development Mode** with **STANDARD access** can ONLY be authorized by users who have a **role** on the app.

#### What is Development Mode?
- All newly created Facebook apps start in **Development Mode**
- Only users with app roles can authorize the app
- Non-role users will see authorization dialog but **authorization will silently fail**

#### User Roles Required
Facebook users must have one of these roles on your app:
- **Administrator** (full control)
- **Developer** (can configure app)
- **Tester** (can test app features)
- **Analyst** (read-only analytics access)

#### How to Check/Add App Roles
1. Go to [Facebook App Dashboard](https://developers.facebook.com/apps)
2. Select your app
3. Navigate to **App Roles** in left sidebar
4. Add test users with "Tester" role
5. Or add yourself/team members as Developers

#### Symptoms When User Lacks Role
- User sees Facebook login dialog
- User grants permissions
- Redirect happens but **NO `code` parameter** is present
- No error parameters either (silent failure)
- User appears to authorize but app receives nothing

**Solution Options**:

**Option A: Add Test Users** (Recommended for Development)
```bash
# Via Graph API
POST https://graph.facebook.com/{app-id}/accounts/test-users
  access_token={app-access-token}
  &permissions=email,public_profile
```

**Option B: Add Team Members as App Roles**
- Add via App Dashboard > App Roles
- They must accept role invitation
- Then they can authorize the app

**Option C: Switch to Live Mode** (NOT Recommended for Development)
- App Dashboard > Settings > Basic
- Toggle "App Mode" to **Live**
- **WARNING**: All production users can now use your app
- Only do this when ready for production

---

### 1.3 redirect_uri Mismatch

**CRITICAL**: The `redirect_uri` parameter must **EXACTLY** match one of the URLs configured in Facebook App Settings.

#### Common Mismatch Issues
```
# ❌ WRONG - Trailing slash mismatch
Authorization URL: redirect_uri=https://app.com/callback
App Settings:      https://app.com/callback/

# ❌ WRONG - Protocol mismatch
Authorization URL: redirect_uri=http://app.com/callback
App Settings:      https://app.com/callback

# ❌ WRONG - Subdomain mismatch
Authorization URL: redirect_uri=https://www.app.com/callback
App Settings:      https://app.com/callback

# ❌ WRONG - Port mismatch
Authorization URL: redirect_uri=http://localhost:3000/callback
App Settings:      http://localhost:3001/callback

# ✅ CORRECT - Exact match
Authorization URL: redirect_uri=https://app.com/callback
App Settings:      https://app.com/callback
```

#### How to Verify redirect_uri Configuration
1. Go to [App Dashboard](https://developers.facebook.com/apps) > Your App
2. Navigate to **Facebook Login** > **Settings**
3. Check **Valid OAuth Redirect URIs** section
4. Compare with the `redirect_uri` in your authorization URL

#### Rules for redirect_uri
- **Case-sensitive** (https://App.com ≠ https://app.com)
- **Protocol must match** (http vs https)
- **Port must match** (localhost:3000 ≠ localhost:3001)
- **Path must match exactly** (/callback ≠ /callback/)
- **Query parameters are ignored** (can be different)
- **Hash fragments are ignored** (can be different)

#### Recommended Development Setup
```
# In Facebook App Settings, add BOTH:
http://localhost:3000/api/integrations/facebook/oauth/callback
https://yourdomain.com/api/integrations/facebook/oauth/callback
```

#### Testing redirect_uri Locally
```typescript
// Generate OAuth URL with explicit redirect_uri
const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
const redirectUri = `${baseUrl}/api/integrations/facebook/oauth/callback`;

const { url, state } = await generateOAuthUrl(storeId, redirectUri);

console.log('Authorization URL redirect_uri:', redirectUri);
// Verify this EXACTLY matches Facebook App Settings
```

---

### 1.4 State Parameter Validation Failure

If your callback validates CSRF `state` parameter and it doesn't match, the flow may abort before checking for `code`.

**Solution**:
- Store state in session/database with expiration (10 minutes max)
- Validate state AFTER checking for error parameters
- Log state mismatches for debugging

```typescript
// WRONG ORDER
const state = searchParams.get('state');
if (!validateState(state)) {
  throw new Error('Invalid state'); // User never sees real error
}

const code = searchParams.get('code'); // Never reached if state invalid

// CORRECT ORDER
const error = searchParams.get('error');
if (error) {
  // Handle Facebook errors first
}

const code = searchParams.get('code');
if (!code) {
  // Then check for missing code
}

const state = searchParams.get('state');
if (!validateState(state)) {
  // Finally validate CSRF protection
}
```

---

## 2. Understanding the `#_=_` Fragment

### What is `#_=_`?
Facebook appends the fragment `#_=_` to OAuth callback URLs as a **security measure** to prevent hash fragment leakage between redirects.

### Why Does Facebook Do This?
According to Facebook Team (Eric Osgood):

> "Some browsers will append the hash fragment from a URL to the end of a new URL to which they have been redirected (if that new URL does not itself have a hash fragment).
>
> For example if example1.com returns a redirect to example2.com, then a browser going to example1.com#abc will go to example2.com#abc, and the hash fragment content from example1.com would be accessible to a script on example2.com.
>
> Since it is possible to have one auth flow redirect to another, it would be possible to have sensitive auth data from one app accessible to another.
>
> This is mitigated by appending a new hash fragment to the redirect URL to prevent this browser behavior."

### Is `#_=_` a Problem?
- **Server-side**: NO - Hash fragments are never sent to the server
- **Client-side**: MAY BE - Can interfere with client-side routing (React Router, Vue Router, Angular)

### How to Remove `#_=_`

#### Option 1: JavaScript Cleanup (Recommended)
```typescript
// Add to your callback page or root layout
if (typeof window !== 'undefined') {
  if (window.location.hash === '#_=_') {
    // Modern browsers - clean URL without reload
    if (window.history && history.replaceState) {
      window.history.replaceState(
        null,
        document.title,
        window.location.pathname + window.location.search
      );
    } else {
      // Fallback - leaves trailing # but removes _=_
      window.location.hash = '';
    }
  }
}
```

#### Option 2: Add Hash to redirect_uri
Prevent Facebook from adding `#_=_` by providing your own hash:
```typescript
const redirectUri = `${baseUrl}/callback#oauth-complete`;
// Facebook won't add #_=_ if hash already exists
```

#### Option 3: Client-Side Router Configuration

**Next.js App Router** (No Action Needed):
- App Router doesn't use hash routing
- `#_=_` has no effect

**React Router v6 with Hash Router**:
```tsx
import { HashRouter } from 'react-router-dom';

function App() {
  // Handle Facebook hash on mount
  useEffect(() => {
    if (window.location.hash === '#_=_') {
      window.location.hash = '';
    }
  }, []);

  return <HashRouter>...</HashRouter>;
}
```

**Vue Router (Hash Mode)**:
```typescript
import { createRouter, createWebHashHistory } from 'vue-router';

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/_', redirect: '/' }, // Handle _=_ route
  ],
});

router.isReady().then(() => {
  if (router.currentRoute.value.hash === '#_=_') {
    router.replace({ ...router.currentRoute.value, hash: '' });
  }
});
```

---

## 3. Development Mode Restrictions - Detailed

### Access Levels Explained

Facebook apps have **Access Levels** for permissions:
- **Standard Access**: Available to role users in Development mode
- **Advanced Access**: Requires App Review, only available in Live mode

### Which Users Can Authorize in Development Mode?

| User Type | Can Authorize? | Notes |
|-----------|----------------|-------|
| App Administrators | ✅ YES | Full access to all features |
| Developers | ✅ YES | Full app testing capabilities |
| Testers | ✅ YES | Can test app features |
| Analysts | ✅ YES | Read-only analytics access |
| Regular Users (non-role) | ❌ NO | Authorization silently fails |
| Test Users (created via Graph API) | ✅ YES | Specifically for testing |

### How to Verify if a User Can Authorize Your App

#### Method 1: Check App Roles
1. Go to [App Dashboard](https://developers.facebook.com/apps) > Your App
2. Click **App Roles** in left sidebar
3. Search for user's name or email
4. If not listed, they CANNOT authorize your app in Development mode

#### Method 2: Test Authorization
1. Have user attempt to authorize
2. Check callback for `code` parameter
3. If missing and no `error` parameters, user lacks role

#### Method 3: Graph API Query (App Admins Only)
```bash
# Check if user has any role on your app
GET https://graph.facebook.com/{user-id}/permissions
  access_token={app-access-token}
```

### Adding Test Users Programmatically

```typescript
// Example: Create Facebook test user
async function createTestUser(appId: string, appAccessToken: string) {
  const response = await fetch(
    `https://graph.facebook.com/${appId}/accounts/test-users`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        access_token: appAccessToken,
        permissions: 'email,public_profile',
        name: 'Test User 1',
      }),
    }
  );
  
  const data = await response.json();
  console.log('Test user created:', data);
  // Returns: { id, access_token, login_url, email, password }
}
```

### Transitioning to Live Mode Checklist

Before switching from Development to Live mode:

- [ ] Complete App Review for all required permissions
- [ ] Update Privacy Policy URL in App Settings
- [ ] Add Terms of Service URL
- [ ] Configure Data Deletion Request Callback
- [ ] Set App Icon and Display Name
- [ ] Add App Category
- [ ] Verify all redirect_uri URLs are production-ready
- [ ] Test with multiple non-role users
- [ ] Set up monitoring for OAuth failures
- [ ] Prepare support documentation for users

---

## 4. Error Parameters from Facebook

When authorization fails, Facebook returns error information via URL parameters.

### Standard Error Parameters

```typescript
interface FacebookOAuthError {
  error: string;                // Error code
  error_reason?: string;        // Machine-readable reason
  error_description?: string;   // Human-readable description
}
```

### Common Error Codes

#### `access_denied`
- **Reason**: `user_denied` - User clicked "Cancel" or denied permissions
- **Action**: Show message explaining why permissions are needed, offer retry
- **Example**:
  ```
  https://app.com/callback?
    error=access_denied
    &error_reason=user_denied
    &error_description=Permissions+error
  ```

#### `invalid_request`
- **Reason**: Malformed authorization request
- **Possible Causes**:
  - Missing `client_id`
  - Invalid `redirect_uri`
  - Malformed `scope` parameter
- **Action**: Verify authorization URL generation logic

#### `unauthorized_client`
- **Reason**: App is not authorized to use OAuth
- **Possible Causes**:
  - App is disabled or deleted
  - OAuth not enabled for app
- **Action**: Check App Dashboard settings

#### `server_error`
- **Reason**: Facebook internal error
- **Action**: Retry after delay, log for investigation

### Parsing Error Parameters

```typescript
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  
  // Extract error info
  const error = searchParams.get('error');
  const errorReason = searchParams.get('error_reason');
  const errorDescription = searchParams.get('error_description');
  
  if (error) {
    // Log for debugging
    console.error('Facebook OAuth Error', {
      error,
      errorReason,
      errorDescription,
      timestamp: new Date().toISOString(),
      userAgent: request.headers.get('user-agent'),
    });
    
    // User-friendly error messages
    const errorMessages: Record<string, string> = {
      access_denied: 'Authorization was cancelled. Please try again if you want to connect your Facebook account.',
      invalid_request: 'Invalid authorization request. Please contact support.',
      unauthorized_client: 'This app is not authorized. Please contact support.',
      server_error: 'Facebook is temporarily unavailable. Please try again later.',
    };
    
    const userMessage = errorMessages[error] || 'An error occurred during authorization.';
    
    // Redirect to error page or show message
    return NextResponse.redirect(
      new URL(`/integrations/facebook/error?message=${encodeURIComponent(userMessage)}`, request.url)
    );
  }
  
  // Continue with normal flow...
}
```

---

## 5. redirect_uri Validation Deep Dive

### Facebook's Validation Rules

Facebook performs **exact string matching** on `redirect_uri`:
1. Protocol must match (http vs https)
2. Hostname must match (case-sensitive)
3. Port must match (if specified)
4. Path must match (case-sensitive, including trailing slashes)
5. Query parameters are **ignored** (not validated)
6. Hash fragments are **ignored** (not validated)

### Common Pitfalls

#### Pitfall 1: Dynamic Protocol
```typescript
// ❌ WRONG - Protocol may change
const redirectUri = `${window.location.protocol}//${window.location.host}/callback`;

// ✅ CORRECT - Explicit protocol
const redirectUri = process.env.NODE_ENV === 'production'
  ? 'https://myapp.com/callback'
  : 'http://localhost:3000/callback';
```

#### Pitfall 2: Trailing Slash Inconsistency
```typescript
// ❌ WRONG - Trailing slash inconsistency
const redirectUri1 = 'https://app.com/callback';  // No slash
const redirectUri2 = 'https://app.com/callback/'; // Has slash

// ✅ CORRECT - Pick one style and stick to it
const REDIRECT_URI = 'https://app.com/callback'; // NO trailing slash
```

#### Pitfall 3: Multiple Environments
```typescript
// ✅ CORRECT - Environment-specific redirect URIs
const getRedirectUri = () => {
  const env = process.env.NODE_ENV;
  const deployEnv = process.env.VERCEL_ENV || process.env.DEPLOY_ENV;
  
  if (env === 'production') {
    return 'https://myapp.com/api/integrations/facebook/oauth/callback';
  }
  
  if (deployEnv === 'preview') {
    // Vercel preview deployments
    return `https://${process.env.VERCEL_URL}/api/integrations/facebook/oauth/callback`;
  }
  
  return 'http://localhost:3000/api/integrations/facebook/oauth/callback';
};
```

### Testing redirect_uri Configuration

#### Test Script
```typescript
// scripts/test-facebook-oauth-redirect-uri.ts

const TEST_CASES = [
  'http://localhost:3000/callback',
  'http://localhost:3000/callback/',
  'https://app.com/callback',
  'https://app.com/callback/',
  'https://www.app.com/callback',
  'https://preview.app.com/callback',
];

const CONFIGURED_URIS = [
  'http://localhost:3000/callback',
  'https://app.com/callback',
];

for (const testUri of TEST_CASES) {
  const matches = CONFIGURED_URIS.some(configured => configured === testUri);
  console.log(`${testUri}: ${matches ? '✅ MATCH' : '❌ NO MATCH'}`);
}
```

---

## 6. Best Practices for Debugging OAuth Flows

### 6.1 Comprehensive Logging

```typescript
// src/lib/integrations/facebook/oauth-debug.ts

export interface OAuthDebugLog {
  timestamp: string;
  stage: 'authorization_start' | 'callback_received' | 'token_exchange' | 'error';
  details: Record<string, any>;
}

export function logOAuthDebug(log: OAuthDebugLog): void {
  if (process.env.NODE_ENV === 'development') {
    console.log('[Facebook OAuth Debug]', JSON.stringify(log, null, 2));
  }
  
  // Send to logging service in production
  if (process.env.NODE_ENV === 'production') {
    // Send to DataDog, Sentry, etc.
  }
}

// Usage in authorization flow
export async function generateOAuthUrl(storeId: string, redirectUri: string) {
  logOAuthDebug({
    timestamp: new Date().toISOString(),
    stage: 'authorization_start',
    details: {
      storeId,
      redirectUri,
      appId: process.env.FACEBOOK_APP_ID,
      scope: FACEBOOK_PERMISSIONS.join(','),
    },
  });
  
  // ... generate URL
}

// Usage in callback
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  
  logOAuthDebug({
    timestamp: new Date().toISOString(),
    stage: 'callback_received',
    details: {
      url: request.url,
      code: searchParams.get('code') ? '***PRESENT***' : 'MISSING',
      error: searchParams.get('error'),
      errorReason: searchParams.get('error_reason'),
      state: searchParams.get('state'),
    },
  });
  
  // ... handle callback
}
```

### 6.2 Pre-Flight Validation

```typescript
// Validate configuration before starting OAuth flow
export async function validateFacebookConfig(): Promise<string[]> {
  const errors: string[] = [];
  
  if (!process.env.FACEBOOK_APP_ID) {
    errors.push('Missing FACEBOOK_APP_ID environment variable');
  }
  
  if (!process.env.FACEBOOK_APP_SECRET) {
    errors.push('Missing FACEBOOK_APP_SECRET environment variable');
  }
  
  const redirectUri = getRedirectUri();
  try {
    new URL(redirectUri);
  } catch {
    errors.push(`Invalid redirect_uri: ${redirectUri}`);
  }
  
  // Verify redirect_uri is configured in Facebook App (if possible)
  // This would require Graph API call with app access token
  
  return errors;
}

// Use in API route
export async function POST(request: Request) {
  const errors = await validateFacebookConfig();
  if (errors.length > 0) {
    return NextResponse.json({ errors }, { status: 500 });
  }
  
  // Proceed with OAuth...
}
```

### 6.3 Test Mode Detection

```typescript
// Detect if app is in Development mode
export async function checkAppMode(): Promise<'development' | 'live'> {
  const appAccessToken = await getAppAccessToken();
  
  const response = await fetch(
    `https://graph.facebook.com/${process.env.FACEBOOK_APP_ID}?fields=development_mode&access_token=${appAccessToken}`
  );
  
  const data = await response.json();
  return data.development_mode ? 'development' : 'live';
}

// Warn users in Development mode
export async function GET(request: Request) {
  const mode = await checkAppMode();
  
  if (mode === 'development') {
    console.warn('[Facebook OAuth] App is in Development mode - only role users can authorize');
  }
  
  // ... continue
}
```

### 6.4 User Role Verification

```typescript
// Check if user has role on app (requires app access token)
export async function hasAppRole(userId: string): Promise<boolean> {
  const appAccessToken = await getAppAccessToken();
  
  try {
    const response = await fetch(
      `https://graph.facebook.com/${process.env.FACEBOOK_APP_ID}/roles?access_token=${appAccessToken}`
    );
    
    const data = await response.json();
    const roles = data.data || [];
    
    return roles.some((role: any) => role.user === userId);
  } catch (error) {
    console.error('Failed to check user role:', error);
    return false; // Assume no role on error
  }
}
```

---

## 7. Troubleshooting Checklist

### When `code` Parameter is Missing

Run through this checklist in order:

#### Step 1: Check for Error Parameters
```bash
# Look at full callback URL
https://your-app.com/callback?state=xyz&error=access_denied&error_reason=user_denied
```
- [ ] Is `error` parameter present?
- [ ] What is the `error_reason`?
- [ ] What is the `error_description`?

#### Step 2: Verify App Mode
```bash
# Check Facebook App Dashboard
App Dashboard > Settings > Basic > App Mode
```
- [ ] Is app in Development mode?
- [ ] Are you testing with a user who has NO app role?
- [ ] If yes, add user as Tester or Developer

#### Step 3: Verify redirect_uri
```bash
# Compare authorization URL with Facebook App Settings
Authorization: redirect_uri=http://localhost:3000/callback
App Settings: http://localhost:3000/callback
```
- [ ] Protocol matches (http vs https)?
- [ ] Hostname matches (exact case)?
- [ ] Port matches?
- [ ] Path matches (including trailing slash)?

#### Step 4: Check State Parameter
```bash
# Verify state parameter exists
https://your-app.com/callback?state=abc123&code=xyz789
```
- [ ] Is `state` parameter present?
- [ ] Can you retrieve stored state from session/database?
- [ ] Does stored state match?
- [ ] Has state expired (> 10 minutes)?

#### Step 5: Inspect Network Traffic
Use browser DevTools Network tab:
- [ ] Capture full redirect chain
- [ ] Check if Facebook redirects to your callback
- [ ] Check if callback URL contains `code` initially
- [ ] Check if subsequent redirects lose the `code`

#### Step 6: Test with Different User
- [ ] Test with app Administrator
- [ ] Test with app Developer
- [ ] Test with app Tester
- [ ] Test with non-role user (should fail in Development mode)

#### Step 7: Verify Permissions
```typescript
// Check requested permissions
const scope = [
  'email',
  'public_profile',
  'pages_show_list',
  'pages_read_engagement',
].join(',');
```
- [ ] Are requested permissions valid?
- [ ] Do permissions require Advanced Access?
- [ ] Is app approved for Advanced Access (if in Live mode)?

---

## 8. Common Scenarios & Solutions

### Scenario 1: Works for Admin, Fails for Test User

**Diagnosis**: Test user lacks app role

**Solution**:
1. Go to App Dashboard > App Roles
2. Click "Add Testers"
3. Search for user or enter email
4. User receives invitation email
5. User must accept invitation
6. Wait 1-2 minutes for role to propagate
7. Retry authorization

### Scenario 2: Works Locally, Fails in Production

**Diagnosis**: redirect_uri mismatch or app mode issue

**Solution**:
1. Verify production redirect_uri is in Facebook App Settings
2. Check protocol (https in production, http locally)
3. Verify no trailing slash mismatch
4. Check environment variables are set in production

### Scenario 3: Works in Chrome, Fails in Safari

**Diagnosis**: Browser privacy settings or cookie blocking

**Solution**:
1. Check if Safari blocks third-party cookies
2. Verify redirect_uri is on same domain as app
3. Use SameSite=Lax for OAuth state cookies
4. Test in Safari Private mode

### Scenario 4: Code Present but Token Exchange Fails

**Diagnosis**: Code expired or redirect_uri changed

**Solution**:
1. Exchange code within 10 minutes of issuance
2. Use EXACT same redirect_uri in token exchange
3. Check for clock skew (server time vs Facebook time)

---

## 9. Debugging Tools

### Tool 1: Facebook Access Token Debugger
```
https://developers.facebook.com/tools/debug/accesstoken/
```
- Paste user access token
- View token info, permissions, errors
- Check token expiration

### Tool 2: Facebook Graph API Explorer
```
https://developers.facebook.com/tools/explorer/
```
- Test Graph API calls
- Verify app configuration
- Check permission status

### Tool 3: Browser DevTools Network Tab
- Capture full redirect chain
- Inspect request/response headers
- Check for redirect loops

### Tool 4: Custom Debug Script
```bash
# scripts/debug-facebook-oauth.sh

echo "🔍 Facebook OAuth Configuration Check"
echo "======================================"

echo "✓ Checking environment variables..."
[ -z "$FACEBOOK_APP_ID" ] && echo "❌ FACEBOOK_APP_ID is missing" || echo "✅ FACEBOOK_APP_ID is set"
[ -z "$FACEBOOK_APP_SECRET" ] && echo "❌ FACEBOOK_APP_SECRET is missing" || echo "✅ FACEBOOK_APP_SECRET is set"

echo ""
echo "✓ Checking redirect_uri..."
REDIRECT_URI="http://localhost:3000/api/integrations/facebook/oauth/callback"
echo "   Configured: $REDIRECT_URI"

echo ""
echo "✓ Next Steps:"
echo "   1. Verify redirect_uri matches Facebook App Settings"
echo "   2. Ensure you are testing with a user who has an app role"
echo "   3. Check callback URL for error parameters"
```

---

## 10. Production Monitoring

### Metrics to Track

1. **OAuth Success Rate**
   - Track successful code exchanges vs failures
   - Alert if success rate drops below 95%

2. **Error Distribution**
   - Count of each error type
   - Most common error reasons

3. **User Drop-off**
   - Users who start OAuth but don't complete
   - Time between authorization start and callback

### Example Monitoring Code

```typescript
// src/lib/integrations/facebook/oauth-metrics.ts

export interface OAuthMetrics {
  event: 'oauth_started' | 'oauth_completed' | 'oauth_failed';
  userId?: string;
  storeId?: string;
  errorType?: string;
  duration?: number;
  timestamp: Date;
}

export async function trackOAuthMetric(metric: OAuthMetrics): Promise<void> {
  // Send to analytics service
  await fetch('/api/analytics/oauth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(metric),
  });
  
  // Or use analytics library
  // analytics.track('Facebook OAuth', metric);
}

// Usage
trackOAuthMetric({
  event: 'oauth_failed',
  errorType: 'missing_code',
  timestamp: new Date(),
});
```

---

## 11. Quick Reference

### Environment Variables Required
```env
FACEBOOK_APP_ID=your_app_id
FACEBOOK_APP_SECRET=your_app_secret
NEXT_PUBLIC_BASE_URL=http://localhost:3000  # or production URL
```

### Facebook App Settings Required
- **Valid OAuth Redirect URIs**: All redirect URLs
- **App Domains**: Your domain (production only)
- **Privacy Policy URL**: Required for Live mode
- **Terms of Service URL**: Required for Live mode
- **Data Deletion Request URL**: Required for Live mode

### Minimum App Roles for Testing
- Add yourself as **Developer**
- Add test users as **Testers**
- Invite team members before they test

### Common Error Codes
| Code | Reason | User-Friendly Message |
|------|--------|------------------------|
| `access_denied` | User denied | "Authorization was cancelled" |
| `invalid_request` | Bad request | "Invalid authorization request" |
| `unauthorized_client` | App issue | "App is not authorized" |
| `server_error` | Facebook error | "Service temporarily unavailable" |

### Critical Validations
1. ✅ Check for `error` parameter FIRST
2. ✅ Then check for `code` parameter
3. ✅ Then validate `state` parameter
4. ✅ Use exact same redirect_uri in token exchange

---

## Need More Help?

- **Facebook Developer Community**: https://developers.facebook.com/community/
- **Bug Reports**: https://developers.facebook.com/support/bugs/
- **Platform Status**: https://metastatus.com/
- **App Dashboard**: https://developers.facebook.com/apps

---

**Last Updated**: January 2026  
**Facebook Graph API Version**: v24.0  
**Applies To**: StormCom Next.js 16 application
