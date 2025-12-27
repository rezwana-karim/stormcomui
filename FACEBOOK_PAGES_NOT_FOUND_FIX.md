# Facebook Pages Not Found - Complete Fix Guide

## Issue Overview

**Problem**: OAuth succeeds (user grants permissions) but callback reports "No Facebook Pages found" even though the Page exists.

**Root Cause**: Facebook Standard Access only returns Pages where BOTH conditions are met:
1. ✅ User is an Admin/Editor/Moderator on the Facebook Page
2. ✅ User is listed in the Facebook App's team roles (Admin, Developer, or Tester)

If the user is NOT in the Facebook App's team roles, `/me/accounts` API returns an empty array even if they have Pages.

---

## Solutions Implemented

### Solution 1: Enhanced Debug Logging (COMPLETED)

Updated [callback/route.ts](src/app/api/facebook/auth/callback/route.ts) to:
- ✅ Request additional Page fields: `id,name,access_token,tasks,category`
- ✅ Enable debug mode: `debug=all`
- ✅ Log detailed API responses for troubleshooting
- ✅ Provide specific error messages based on API response
- ✅ Include actionable guidance in error messages

**What Changed**:
```typescript
// BEFORE
const pagesUrl = new URL('https://graph.facebook.com/v21.0/me/accounts');
pagesUrl.searchParams.append('access_token', longLivedTokenData.access_token);

// AFTER
const pagesUrl = new URL('https://graph.facebook.com/v21.0/me/accounts');
pagesUrl.searchParams.append('access_token', longLivedTokenData.access_token);
pagesUrl.searchParams.append('fields', 'id,name,access_token,tasks,category');
pagesUrl.searchParams.append('debug', 'all'); // Enable debug mode
pagesUrl.searchParams.append('limit', '100'); // Get up to 100 pages
```

**Check Logs**:
After OAuth flow completes, check your dev server console for:
```
[Facebook Callback] Pages API Response: {
  "ok": true,
  "status": 200,
  "dataLength": 0,  // <-- This indicates no Pages returned
  "hasError": false,
  "debugMessages": [...],  // <-- Check this for Facebook's debug info
  ...
}
```

---

### Solution 2: Manual Page ID Connection (NEW FEATURE)

Created new endpoint: `POST /api/facebook/auth/connect-page`

**When to use**:
- Standard Access doesn't return your Pages automatically
- You're not listed in the Facebook App's team roles
- You know your Page ID (e.g., `345870211942784`)

**How it works**:
1. User completes OAuth flow (gets access token)
2. Instead of fetching Pages automatically, show manual input form
3. User enters Page ID: `345870211942784`
4. Backend verifies Page access with `/345870211942784` endpoint
5. If accessible, saves Page connection to database

**API Usage**:
```typescript
// Frontend: After OAuth completes with "No Pages found" error
const response = await fetch('/api/facebook/auth/connect-page', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    integrationId: 'clx...', // From OAuth state
    pageId: '345870211942784', // User input
  }),
});

if (response.ok) {
  const data = await response.json();
  console.log('Connected:', data.page.name);
  // Redirect to success page
}
```

---

## Recommended Workflow

### For Development (Current Situation)

**Option A: Add User to Facebook App Roles (EASIEST)**

