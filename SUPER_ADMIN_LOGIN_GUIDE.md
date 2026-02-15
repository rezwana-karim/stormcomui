# Super Admin Login Troubleshooting Guide

## ✅ Quick Setup - Super Admin Login

### Step 1: Run Setup Script
```bash
node setup-super-admin.mjs
```

**Output:**
```
✅ Super admin user updated:
   Email: admin@example.com
   Password: Admin@123
   Super Admin: true
   Account Status: APPROVED
```

### Step 2: Login at http://localhost:3000/login

**Choose Method:**
- **Tab 1**: Email/Password (recommended for super admin)
- **Tab 2**: Magic Link (for regular users)

**Enter Credentials:**
```
Email:    admin@example.com
Password: Admin@123
```

### Step 3: Click "Sign In"

You should see:
```
✅ Welcome back!
→ Redirects to /dashboard
```

---

## ❌ Common Login Issues & Fixes

### Issue 1: "Invalid email or password"

**Causes & Solutions:**

1. **Super admin user doesn't have password hash**
   ```bash
   node setup-super-admin.mjs
   ```
   This creates/updates the super admin with a password.

2. **Email has leading/trailing spaces**
   - Login form trims and normalizes emails
   - Make sure there are no spaces before/after

3. **Gmail address handling**
   - `john.doe@gmail.com` is normalized to `johndoe@gmail.com`
   - System strips dots from Gmail addresses
   - So `john.doe@gmail.com` and `johndoe@gmail.com` login the same

4. **Password case-sensitive**
   - `Admin@123` ≠ `admin@123`
   - Check Caps Lock is off

5. **Account status not APPROVED**
   ```bash
   # Check account status
   psql $DATABASE_URL
   SELECT id, email, accountStatus, isSuperAdmin FROM "User";
   ```
   
   If status is not APPROVED:
   ```sql
   UPDATE "User" SET accountStatus = 'APPROVED' 
   WHERE email = 'admin@example.com';
   ```

### Issue 2: "Your account is pending approval"

**Solution:**

The account status is PENDING. Update it:

```bash
psql $DATABASE_URL
UPDATE "User" SET accountStatus = 'APPROVED' 
WHERE email = 'your-email@example.com';
```

Or use the setup script:
```bash
node setup-super-admin.mjs
```

### Issue 3: "Your account has been suspended"

**Solution:**

Account is SUSPENDED. Options:

1. **Reactivate it:**
   ```sql
   UPDATE "User" SET accountStatus = 'APPROVED' 
   WHERE email = 'admin@example.com';
   ```

2. **Create new super admin:**
   ```bash
   node setup-super-admin.mjs
   ```

### Issue 4: Page keeps showing "Sign In" after clicking button

**Causes & Solutions:**

1. **Dev server not running**
   ```bash
   npm run dev
   ```
   Wait until you see:
   ```
   ▲ Next.js 16.1.6 (Turbopack)
   ready - started server on 0.0.0.0:3000
   ```

2. **NEXTAUTH_SECRET not set**
   Check `.env.local`:
   ```env
   NEXTAUTH_SECRET=your-secret-here
   NEXTAUTH_URL=http://localhost:3000
   ```
   Should be at least 32 characters.

3. **Browser cache/cookies issue**
   - Clear cookies: `Ctrl+Shift+Del` → Cookies → Clear
   - Hard refresh: `Ctrl+Shift+R`
   - Try incognito/private window

4. **Database connection failed**
   Check dev server logs:
   ```
   npm run dev
   # Look for errors like:
   # ❌ Can't reach database server
   # ❌ Authentication failed
   ```

### Issue 5: "Email and password required"

**Solution:**

Make sure both fields are filled in:
- Email field: Not empty
- Password field: Not empty

Press Tab to move between fields if one is skipped.

---

## Database Verification

### Check Super Admin Exists

```bash
psql $DATABASE_URL
```

```sql
SELECT 
  id, 
  email, 
  name, 
  isSuperAdmin, 
  accountStatus, 
  emailVerified,
  passwordHash IS NOT NULL as "has_password"
FROM "User" 
WHERE isSuperAdmin = true;
```

Expected output:
```
                  id                   |       email       |  name       | isSuperAdmin | accountStatus | emailVerified | has_password
──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
 clqm1j4k00000l8dw8z8r8z8c |admin@example.com | Super Admin | t            | APPROVED      | 2026-02-16    | t
```

