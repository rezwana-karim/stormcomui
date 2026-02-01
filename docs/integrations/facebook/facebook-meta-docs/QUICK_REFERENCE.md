# Facebook OAuth Quick Reference Card

**Issue**: OAuth returns `error=missing_params`  
**Fix**: Add Facebook account as Tester  
**Time**: 5 minutes

---

## 🚀 Quick Fix (3 Steps)

### 1️⃣ Add Tester (2 min)
1. Go to: https://developers.facebook.com/apps
2. Select app `897721499580400`
3. **App Roles** → **Testers** → **Add Testers**
4. Enter your Facebook email/name
5. Submit

### 2️⃣ Accept Invitation (1 min)
1. Log into Facebook (invited account)
2. Check notifications
3. Accept Tester role
4. Wait 2 minutes ⏱️

### 3️⃣ Test (2 min)
1. http://localhost:3000/login
2. Email: `owner@example.com` | Password: `Test123!@#`
3. **Dashboard** → **Integrations** → **Facebook**
4. **Connect Facebook Page**
5. Log into Facebook (use Tester account)
6. Accept permissions

---

## ✅ Success Checklist

Before testing:
- [ ] Facebook account added as Tester
- [ ] Tester invitation accepted
- [ ] Waited 2+ minutes
- [ ] Browser cache cleared
- [ ] Dev server running: `npm run dev`

After OAuth redirect:
- [ ] URL shows: `?success=true&page=...`
- [ ] Green success banner visible
- [ ] Page name displayed
- [ ] No error in browser console

---

## 🔧 Configuration (One-Time)

### Redirect URIs
Location: **Facebook Login** → **Settings**

Must include:
```
http://localhost:3000/api/integrations/facebook/oauth/callback
```

### App Domains
Location: **Settings** → **Basic**

Must include:
```
localhost
```

---

## 🐛 Quick Debug

### Still getting `missing_params`?

```bash
# 1. Verify Tester status
# Go to: developers.facebook.com/apps/{APP_ID}/roles/test-users/
# Status should be "Accepted" (not "Invited")

# 2. Check server logs
npm run dev
# Look for: "Facebook OAuth silent failure"

# 3. Clear everything
# Browser: F12 → Application → Clear storage
# Restart: npm run dev

# 4. Wait longer
# Facebook propagation can take 2-3 minutes
```

### Getting different error?

| Error | Cause | Fix |
|-------|-------|-----|
| `unauthorized_user` | Not a Tester | Add as Tester + wait |
| `access_denied` | User clicked Cancel | Try again, click Accept |
| `invalid_state` | State token expired | Clear cookies, try again |
| URL blocked | Redirect URI not whitelisted | Add to Valid OAuth Redirect URIs |

---

## 📝 Important Notes

- **Development Mode**: Only Admins, Developers, Testers, Analysts can authorize
- **Wait Time**: Role changes take 1-2 minutes to propagate
- **Account**: Use the SAME Facebook account you added as Tester
- **Page Required**: Must manage at least one Facebook Page
- **Clear Cache**: Always clear browser cache after config changes

---

## 🎯 Test Credentials

**StormCom Dashboard**:
- Email: `owner@example.com`
- Password: `Test123!@#`

**Facebook App**:
- App ID: `897721499580400`
- Dashboard: https://developers.facebook.com/apps

**Test URLs**:
- Login: http://localhost:3000/login
- Integrations: http://localhost:3000/dashboard/integrations/facebook
- Settings: http://localhost:3000/settings/integrations/facebook

---

## 📚 Full Guides

Detailed instructions:
- **Step-by-step with screenshots**: `docs/facebook-meta-docs/HOW_TO_ADD_TESTER.md`
- **Technical troubleshooting**: `docs/facebook-meta-docs/OAUTH_DEVELOPMENT_MODE_TROUBLESHOOTING.md`
- **Implementation summary**: `docs/facebook-meta-docs/FACEBOOK_OAUTH_FIX_SUMMARY.md`

---

## 💬 Common Questions

**Q: Can I skip adding as Tester?**  
A: No. Development mode REQUIRES it. Alternative: Switch app to Live mode (requires App Review).

**Q: How many Testers can I add?**  
A: Up to 100 per app.

**Q: Do Testers have access to my code?**  
A: No. They can only test the app, not view/edit settings.

**Q: Can I use a test Facebook account?**  
A: Yes! Create test users in App Dashboard → Roles → Test Users.

**Q: How long does App Review take if I want to go Live?**  
A: Typically 2-7 days after submission.

---

## 🆘 Still Stuck?

1. Read: `OAUTH_DEVELOPMENT_MODE_TROUBLESHOOTING.md`
2. Check browser console (F12)
3. Check server logs
4. Verify `.env` has correct `FACEBOOK_APP_ID`
5. Ensure you manage a Facebook Page

---

**Last Updated**: January 18, 2026  
**Print this card and keep it handy during testing! 🖨️**