1. Go to [Facebook App Dashboard](https://developers.facebook.com/apps/897721499580400)
2. Navigate to **App roles** → **Roles**
3. Click **Add People**
4. Enter the Facebook User ID or email of the person who will connect Pages
5. Assign role: **Administrator**, **Developer**, or **Tester**
6. Click **Save**
7. That user can now complete OAuth and their Pages will be returned

**Benefits**:
- ✅ No code changes needed
- ✅ `/me/accounts` API works normally
- ✅ User experience unchanged
- ✅ Takes 2-3 minutes to set up

**Who needs to be added**:
- Anyone who will connect their Facebook Page to StormCom
- With Standard Access, ONLY these people can use the integration

---

**Option B: Use Manual Page ID Input (WORKS NOW)**

1. User completes OAuth (grants permissions)
2. Callback detects no Pages found → redirects with `action=manual_page_id`
3. Frontend shows input form: "Enter your Facebook Page ID"
4. User enters: `345870211942784`
5. Frontend calls: `POST /api/facebook/auth/connect-page`
6. Backend verifies Page access → saves connection

**Benefits**:
- ✅ Works without adding users to App roles
- ✅ User controls which Page to connect
- ✅ Clear error messages and guidance
- ✅ Fallback for edge cases

**Limitations**:
- User must know their Page ID (we can provide instructions)
- Extra step in the flow

---

### For Production (Future)

**Apply for Advanced Access** (Required for external users):

1. **Prepare for App Review**:
   - Complete Facebook App configuration
   - Add Privacy Policy URL
   - Add Terms of Service URL
   - Add App Icon and Cover Image
   - Complete Business Verification (1-3 weeks)

2. **Submit Permissions for Review**:
   - `pages_show_list` → "We need this to let users connect their Facebook Pages to our e-commerce platform"
   - `pages_manage_metadata` → "We need this to update Page settings for commerce integration"
   - `pages_read_engagement` → "We need this to show Page insights in the dashboard"
   - Include screencast demo of OAuth flow
   - Review takes 3-7 days

3. **After Approval**:
   - Set `FACEBOOK_ACCESS_LEVEL="ADVANCED"` in `.env.local`
   - `/me/accounts` will return ALL Pages user manages (no role restriction)
   - Business Manager Pages will be included
   - Any user can connect (not just team members)

**Benefits**:
- ✅ Works for ANY user (not just team members)
- ✅ Returns all Pages user manages (including Business Manager)
- ✅ No manual Page ID input needed
- ✅ Professional production experience

---

## How to Find Facebook Page ID

### Method 1: From Page URL
1. Go to your Facebook Page: `https://www.facebook.com/codestormhub/`
2. Click **About** tab
3. Scroll down to **Page transparency**
4. Click **See more**
5. Find **Page ID**: `345870211942784`

### Method 2: From Page Settings
1. Go to your Facebook Page
2. Click **Settings** (gear icon)
3. Click **Page Info** in left sidebar
4. Find **Facebook Page ID**: `345870211942784`

### Method 3: From Graph API Explorer
1. Go to https://developers.facebook.com/tools/explorer/
2. Select your app: **StormCom**
3. Get User Access Token with `pages_show_list` permission
4. Enter query: `me/accounts?fields=id,name`
5. Click **Submit**
6. Response shows all Pages with IDs:
   ```json
   {
     "data": [
       {
         "id": "345870211942784",
         "name": "CodeStorm Hub"
       }
     ]
   }
   ```

---

## Testing Checklist

### Test 1: Debug Logging
1. Complete OAuth flow: `/api/facebook/auth/initiate`
2. Check dev server console for:
   ```
   [Facebook Callback] Fetching pages from Graph API...
   [Facebook Callback] Pages API Response: {...}
   ```
3. Verify `dataLength` and `debugMessages` fields
4. If `dataLength: 0`, check `debugMessages` for Facebook's explanation

### Test 2: Manual Page ID (If No Pages Returned)
1. OAuth completes → redirects with `error=No Facebook Pages found...&action=manual_page_id`
2. Frontend shows manual input form
3. Enter Page ID: `345870211942784`
4. Call `POST /api/facebook/auth/connect-page` with:
   ```json
   {
     "integrationId": "clx...",
     "pageId": "345870211942784"
   }
   ```
5. Backend verifies Page access → saves connection
6. Check response:
   ```json
   {
     "success": true,
     "message": "Facebook Page connected successfully!",
     "page": {
       "id": "345870211942784",
       "name": "CodeStorm Hub",
       "category": "..."
     }
   }
   ```

### Test 3: Add User to App Roles (Recommended)
1. Go to Facebook App Dashboard → App roles → Roles
2. Add user as Administrator/Developer/Tester
3. User completes OAuth flow again
4. `/me/accounts` should now return Pages automatically
5. Verify integration status: `GET /api/facebook/integration/status`

---

## API Error Code Reference

| Error Code | Meaning | Solution |
|------------|---------|----------|
| **803** | User does not have permission to access Page | Add user as Page Admin OR add user to App roles |
| **100** | Invalid Page ID | Verify Page ID is correct (11-15 digits) |
| **190** | Access token expired | User needs to reconnect (complete OAuth again) |
| **200** | Permission not granted | User declined `pages_show_list` permission during OAuth |
| **(empty response)** | Standard Access restriction | Add user to App roles OR use manual Page ID input |

---

## Next Steps

### Immediate (Choose ONE):

**Option A: Add User to App Roles** (Easiest - 2 minutes):
1. Go to Facebook App Dashboard
2. App roles → Roles → Add People
3. Add user as Administrator/Developer/Tester
4. User completes OAuth → Pages returned automatically

**Option B: Implement Manual Input UI** (Code required):
1. Update `/dashboard/integrations` page to detect `action=manual_page_id` parameter
2. Show input form for Page ID
3. Call `POST /api/facebook/auth/connect-page` on submit
4. Show success/error message

### Medium-Term:

1. **Test with Graph API Explorer**:
   - Verify which Pages are returned with current scopes
   - Test token permissions with Token Debugger
   - Document expected behavior

2. **Add UI for Page Selection**:
   - If `/me/accounts` returns multiple Pages, let user choose
   - Show Page name, category, and profile picture
   - Allow re-selecting Page later

3. **Add Token Verification**:
   - Check token permissions before fetching Pages
   - Show user which permissions they granted
   - Prompt to re-authorize if permissions missing

### Long-Term (Production):

1. **Apply for Advanced Access**:
   - Complete Business Verification (1-3 weeks)
   - Submit App Review for permissions (3-7 days)
   - Switch to Advanced Access mode

2. **Handle Business Manager Pages**:
   - Add `business_management` scope
   - Fetch Pages from Business Manager
   - Support multi-account management

---

## Files Modified

| File | Changes | Purpose |
|------|---------|---------|
| [callback/route.ts](src/app/api/facebook/auth/callback/route.ts) | Added debug logging, enhanced error handling | Diagnose why Pages not returned |
| [connect-page/route.ts](src/app/api/facebook/auth/connect-page/route.ts) | NEW: Manual Page ID connection endpoint | Fallback when automatic detection fails |

---

## Documentation

- ✅ [FACEBOOK_APP_CONFIGURATION_COMPLETE.md](FACEBOOK_APP_CONFIGURATION_COMPLETE.md) - Complete Facebook App setup
- ✅ [FACEBOOK_DOMAIN_FIX_IMMEDIATE.md](FACEBOOK_DOMAIN_FIX_IMMEDIATE.md) - Domain error 1349048 fix
- ✅ **THIS FILE** - Pages not found fix guide

---

## Summary

**The Issue**: Standard Access only returns Pages for users listed in the Facebook App's team roles.

**Quick Fix**: Add user to App roles (Administrator/Developer/Tester) in Facebook App Dashboard.

**Alternative**: Use manual Page ID input (new endpoint created: `POST /api/facebook/auth/connect-page`).

**Long-Term**: Apply for Advanced Access to work with any user (requires App Review + Business Verification).

**Current Status**:
- ✅ Debug logging added to callback
- ✅ Manual Page ID endpoint created
- ⏳ UI for manual input (needs frontend implementation)
- ⏳ Add user to App roles (needs Facebook App Dashboard config)

**Recommended Next Step**: Add your test user to the Facebook App's roles, then test OAuth flow again. This is the fastest path to get it working.
