# Quick Fix: Re-Authenticate Facebook (2 Minutes)

## 🎯 The Problem
Your Facebook Page (CodeStorm Hub) is managed through Business Manager. Since 2023, Facebook requires `business_management` permission to access these Pages via API.

## ✅ The Solution
**Re-authenticate** to grant the new permission. The code is already updated!

---

## 📋 Quick Steps

### 1. Start Dev Server
```bash
npm run dev
```

### 2. Reconnect Facebook
1. Open: `http://localhost:3000/dashboard/integrations`
2. Click **"Connect Facebook"** (or delete existing and reconnect)
3. Facebook OAuth prompt appears
4. Look for: **"Allow access to Business Manager?"** prompt
5. Click **"Allow"** or **"Continue"**
6. Complete flow

### 3. Verify Success
Check your dev server console:
```
[Facebook Callback] Successfully fetched 1 pages
```

**If you see this** → ✅ Fixed!

---

## 🧪 Debug (If Still Failing)

### Check Token Permissions
```bash
# Get your integration ID from database or previous OAuth attempt
curl "http://localhost:3000/api/facebook/debug/token?integrationId=YOUR_ID"
```

**Look for**:
```json
{
  "permissions": {
    "hasBusinessManagement": true  // ✅ Must be true
  }
}
```

If `false` → Re-authenticate didn't grant permission. Try these:

1. **Revoke app access first**:
   - Go to: https://www.facebook.com/settings?tab=applications
   - Find "StormCom" → Click "Remove"
   - Now reconnect from your app

2. **Check Facebook App mode**:
   - Go to: https://developers.facebook.com/apps/897721499580400/settings/basic/
   - Ensure app is in "Live" mode (not "Development")

3. **Verify Business Manager ownership**:
   - Go to: https://business.facebook.com/
   - Confirm CodeStorm Hub Page is listed
   - Confirm you're Admin on the Page

---

## 🎯 Test Alternative Methods
```bash
# This tests 4 different ways to fetch your Page
curl "http://localhost:3000/api/facebook/debug/fetch-pages?integrationId=YOUR_ID&pageId=345870211942784"
```

**Expected**:
```json
{
  "summary": {
    "recommendation": "Success! /me/accounts is working correctly."
  },
  "methods": {
    "method1_me_accounts": {
      "success": true,
      "pagesCount": 1
    }
  }
}
```

---

## 📖 Full Documentation
- [FACEBOOK_BUSINESS_MANAGEMENT_FIX.md](FACEBOOK_BUSINESS_MANAGEMENT_FIX.md) - Complete guide
- [FACEBOOK_PAGES_NOT_FOUND_FIX.md](FACEBOOK_PAGES_NOT_FOUND_FIX.md) - Alternative approaches

---

## 💡 Why This Happens
- CodeStorm Hub is in **Business Manager** (not personal Page)
- Facebook requires `business_management` permission for these Pages (since 2023)
- Your old token doesn't have this permission
- Re-authenticating grants it

---

## ⏱️ Time Required
**2-3 minutes** to re-authenticate and verify

---

## ✅ What's Already Done
- ✅ `business_management` scope added to OAuth
- ✅ Token validation added to callback
- ✅ Debug endpoints created
- ✅ Error handling improved
- ✅ Documentation created

**You just need to**: Re-authenticate!

---

## 🚀 After Fix
Once working, your integration will:
- ✅ Fetch CodeStorm Hub Page automatically
- ✅ Create Facebook Product Catalog
- ✅ Sync products to Facebook
- ✅ Receive orders from Facebook Shop
- ✅ Handle webhooks for real-time updates

---

**Questions?** Check debug endpoints or full documentation above.
