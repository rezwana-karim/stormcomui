# How to Add a Tester to Your Facebook App (Visual Guide)

This guide shows you exactly how to add your Facebook account as a Tester so you can test the StormCom Facebook integration.

---

## 🎯 Quick Summary

**Problem**: OAuth returns `error=missing_params` (no authorization code)  
**Solution**: Add your Facebook account as a Tester in the app  
**Time Required**: 2-3 minutes  
**Result**: You can successfully connect Facebook integration

---

## 📋 Prerequisites

- [ ] You have access to the Facebook App Dashboard
- [ ] You know the App ID: `897721499580400` (for StormCom)
- [ ] You have the Facebook account you want to use for testing
- [ ] StormCom dev server is running: `npm run dev`

---

## 🚀 Step-by-Step Instructions

### Step 1: Open Facebook App Dashboard

1. Open your browser
2. Go to: **https://developers.facebook.com/apps**
3. Log in with your Facebook account (if not already logged in)
4. You should see the app list

**Expected Result**: You see your apps dashboard

---

### Step 2: Select Your App

1. Find the app with ID: `897721499580400`
2. Click on the app card to open it

**Expected Result**: You're now in the app dashboard with a left sidebar menu

---

### Step 3: Navigate to App Roles

1. Look at the left sidebar menu
2. Scroll down to find **"App Roles"** (under "Settings" section)
3. Click on **"App Roles"**

**Expected Result**: You see tabs: Admins | Developers | Testers | Analysts

---

### Step 4: Open Testers Tab

1. Click on the **"Testers"** tab
2. You should see:
   - Current testers list (might be empty)
   - An **"Add Testers"** button

**Expected Result**: Testers page is showing

---

### Step 5: Add Tester

1. Click the **"Add Testers"** button
2. A dialog/form appears
3. Enter the Facebook account you want to test with:
   - Type the person's **name**
   - OR type their **email**
   - OR type their **Facebook username**
4. Facebook will show suggestions as you type
5. Click on the correct account from the suggestions
6. Click **"Submit"** or **"Add"**

**Expected Result**: Person appears in the Testers list with status "Invited"

---

### Step 6: Accept Invitation (As the Tester)

Now switch to the Facebook account you just invited:

#### Option A: Via Facebook Notifications
1. Log into Facebook with the invited account
2. Look for a notification (bell icon)
3. Find the app invitation notification
4. Click **"Accept"** or **"Confirm"**

#### Option B: Via Direct Link
1. Log into Facebook with the invited account
2. Go to: `https://developers.facebook.com/apps/{APP_ID}/roles/test-users/`
3. Replace `{APP_ID}` with `897721499580400`
4. Click **"Accept"** on the invitation

**Expected Result**: Status changes from "Invited" to "Accepted" or checkmark appears

---

### Step 7: Wait for Propagation

**Important**: Wait **1-2 minutes** for Facebook to update its systems

During this time:
- ☕ Get coffee
- 🧹 Clear browser cache/cookies
- 🔄 Optionally restart your browser

---

### Step 8: Verify Settings (One-Time Check)

While you're in the Facebook App Dashboard, verify these settings:

#### 8.1 Check OAuth Redirect URIs

1. Go to: **Facebook Login** → **Settings** (in left sidebar)
2. Find: **Valid OAuth Redirect URIs**
3. Verify this URL is listed:
   ```
   http://localhost:3000/api/integrations/facebook/oauth/callback
   ```
4. If not listed, click **"Add"** and paste the URL
5. Click **"Save Changes"**

#### 8.2 Check App Domains

1. Go to: **Settings** → **Basic** (in left sidebar)
2. Find: **App Domains**
3. Verify `localhost` is listed
4. If not, add it and click **"Save Changes"**

---

### Step 9: Test the Integration

Now test the OAuth flow in StormCom:

1. Open: **http://localhost:3000/login**
2. Log in with StormCom credentials:
   - Email: `owner@example.com`
   - Password: `Test123!@#`
3. Navigate to: **Dashboard** → **Integrations** → **Facebook**
4. Click: **"Connect Facebook Page"**
5. You'll be redirected to Facebook
6. Log in with the Facebook account (the one you added as Tester)
7. Accept the permissions
8. Select a Page (if you manage multiple)
9. Click **"Continue"** or **"OK"**

**Expected Result**: You're redirected back to StormCom with success message!

---

## ✅ Success Indicators

You'll know it worked when:

1. **URL shows success**:
   ```
   http://localhost:3000/dashboard/integrations/facebook?success=true&page=Your+Page+Name
   ```

2. **Page shows**:
   - Green success banner
   - Connected Facebook Page name
   - Integration status: "Active"

3. **Database contains**:
   - New `FacebookIntegration` record
   - Encrypted access tokens
   - Page information

