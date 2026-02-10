# Facebook Login for Business - Comprehensive Implementation Guide for Next.js 16

> **Last Updated**: January 18, 2026  
> **Graph API Version**: v24.0  
> **Based on**: Official Facebook Documentation

---

## Table of Contents
1. [Overview](#overview)
2. [Facebook Login for Business vs Standard Facebook Login](#facebook-login-vs-standard)
3. [Graph API v24.0 Page Object Fields](#graph-api-page-fields)
4. [OAuth Flow Implementation](#oauth-flow)
5. [Next.js 16 Server-Side Implementation](#nextjs-implementation)
6. [Common API Errors & Troubleshooting](#errors-troubleshooting)
7. [Production Checklist](#production-checklist)

---

## 1. Overview {#overview}

**Facebook Login for Business** is the preferred authentication and authorization solution for tech providers building integrations with Meta's business tools to create marketing, messaging, and selling solutions.

### Key Requirements
- ✅ App must be a **Business type app**
- ✅ All permissions must be granted (all-or-nothing)
- ✅ Must request at least ONE permission beyond `email` and `public_profile`
- ✅ Advanced Access required via App Review for businesses you don't own
- ✅ Ongoing Review for apps with Advanced Access (reduced requirements for business permissions)

### Supported Products
- Pages API, Instagram Platform, Messenger Platform
- Marketing API, Commerce Platform, WhatsApp Business Platform
- Live Video API, Webhooks, Meta Business Extension

---

## 2. Facebook Login for Business vs Standard Facebook Login {#facebook-login-vs-standard}

### Core Differences

| Feature | **Facebook Login for Business** | **Standard Facebook Login** |
|---------|----------------------------------|------------------------------|
| **App Type** | Business type app (required) | Consumer, Business, Gaming, etc. |
| **Authorization Parameter** | `config_id` (Configuration ID) | `scope` (comma-separated permissions) |
| **Token Types** | User Access Token OR Business Integration System User Access Token (SUAT) | User Access Token only |
| **Permission Grant** | All-or-nothing (all permissions or none) | Granular (user can decline individual permissions) |
| **Business Assets** | Access to Pages, Ad Accounts, Catalogs, Instagram Accounts | Limited to user's personal data |
| **Use Case** | B2B integrations, agency tools, marketing platforms | Consumer apps, social features |
| **Token Expiration** | Configurable in Configuration (60 days, never expire for SUAT) | 60 days (default) |

### When to Use Each

#### Use **Facebook Login for Business** when:
- Building integrations for businesses (B2B)
- Accessing business assets (Pages, Ad Accounts, Catalogs)
- Need System User Access Tokens for automated, server-to-server calls
- Serving multiple business clients
- Building marketing, messaging, or commerce solutions

#### Use **Standard Facebook Login** when:
- Building consumer-facing apps (B2C)
- Only need user's personal profile data
- Social features like sharing, friends, timeline
- Gaming apps, personal productivity apps

---

## 3. Graph API v24.0 Page Object Fields {#graph-api-page-fields}

### Understanding Page Fields in `/me/accounts`

When calling `GET /v24.0/me/accounts`, the response returns Page nodes with specific fields.

### ❌ DEPRECATED Fields (NO LONGER VALID in v24.0)
- ❌ `perms` - **REMOVED** (was used in old API versions)
- ❌ `tasks` - **DEPRECATED** (see replacement below)

### ✅ CORRECT Field for v24.0: `tasks`

**According to the official documentation**, the `/user/accounts` endpoint DOES return a `tasks` field:

```javascript
{
  "data": [
    {
      "access_token": "PAGE_ACCESS_TOKEN",
      "category": "Product/Service",
      "category_list": [...],
      "name": "My Business Page",
      "id": "PAGE_ID",
      "tasks": ["ANALYZE", "ADVERTISE", "MODERATE", "CREATE_CONTENT", "MANAGE"]
      // ^ THIS IS THE CORRECT FIELD
    }
  ]
}
```

### Available Task Types (v24.0)
- `ANALYZE` - View insights and analytics
- `ADVERTISE` - Create and manage ads
- `MODERATE` - Moderate content, messages, comments
- `CREATE_CONTENT` - Create posts, stories, videos
- `MANAGE` - Full admin access (all tasks)

### Getting Page Access Tokens with Permissions

#### Correct API Call for `/me/accounts`
```bash
curl -X GET "https://graph.facebook.com/v24.0/me/accounts?fields=id,name,access_token,tasks,category&access_token=USER_ACCESS_TOKEN"
```

#### Response Structure
```json
{
  "data": [
    {
      "id": "PAGE_ID",
      "name": "My Business Page",
      "access_token": "EAABwzLix.......long_token......",
      "tasks": ["ANALYZE", "ADVERTISE", "MODERATE", "CREATE_CONTENT", "MANAGE"],
      "category": "Product/Service"
    }
  ],
  "paging": {
    "cursors": {
      "before": "...",
      "after": "..."
    }
  }
}
```

### Why Error #100 "Tried accessing nonexisting field" Occurs

This error happens when you request fields that:
1. **Don't exist in the API version** (e.g., `perms` was removed)
2. **Require specific permissions** you don't have
3. **Are misspelled** (case-sensitive)
4. **Are not available for the node type** (Page vs User vs Post)

#### Example of Invalid Request (causes Error #100)
```bash
# ❌ WRONG - "perms" doesn't exist in v24.0
curl "https://graph.facebook.com/v24.0/me/accounts?fields=perms,tasks&access_token=TOKEN"

# Error Response:
{
  "error": {
    "message": "(#100) Tried accessing nonexisting field (perms) on node type (Page)",
    "type": "OAuthException",
    "code": 100
  }
}
```

#### Correct Request
```bash
# ✅ CORRECT - using valid fields
curl "https://graph.facebook.com/v24.0/me/accounts?fields=id,name,access_token,tasks,category&access_token=TOKEN"
```

### Page Object Core Fields (Always Available)

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Page ID |
| `name` | string | Page name |
| `access_token` | string | Page access token (requires role on Page) |
| `category` | string | Page category (e.g., "Product/Service") |
| `tasks` | array | User's tasks on the Page (see above) |

### Page Object Extended Fields (Require Specific Access)

| Field | Type | Permissions Required | Description |
|-------|------|---------------------|-------------|
| `about` | string | Page Public Content Access OR Page Public Metadata Access | Page description |
| `emails` | array | Page Public Content Access OR Page Public Metadata Access | Contact emails |
| `phone` | string | Page Public Content Access | Contact phone |
| `website` | string | Page Public Content Access OR Page Public Metadata Access | Website URL |
| `fan_count` | int | Page Public Content Access OR Page Public Metadata Access | Number of followers |
| `followers_count` | int | N/A | Number of followers (New Page Experience) |
| `instagram_business_account` | IGUser | User with appropriate tasks on Page | Linked Instagram account |
| `connected_instagram_account` | IGUser | N/A | Instagram account via page settings |

### Permissions Required for Page Fields

According to the documentation:
- **A Page access token is required** for any fields that may include User information
- **All users requesting access to a Page** must be able to perform the `MODERATE` task on the Page being queried
- For **Page Public Content Access feature**, use a system user access token to avoid rate limiting

---

## 4. OAuth Flow for Facebook Login for Business {#oauth-flow}

### Configuration-Based OAuth (Recommended)

Facebook Login for Business uses **Configuration IDs** instead of explicit `scope` parameters.

### Step 1: Create a Configuration

1. Go to **App Dashboard** → Select your Business app
2. Add **Facebook Login for Business** product
3. Go to **Configurations** → **+ Create configuration**
4. Choose:
   - **Configuration Name**: "StormCom Production"
   - **Token Type**: 
     - `User access token` - for real-time user actions
     - `System-user access token` (SUAT) - for automated server actions
   - **Token Expiration**: 60 days, Never (for SUAT)
   - **Assets**: Select Pages, Ad Accounts, Catalogs, Instagram Accounts
   - **Permissions**: Select all needed permissions (e.g., `pages_manage_metadata`, `pages_read_engagement`)

5. Click **Create** → Note the **Configuration ID** (format: `1234567890123456`)

### Step 2: Authorization URL Construction

#### For User Access Token (Implicit or Code Grant)
```javascript
const authUrl = `https://www.facebook.com/v24.0/dialog/oauth?` + new URLSearchParams({
  client_id: process.env.FACEBOOK_APP_ID!,
  redirect_uri: 'https://yourdomain.com/api/auth/facebook/callback',
  config_id: '1234567890123456', // Your Configuration ID
  state: 'random_csrf_token_here',
  // Do NOT include 'scope' parameter
}).toString();
```

#### For System User Access Token (Code Grant ONLY)
```javascript
const authUrl = `https://www.facebook.com/v24.0/dialog/oauth?` + new URLSearchParams({
  client_id: process.env.FACEBOOK_APP_ID!,
  redirect_uri: 'https://yourdomain.com/api/auth/facebook/callback',
  config_id: '1234567890123456', // Your Configuration ID
  response_type: 'code', // REQUIRED for SUAT
  override_default_response_type: 'true', // REQUIRED
  state: 'random_csrf_token_here',
}).toString();
```

### Step 3: Token Exchange

After user completes login dialog, Facebook redirects to your `redirect_uri` with a `code` parameter.

#### Exchange Code for Access Token
```bash
POST https://graph.facebook.com/v24.0/oauth/access_token?
  client_id=YOUR_APP_ID
  &client_secret=YOUR_APP_SECRET
  &redirect_uri=https://yourdomain.com/api/auth/facebook/callback
  &code=CODE_FROM_CALLBACK
```

#### Response
```json
{
  "access_token": "EAABwzLix......",
  "token_type": "bearer",
  "expires_in": 5183944 // seconds (60 days)
}
```

### Step 4: Get User ID and Business Assets

#### Get User ID
```bash
GET https://graph.facebook.com/v24.0/me?access_token=USER_ACCESS_TOKEN
```

Response:
```json
{
  "id": "USER_ID",
  "name": "John Doe"
}
```

#### Get Pages User Manages
```bash
GET https://graph.facebook.com/v24.0/me/accounts?fields=id,name,access_token,tasks&access_token=USER_ACCESS_TOKEN
```

#### Get Client Business ID (for SUAT)
```bash
GET https://graph.facebook.com/v24.0/me?fields=client_business_id&access_token=SUAT_ACCESS_TOKEN
```

Response:
```json
{
  "client_business_id": "BUSINESS_ID",
  "id": "APP_SCOPED_USER_ID"
}
```

---

## 5. Next.js 16 Server-Side Implementation {#nextjs-implementation}

### Environment Variables (.env.local)
```bash
# Facebook App Credentials
FACEBOOK_APP_ID=your_app_id_here
FACEBOOK_APP_SECRET=your_app_secret_here
FACEBOOK_CONFIG_ID=your_config_id_here

# Next.js App URL
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your_nextauth_secret_here

# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/stormcom
```

### NextAuth Configuration (src/lib/auth.ts)

```typescript
// src/lib/auth.ts
import { NextAuthOptions } from "next-auth";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import { prisma } from "./prisma";
import crypto from "crypto";

// Facebook Provider for Facebook Login for Business
const FacebookBusinessProvider = {
  id: "facebook-business",
  name: "Facebook for Business",
  type: "oauth" as const,
  version: "2.0",
  
  // Authorization endpoint with Configuration ID
  authorization: {
    url: "https://www.facebook.com/v24.0/dialog/oauth",
    params: {
      config_id: process.env.FACEBOOK_CONFIG_ID!,
      // Do NOT include 'scope' parameter
      response_type: "code",
      override_default_response_type: "true", // For SUAT support
    },
  },
  
  // Token endpoint
  token: {
    url: "https://graph.facebook.com/v24.0/oauth/access_token",
    async request({ params, provider }) {
      const response = await fetch(
        `https://graph.facebook.com/v24.0/oauth/access_token?` +
          new URLSearchParams({
            client_id: process.env.FACEBOOK_APP_ID!,
            client_secret: process.env.FACEBOOK_APP_SECRET!,
            redirect_uri: params.redirect_uri!,
            code: params.code!,
          }).toString(),
        { method: "POST" }
      );
      
      const tokens = await response.json();
      
      if (tokens.error) {
        throw new Error(tokens.error.message);
      }
      
      return { tokens };
    },
  },
  
  // User info endpoint
  userinfo: {
    url: "https://graph.facebook.com/v24.0/me",
    params: {
      fields: "id,name,email,picture",
    },
    async request({ tokens, provider }) {
      const response = await fetch(
        `https://graph.facebook.com/v24.0/me?fields=id,name,email,picture&access_token=${tokens.access_token}`
      );
      return await response.json();
    },
  },
  
  // Profile mapping
  profile(profile) {
    return {
      id: profile.id,
      name: profile.name,
      email: profile.email,
      image: profile.picture?.data?.url,
    };
  },
  
  // Client ID and Secret
  clientId: process.env.FACEBOOK_APP_ID!,
  clientSecret: process.env.FACEBOOK_APP_SECRET!,
};

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  providers: [FacebookBusinessProvider as any],
  
  session: {
    strategy: "jwt",
  },
  
  callbacks: {
    async jwt({ token, user, account }) {
      // Store Facebook access token in JWT on initial sign in
      if (account && user) {
        token.accessToken = account.access_token;
        token.refreshToken = account.refresh_token;
        token.accessTokenExpires = account.expires_at! * 1000;
        token.userId = user.id;
      }
      
      // Return previous token if the access token has not expired yet
      if (Date.now() < (token.accessTokenExpires as number)) {
        return token;
      }
      
      // Access token has expired, try to refresh it
      // Note: Facebook doesn't provide refresh tokens by default
      // Consider implementing long-lived token exchange
      return token;
    },
    
    async session({ session, token }) {
      session.user.id = token.userId as string;
      session.accessToken = token.accessToken as string;
      return session;
    },
  },
  
  pages: {
    signIn: "/login",
    error: "/auth/error",
  },
};
```

### API Route Handler (app/api/auth/[...nextauth]/route.ts)

```typescript
// app/api/auth/[...nextauth]/route.ts
import NextAuth from "next-auth";
import { authOptions } from "@/lib/auth";

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
```

### Fetch User's Facebook Pages (Server Action)

```typescript
// src/app/actions/facebook.ts
"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function getFacebookPages() {
  const session = await getServerSession(authOptions);
  
  if (!session?.accessToken) {
    throw new Error("Not authenticated with Facebook");
  }
  
  try {
    const response = await fetch(
      `https://graph.facebook.com/v24.0/me/accounts?` +
        new URLSearchParams({
          fields: "id,name,access_token,tasks,category,fan_count",
          access_token: session.accessToken,
        }).toString()
    );
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error.message || "Failed to fetch pages");
    }
    
    const data = await response.json();
    return data.data as FacebookPage[];
  } catch (error) {
    console.error("Error fetching Facebook pages:", error);
    throw error;
  }
}

export async function getPageInsights(pageId: string, pageAccessToken: string) {
  try {
    const response = await fetch(
      `https://graph.facebook.com/v24.0/${pageId}/insights?` +
        new URLSearchParams({
          metric: "page_impressions,page_engaged_users",
          period: "day",
          access_token: pageAccessToken,
        }).toString()
    );
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error.message || "Failed to fetch insights");
    }
    
    return await response.json();
  } catch (error) {
    console.error("Error fetching page insights:", error);
    throw error;
  }
}