### Check All Users

```sql
SELECT 
  email, 
  name, 
  isSuperAdmin, 
  accountStatus,
  passwordHash IS NOT NULL as "has_password"
FROM "User" 
ORDER BY createdAt DESC;
```

### Fix Account Status

```sql
-- Make user APPROVED
UPDATE "User" SET accountStatus = 'APPROVED' 
WHERE email = 'admin@example.com';

-- Make user super admin
UPDATE "User" SET isSuperAdmin = true 
WHERE email = 'admin@example.com';

-- Set password (if needed)
-- First hash a password using the setup script, then:
UPDATE "User" SET passwordHash = '$2a$10$...' 
WHERE email = 'admin@example.com';
```

---

## Login Flow Diagram

```
1. User enters email & password
   ↓
2. Form validates (not empty)
   ↓
3. Sends to signIn('credentials', { email, password })
   ↓
4. NextAuth calls CredentialsProvider.authorize()
   ↓
5. Checks:
   ├─ User exists in database ✓
   ├─ User has password hash ✓
   ├─ Password matches hash ✓ (bcrypt compare)
   ├─ Account status APPROVED or isSuperAdmin ✓
   └─ Return user object
   ↓
6. JWT token created with user context
   ↓
7. Session established
   ↓
8. Redirect to /dashboard
   ↓
9. ✅ Logged in as Super Admin
```

---

## Environment Variables Required

```bash
# Authentication
NEXTAUTH_SECRET=your-secret-at-least-32-chars
NEXTAUTH_URL=http://localhost:3000

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/db

# Email (for magic links)
RESEND_API_KEY=re_your_api_key
EMAIL_FROM=noreply@example.com
```

---

## Super Admin Features When Logged In

Once logged in as super admin, you can:

✅ Access `/admin/dashboard`
✅ Approve store requests
✅ Manage users
✅ View all stores
✅ Manage subscriptions
✅ Access analytics
✅ Export reports

---

## Testing Password Reset

If password expires or you forget it:

```bash
# Update password
node setup-super-admin.mjs
```

This will:
1. Hash the new password
2. Update in database
3. Show login credentials

---

## Magic Link Login (Alternative)

If password login doesn't work, use **Magic Link**:

1. Click **Email Magic Link** tab
2. Enter email: `admin@example.com`
3. Click **Send Link**
4. Check email (or console if RESEND_API_KEY not set)
5. Click link in email
6. ✅ Logged in

---

## Debugging

### Enable Debug Logs

Add to `.env.local`:
```env
DEBUG=next-auth:*
```

Then start dev server:
```bash
npm run dev
```

Watch console for detailed auth debug logs.

### Check Auth Cookies

1. Open DevTools (F12)
2. Go to **Application** → **Cookies**
3. Look for `next-auth` cookies
4. Should see:
   - `next-auth.session-token`
   - `next-auth.callback-url`

### Check NextAuth Session

In browser console:
```javascript
// View current session
import { getSession } from 'next-auth/react';
const session = await getSession();
console.log(session);
```

Should output:
```json
{
  "user": {
    "id": "clqm1j4k00000l8dw8z8r8z8c",
    "email": "admin@example.com",
    "name": "Super Admin",
    "isSuperAdmin": true
  },
  "expires": "2026-03-17T..."
}
```

---

## Quick Reference

| Problem | Solution |
|---------|----------|
| "Invalid email or password" | Run `node setup-super-admin.mjs` |
| "Account pending approval" | Update accountStatus to APPROVED |
| "Account suspended" | Reactivate or create new super admin |
| Page keeps loading | Restart dev server `npm run dev` |
| Can't find password field | Select "Email/Password" tab |
| Still can't login | Use Magic Link instead |
| Forgot password | Run setup script again |

---

## Support

If issues persist:

1. **Clear everything:**
   ```bash
   # Clear node_modules and reinstall
   rm -r node_modules package-lock.json
   npm install
   npm run prisma:generate
   npm run dev
   ```

2. **Check database connection:**
   ```bash
   psql $DATABASE_URL
   # Should connect successfully
   ```

3. **Verify credentials are correct:**
   ```
   Email: admin@example.com
   Password: Admin@123
   ```

4. **Try magic link instead of password**

---

**Status**: ✅ Setup Complete  
**Last Updated**: February 16, 2026
