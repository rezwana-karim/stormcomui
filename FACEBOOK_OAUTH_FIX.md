# Facebook OAuth - Quick Fix Summary

## 🚨 Two Issues Found

### Issue 1: Invalid Scopes ❌
**Error**: `Invalid Scopes: email, commerce_account_read_orders, commerce_account_manage_orders`

**Root Cause**: Your Facebook App only has **Standard Access** (works for team members only), but the code was requesting **Advanced Access** scopes (requires app review).

### Issue 2: Wrong Redirect URI ❌
**Error**: OAuth URL shows `localhost:3000` instead of `www.codestormhub.live`

**Root Cause**: `NEXT_PUBLIC_APP_URL` environment variable not set on production deployment platform.

---

## ✅ Fixes Implemented

### 1. Added Environment-Based Scope Selection
```bash
# .env or production environment variables
FACEBOOK_ACCESS_LEVEL="STANDARD"  # or "ADVANCED"
```

**Standard Access** (Works Now):
- ✅ No app review needed
- ✅ Works for team members (admins/developers/testers)
- ⚠️ Cannot be used by external users
- 🎯 Perfect for testing

**Advanced Access** (Production):
- ❌ Requires Facebook App Review (3-7 days)
- ❌ Requires Business Verification (1-3 weeks)
- ✅ Works with any user
- ✅ Full commerce features
- 🎯 Required for production

### 2. Fixed Redirect URI Logic
Now checks environment variables in order:
1. `NEXT_PUBLIC_APP_URL` (production) ← **Use this**
2. `NEXTAUTH_URL` (fallback)
3. `localhost:3000` (development)

### 3. Replaced Deprecated Scope
- ❌ Old: `instagram_basic` (deprecated)
- ✅ New: `instagram_business_basic`

---

## 🚀 Immediate Action Required

### For Production Deployment (Vercel/Other Platform):

#### Step 1: Set Environment Variables
Add these to your deployment platform:

```bash
# CRITICAL - Set this on your deployment platform
NEXT_PUBLIC_APP_URL="https://www.codestormhub.live"

# Start with STANDARD access for testing
FACEBOOK_ACCESS_LEVEL="STANDARD"

# Existing variables (verify these are set)
FACEBOOK_APP_ID="897721499580400"
FACEBOOK_APP_SECRET="17547258a5cf7e17cbfc73ea701e95ab"
```

**Vercel**:
```bash
vercel env add NEXT_PUBLIC_APP_URL
# Enter: https://www.codestormhub.live

vercel env add FACEBOOK_ACCESS_LEVEL
# Enter: STANDARD
```

#### Step 2: Add Yourself as Facebook App Tester
1. Go to [Facebook App Dashboard](https://developers.facebook.com/apps/897721499580400)
2. Go to **Roles** tab
3. Add your account as **Developer** or **Tester**
4. Accept the invitation

#### Step 3: Add Production Redirect URI
1. Go to **Settings** → **Basic**
2. Under "Valid OAuth Redirect URIs", add:
   ```
   https://www.codestormhub.live/api/facebook/auth/callback
   ```
3. Save changes

#### Step 4: Redeploy
```bash
git add .
git commit -m "fix: Facebook OAuth scopes and redirect URI"
git push origin copilot/integrate-facebook-shop-again

# Or trigger Vercel redeploy
vercel --prod
```

#### Step 5: Test
1. Go to: `https://www.codestormhub.live/dashboard/integrations`
2. Click "Connect Facebook Page"
3. Should now see OAuth dialog with correct redirect URI
4. Should see ONLY these scopes (Standard Access):
   - email
   - public_profile
   - pages_show_list
   - pages_manage_metadata
   - pages_read_engagement
5. Grant permissions (works because you're a Developer/Tester)
6. Successfully connect Page you own

---

## 📋 Next Steps for Production

### Phase 1: Testing (This Week)
- ✅ Use Standard Access
- ✅ Test with team members only
- ✅ Verify OAuth flow works
- ✅ Connect test Facebook Pages

### Phase 2: Business Verification (Week 1-2)
1. Go to [Facebook App Dashboard](https://developers.facebook.com/apps/897721499580400)
2. Go to **Settings** → **Business Verification**
3. Submit business documents:
   - Business registration
   - Tax documents
   - Proof of address
4. Wait 1-3 weeks for approval

### Phase 3: Request Advanced Access (Week 2-3)
1. Go to **App Review** → **Permissions and Features**
2. Request Advanced Access for these permissions:
   - `email` ⭐
   - `business_management` ⭐ (request first - gateway permission)
   - `catalog_management`
   - `commerce_account_read_orders`
   - `commerce_account_manage_orders`
   - `pages_show_list`
   - `pages_manage_metadata`
   - `pages_read_engagement`
   - `pages_messaging`
   - `instagram_business_basic`
   - `instagram_content_publish`

3. For each permission:
   - Explain use case in detail
   - Provide screencast of OAuth flow
   - Show how you'll use the permission
   - Mention dependencies (e.g., "business_management needed for catalog_management")

4. Wait 3-7 days for approval (per permission)

### Phase 4: Production Launch (Week 4+)
1. After all permissions approved, update environment:
   ```bash
   FACEBOOK_ACCESS_LEVEL="ADVANCED"
   ```
2. Redeploy
3. Test with non-team member account
4. Launch to all users! 🎉

---

## 📊 Timeline

| Phase | Duration | Status |
|-------|----------|--------|
| Fix & Deploy | Today | ⏳ In Progress |
| Testing (Standard) | 1 week | ⏳ Next |
| Business Verification | 1-3 weeks | 🔜 Soon |
| Advanced Access Review | 3-7 days | 🔜 After verification |
| Production Ready | 4-6 weeks | 🎯 Goal |

---

## 🔍 Verification Checklist

### After Deployment:
- [ ] Check production logs show: `[Facebook OAuth] Redirect URI: https://www.codestormhub.live/...`
- [ ] Check production logs show: `[Facebook OAuth] Initiating with STANDARD access level`
- [ ] OAuth URL no longer shows `localhost:3000`
- [ ] OAuth dialog shows only 5 scopes (not 11)
- [ ] Can successfully connect Page as team member
- [ ] Error message gone: "Invalid Scopes" ✅

### Before Production Launch:
- [ ] Business Verification complete
- [ ] All 11 scopes have Advanced Access
- [ ] Set `FACEBOOK_ACCESS_LEVEL="ADVANCED"`
- [ ] Tested with non-team member account
- [ ] All commerce features working

---

## 📚 Documentation

See full setup guide: [docs/FACEBOOK_OAUTH_SETUP.md](docs/FACEBOOK_OAUTH_SETUP.md)

---

## ❓ Common Questions

**Q: Can I test commerce features in Standard Access?**  
A: No. Commerce scopes (`catalog_management`, `commerce_account_*`) require Advanced Access. Test basic Page connection first.

**Q: How long does Advanced Access approval take?**  
A: 3-7 days per permission after Business Verification is complete (1-3 weeks).

**Q: Can I skip Standard Access and go straight to Advanced?**  
A: No. Use Standard Access for testing while waiting for Business Verification and Advanced Access approval.

**Q: What if I get "This content isn't available" error?**  
A: Make sure you're added as Developer/Tester in the Facebook App and the redirect URI is whitelisted.

**Q: Do I need to change code to switch between Standard and Advanced?**  
A: No! Just change `FACEBOOK_ACCESS_LEVEL` environment variable and redeploy.

---

**Need help?** Check the full documentation or Facebook Developer Community.
