# 🔐 Super Admin Login - Quick Start

## ✅ Your Account is Ready!

```
✅ Email: admin@example.com
✅ Password: Admin@123
✅ Status: APPROVED
✅ Password Hash: Set
✅ Email Verified: Yes
```

All credentials are configured and ready to use!

---

## 🚀 How to Login

### Step 1: Start Dev Server
```bash
npm run dev
```

Wait for:
```
✓ ready on 0.0.0.0:3000
```

### Step 2: Go to Login Page
```
http://localhost:3000/login
```

### Step 3: Choose Login Method

**Option A: Email/Password** ✅ (Recommended for Super Admin)
```
1. Click "Email/Password" tab
2. Email: admin@example.com
3. Password: Admin@123
4. Click "Sign In"
```

**Option B: Magic Link** (Alternative)
```
1. Click "Email Magic Link" tab
2. Email: admin@example.com
3. Click "Send Link"
4. Check email for link
5. Click link to login
```

### Step 4: Access Admin Dashboard
After login, you'll see:
```
✅ Welcome back!
→ Redirected to /dashboard
→ Can access admin features
```

---

## ❌ If Login Still Fails

### Check 1: Browser Cache
```
1. Press: Ctrl + Shift + Delete
2. Select "Cookies and cached images"
3. Click "Clear data"
4. Refresh: F5
```

### Check 2: Dev Server Logs
```bash
npm run dev
# Look for errors like:
# ❌ Can't reach database
# ❌ Authentication failed
```

### Check 3: Try Magic Link
```
1. Go to /login
2. Click "Email Magic Link" tab
3. Enter: admin@example.com
4. Check terminal for link (if email not setup)
# In terminal output, find:
# [auth] Dev magic link for admin@example.com: http://...
# Copy link and open in browser
```

### Check 4: Diagnose Account
```bash
node diagnose-login.mjs
```

This will show:
```
✅ User found: admin@example.com
✅ Password is correct
✅ Account status: APPROVED
✅ Is super admin: Yes
```

---

## 🔧 Reset Password

If you need to reset or change the password:

```bash
node setup-super-admin.mjs
```

This will:
1. Hash a new password
2. Update in database
3. Show login credentials

---

## 📋 Login Credentials

| Field | Value |
|-------|-------|
| Email | `admin@example.com` |
| Password | `Admin@123` |
| Account Type | Super Admin |
| Status | APPROVED |
| Can Access Admin Dashboard | ✅ Yes |

---

## 🎯 After Login - What You Can Do

✅ Access `/admin/dashboard`
✅ Approve store requests
✅ Manage users and accounts
✅ View all stores and subscriptions
✅ Access analytics
✅ Manage payment settings
✅ Export reports

---

## ⚠️ Security Notes

- Change `Admin@123` in production environments
- Keep `.env.local` with NEXTAUTH_SECRET secure
- Enable 2FA for super admin accounts (when implemented)
- Never share admin credentials

---

## 📞 Still Having Issues?

### Database Check
```bash
# Verify user exists and has correct settings
psql $DATABASE_URL
SELECT email, isSuperAdmin, accountStatus FROM "User" 
WHERE email = 'admin@example.com';
```

Output should be:
```
       email       | isSuperAdmin | accountStatus
─────────────────────────────────────────────────
admin@example.com | t           | APPROVED
```

### Environment Variables Check
```bash
# Verify required env vars are set
cat .env.local | grep -E "NEXTAUTH|DATABASE"
```

Should show:
```
NEXTAUTH_SECRET=...
NEXTAUTH_URL=http://localhost:3000
DATABASE_URL=postgresql://...
```

### Terminal Output Check
When running `npm run dev`, you should see:
```
➜  Local:   http://localhost:3000
✓ All checks passed
```

NOT:
```
✗ Database connection failed
✗ NEXTAUTH_SECRET is missing
```

---

## 🎓 Alternative: Use Magic Link

If password login is problematic, use Magic Link:

1. **Make sure email is configured:**
   ```bash
   # Check .env.local
   RESEND_API_KEY=re_...
   EMAIL_FROM=...
   ```

2. **If no email configured:**
   - Dev mode logs link to terminal
   - Look for line like:
   ```
   [auth] Dev magic link for admin@example.com: http://localhost:3000/api/auth/callback/email?token=...
   ```
   - Copy and open in browser

3. **If email is configured:**
   - Check your email inbox
   - Click the login link sent by the system

---

## ✨ Success Indicators

After successful login, you should see:

```
✅ Toast notification: "Welcome back!"
✅ Redirected to /dashboard
✅ Shows your name: "Super Admin"
✅ Sidebar shows admin options
✅ Can see all stores and users
```

---

**Status**: ✅ Ready to Login  
**Credentials Verified**: ✅ Yes  
**Database Status**: ✅ Good  
**Session Manager**: ✅ Configured  

**You're all set! Login now at:** http://localhost:3000/login 🚀