interface FacebookPage {
  id: string;
  name: string;
  access_token: string;
  tasks: string[];
  category: string;
  fan_count?: number;
}
```

### Client Component (app/dashboard/facebook/page.tsx)

```typescript
// app/dashboard/facebook/page.tsx
"use client";

import { useEffect, useState } from "react";
import { getFacebookPages } from "@/app/actions/facebook";

export default function FacebookPagesPage() {
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    async function loadPages() {
      try {
        const data = await getFacebookPages();
        setPages(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load pages");
      } finally {
        setLoading(false);
      }
    }
    
    loadPages();
  }, []);
  
  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;
  
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Your Facebook Pages</h1>
      <div className="grid gap-4">
        {pages.map((page: any) => (
          <div key={page.id} className="border rounded-lg p-4">
            <h2 className="text-xl font-semibold">{page.name}</h2>
            <p className="text-sm text-gray-600">{page.category}</p>
            <p className="text-sm">Followers: {page.fan_count || 0}</p>
            <div className="mt-2">
              <span className="text-sm font-medium">Permissions:</span>
              <div className="flex gap-2 mt-1">
                {page.tasks?.map((task: string) => (
                  <span
                    key={task}
                    className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded"
                  >
                    {task}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
```

### Token Storage & Encryption

#### Encrypt Access Tokens in Database
```typescript
// src/lib/crypto.ts
import crypto from "crypto";

const algorithm = "aes-256-gcm";
const secretKey = Buffer.from(process.env.ENCRYPTION_KEY!, "hex"); // 32-byte hex string

export function encrypt(text: string): string {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(algorithm, secretKey, iv);
  
  let encrypted = cipher.update(text, "utf8", "hex");
  encrypted += cipher.final("hex");
  
  const authTag = cipher.getAuthTag();
  
  // Format: iv:authTag:encrypted
  return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted}`;
}

export function decrypt(encryptedData: string): string {
  const [ivHex, authTagHex, encrypted] = encryptedData.split(":");
  
  const iv = Buffer.from(ivHex, "hex");
  const authTag = Buffer.from(authTagHex, "hex");
  
  const decipher = crypto.createDecipheriv(algorithm, secretKey, iv);
  decipher.setAuthTag(authTag);
  
  let decrypted = decipher.update(encrypted, "hex", "utf8");
  decrypted += decipher.final("utf8");
  
  return decrypted;
}
```

#### Store Encrypted Token
```typescript
// src/app/actions/facebook.ts
import { encrypt, decrypt } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";

export async function storeFacebookToken(
  userId: string,
  accessToken: string,
  expiresAt: Date
) {
  const encryptedToken = encrypt(accessToken);
  
  await prisma.facebookToken.upsert({
    where: { userId },
    update: {
      accessToken: encryptedToken,
      expiresAt,
    },
    create: {
      userId,
      accessToken: encryptedToken,
      expiresAt,
    },
  });
}

export async function getFacebookToken(userId: string): Promise<string | null> {
  const tokenRecord = await prisma.facebookToken.findUnique({
    where: { userId },
  });
  
  if (!tokenRecord) return null;
  
  // Check if token is expired
  if (tokenRecord.expiresAt < new Date()) {
    return null; // Token expired
  }
  
  return decrypt(tokenRecord.accessToken);
}
```

#### Prisma Schema Addition
```prisma
// prisma/schema.prisma
model FacebookToken {
  id          String   @id @default(cuid())
  userId      String   @unique
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  accessToken String   // Encrypted
  expiresAt   DateTime
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}
```

---

## 6. Common API Errors & Troubleshooting {#errors-troubleshooting}

### Error #100: "Tried accessing nonexisting field"

**Full Error Message:**
```json
{
  "error": {
    "message": "(#100) Tried accessing nonexisting field (FIELD_NAME) on node type (NODE_TYPE)",
    "type": "OAuthException",
    "code": 100,
    "fbtrace_id": "..."
  }
}
```

**Causes:**
1. Requesting a field that doesn't exist in the current API version
2. Misspelling the field name (case-sensitive)
3. Using deprecated fields (e.g., `perms` in v24.0)
4. Requesting fields not available for the node type

**Solutions:**
1. Check [Graph API Page Reference](https://developers.facebook.com/docs/graph-api/reference/page/) for valid fields
2. Use **Graph API Explorer** to test field availability:
   - Go to: https://developers.facebook.com/tools/explorer/
   - Select API version (v24.0)
   - Test query: `me/accounts?fields=id,name,access_token,tasks`
3. Remove deprecated fields from your request
4. Verify field name spelling (case-sensitive)

**Example Fix:**
```bash
# ❌ WRONG (causes Error #100)
curl "https://graph.facebook.com/v24.0/me/accounts?fields=perms,tasks&access_token=TOKEN"

# ✅ CORRECT
curl "https://graph.facebook.com/v24.0/me/accounts?fields=id,name,access_token,tasks&access_token=TOKEN"
```

### Error #200: "Permissions error"

**Causes:**
- Missing required permissions in Configuration
- User didn't grant all permissions (all-or-nothing model)
- Access token expired or invalid

**Solutions:**
1. Check Configuration includes all required permissions
2. Re-authenticate user with correct Configuration ID
3. Verify access token is valid and not expired

### Error #190: "Invalid OAuth 2.0 Access Token"

**Causes:**
- Access token expired
- Access token revoked by user
- Access token from different app

**Solutions:**
1. Implement token refresh logic (or re-authenticate)
2. Store token expiration time and check before API calls
3. Handle gracefully and prompt user to re-authenticate

### Error #283: "That action requires the extended permission..."

**Causes:**
- Missing specific permissions for the API endpoint
- Configuration doesn't include required permissions

**Solutions:**
1. Update Configuration to include required permissions:
   - `pages_read_engagement`
   - `pages_read_user_content`
   - `pages_manage_metadata`
2. Re-authenticate user with updated Configuration

### Debugging with Graph API Explorer

**Step-by-Step:**
1. Go to: https://developers.facebook.com/tools/explorer/
2. Select your app from dropdown
3. Generate Access Token with required permissions
4. Test your API call in the explorer
5. Check "Response" and "Debug" tabs for errors
6. Copy working query to your code

**Example Query:**
```
me/accounts?fields=id,name,access_token,tasks,category,fan_count
```

---

## 7. Production Checklist {#production-checklist}

### Before Going Live

#### 1. App Review
- [ ] Submit app for Advanced Access to required permissions
- [ ] Complete Business Verification if serving multiple clients
- [ ] Test with real business accounts (not test users)

#### 2. Security
- [ ] Store access tokens encrypted in database
- [ ] Use HTTPS for all redirect URIs
- [ ] Implement CSRF protection with `state` parameter
- [ ] Validate all callback parameters server-side
- [ ] Set up rate limiting for API calls

#### 3. Error Handling
- [ ] Implement retry logic for transient API errors
- [ ] Log all API errors for monitoring
- [ ] Display user-friendly error messages
- [ ] Handle token expiration gracefully
- [ ] Implement fallback for API rate limits

#### 4. Token Management
- [ ] Store token expiration time
- [ ] Check token validity before API calls
- [ ] Implement token refresh or re-authentication
- [ ] Revoke tokens on user logout
- [ ] Clean up expired tokens periodically

#### 5. Configuration
- [ ] Create separate Configurations for dev/staging/production
- [ ] Use environment variables for all secrets
- [ ] Never commit App Secret to version control
- [ ] Set up proper redirect URIs for each environment

#### 6. Monitoring
- [ ] Track API error rates
- [ ] Monitor token expiration events
- [ ] Alert on authentication failures
- [ ] Log successful/failed OAuth flows

#### 7. Compliance
- [ ] Add Privacy Policy link to Facebook Login dialog
- [ ] Implement data deletion callback (GDPR)
- [ ] Display Terms of Service
- [ ] Handle user data according to Facebook Platform Policy

---

## Development vs Production Differences

### Development Mode
- Use Test Users or Sandbox Pages
- Test Configuration with limited permissions
- Lower rate limits may apply
- Localhost redirect URIs allowed

### Production Mode
- Real business accounts only
- Production Configuration with full permissions
- Higher rate limits (with System User tokens)
- HTTPS redirect URIs required
- App Review approval needed for Advanced Access

---

## Example: Complete OAuth Flow

```typescript
// 1. Initiate OAuth (Frontend Button Click)
const handleFacebookLogin = () => {
  window.location.href = `https://www.facebook.com/v24.0/dialog/oauth?` +
    new URLSearchParams({
      client_id: process.env.NEXT_PUBLIC_FACEBOOK_APP_ID!,
      redirect_uri: `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/facebook/callback`,
      config_id: process.env.NEXT_PUBLIC_FACEBOOK_CONFIG_ID!,
      state: generateCSRFToken(), // Store in session/cookie
      response_type: "code",
      override_default_response_type: "true",
    }).toString();
};

// 2. Handle Callback (app/api/auth/facebook/callback/route.ts)
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  
  // Verify CSRF token
  if (!verifyCSRFToken(state)) {
    return NextResponse.redirect("/auth/error?error=invalid_state");
  }
  
  // Exchange code for access token
  const tokenResponse = await fetch(
    `https://graph.facebook.com/v24.0/oauth/access_token?` +
      new URLSearchParams({
        client_id: process.env.FACEBOOK_APP_ID!,
        client_secret: process.env.FACEBOOK_APP_SECRET!,
        redirect_uri: `${process.env.NEXTAUTH_URL}/api/auth/facebook/callback`,
        code: code!,
      }).toString()
  );
  
  const { access_token, expires_in } = await tokenResponse.json();
  
  // Get user info
  const userResponse = await fetch(
    `https://graph.facebook.com/v24.0/me?fields=id,name,email&access_token=${access_token}`
  );
  const user = await userResponse.json();
  
  // Store token and user in database (encrypted)
  await storeFacebookToken(user.id, access_token, new Date(Date.now() + expires_in * 1000));
  
  // Create session
  // ... (use NextAuth or custom session logic)
  
  return NextResponse.redirect("/dashboard/facebook");
}

// 3. Use Access Token in Server Actions
export async function getFacebookData(userId: string) {
  const accessToken = await getFacebookToken(userId);
  
  if (!accessToken) {
    throw new Error("Facebook not connected");
  }
  
  const response = await fetch(
    `https://graph.facebook.com/v24.0/me/accounts?fields=id,name,access_token,tasks&access_token=${accessToken}`
  );
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error.message);
  }
  
  return await response.json();
}
```

---

## Resources

- **Facebook Login for Business Docs**: https://developers.facebook.com/docs/facebook-login/facebook-login-for-business
- **Graph API v24.0 Reference**: https://developers.facebook.com/docs/graph-api/reference/v24.0
- **Page Reference**: https://developers.facebook.com/docs/graph-api/reference/page/
- **User Accounts Edge**: https://developers.facebook.com/docs/graph-api/reference/user/accounts/
- **Graph API Explorer**: https://developers.facebook.com/tools/explorer/
- **App Dashboard**: https://developers.facebook.com/apps/

---

## Summary

✅ **Use Facebook Login for Business** for B2B integrations  
✅ **Use Configuration IDs** instead of scope parameters  
✅ **Request `tasks` field** (not `perms`) in v24.0 for Page permissions  
✅ **Encrypt access tokens** before storing in database  
✅ **Test with Graph API Explorer** before implementing  
✅ **Handle Error #100** by using valid field names  
✅ **Implement server-side OAuth** in Next.js 16 for security  
✅ **Complete App Review** before serving multiple businesses  

---

**Last Updated**: January 18, 2026  
**API Version**: v24.0  
**Next.js Version**: 16.0.3