---

## ❌ Common Issues & Solutions

### Issue 1: Still Getting `error=missing_params`

**Causes**:
- Tester invitation not accepted yet
- Not enough time passed (< 2 minutes)
- Using wrong Facebook account

**Solutions**:
1. Verify Tester status shows "Accepted" (not "Invited")
2. Wait another minute
3. Clear browser cookies/cache
4. Ensure you're logging into Facebook with the Tester account

---

### Issue 2: Can't Find "App Roles" in Sidebar

**Cause**: You might not have admin access to the app

**Solution**:
1. Verify you're logged into the correct Facebook account
2. Check if you're an Admin or Developer of the app
3. Ask the app owner to add you as an Admin first

---

### Issue 3: "Add Testers" Button is Disabled

**Cause**: App might be in Live mode or you lack permissions

**Solutions**:
1. Check app mode: **Settings** → **Advanced** → App Mode should be "Development"
2. Verify you have Admin/Developer role
3. Check if you've reached the 100 Tester limit (unlikely)

---

### Issue 4: Facebook Shows "URL Blocked" Error

**Cause**: Redirect URI not whitelisted

**Solution**:
1. Go to: **Facebook Login** → **Settings**
2. Add to **Valid OAuth Redirect URIs**:
   ```
   http://localhost:3000/api/integrations/facebook/oauth/callback
   ```
3. Save changes
4. Wait 30 seconds
5. Try again

---

## 📊 Verification Checklist

Use this checklist to verify everything is set up correctly:

- [ ] Facebook account added as Tester in App Dashboard
- [ ] Tester invitation accepted (status shows "Accepted")
- [ ] Waited at least 2 minutes after accepting
- [ ] `http://localhost:3000/api/integrations/facebook/oauth/callback` is in Valid OAuth Redirect URIs
- [ ] `localhost` is in App Domains
- [ ] StormCom dev server is running (`npm run dev`)
- [ ] Browser cache cleared
- [ ] Using the correct Facebook account to log in during OAuth
- [ ] Manage at least one Facebook Page

If all checkboxes are checked and it still doesn't work, see the full troubleshooting guide: `OAUTH_DEVELOPMENT_MODE_TROUBLESHOOTING.md`

---

## 🎓 Understanding Tester Roles

### What Testers Can Do

- ✅ Test the app in Development mode
- ✅ Authorize the app with their Facebook account
- ✅ See all permission dialogs
- ✅ Use all app features as a real user would
- ✅ Access test pages/accounts associated with the app

### What Testers Cannot Do

- ❌ Access the app's source code
- ❌ Modify app settings
- ❌ See other testers
- ❌ Invite other testers
- ❌ Access analytics or insights
- ❌ Submit the app for review

### Difference from Admin/Developer

| Feature | Admin | Developer | Tester |
|---------|-------|-----------|--------|
| Modify app settings | ✅ Yes | ✅ Yes | ❌ No |
| Test in Development mode | ✅ Yes | ✅ Yes | ✅ Yes |
| Access app dashboard | ✅ Yes | ✅ Yes | ❌ No |
| Submit for App Review | ✅ Yes | ❌ No | ❌ No |
| Manage roles | ✅ Yes | ❌ No | ❌ No |

**For testing only**: Use Tester role  
**For development work**: Use Developer role  
**For app management**: Use Admin role

---

## 🔗 Quick Links

- [Facebook App Dashboard](https://developers.facebook.com/apps)
- [App Roles Documentation](https://developers.facebook.com/docs/development/build-and-test/app-roles)
- [StormCom Local Dashboard](http://localhost:3000/dashboard)
- [Facebook Integration Settings](http://localhost:3000/settings/integrations/facebook)

---

## 📞 Need Help?

If you're still having issues after following this guide:

1. **Check the detailed troubleshooting guide**:
   - `docs/facebook-meta-docs/OAUTH_DEVELOPMENT_MODE_TROUBLESHOOTING.md`

2. **Review browser console**:
   - Press `F12` → Console tab
   - Look for red error messages

3. **Check server logs**:
   - Look at terminal where `npm run dev` is running
   - Search for "OAuth" or "Facebook" errors

4. **Verify environment variables**:
   - Open `.env` file
   - Ensure `FACEBOOK_APP_ID` matches: `897721499580400`
   - Ensure `NEXTAUTH_URL` is: `http://localhost:3000`

---

## 🎉 Success!

Once you've added your Facebook account as a Tester and successfully connected:

**Next Steps**:
1. Test product sync: Create a product in StormCom → Sync to Facebook
2. Test orders: Import orders from Facebook Shop
3. Test Messenger: Send a message to your Page
4. Test Conversions API: Track events from your storefront

**Happy Testing! 🚀**
