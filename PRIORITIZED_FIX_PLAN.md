# StormCom Comprehensive Fix Plan
## Prioritized Implementation Roadmap

---

## Executive Summary

**Total Issues Found:** 14 (1 Critical, 3 High, 4 Medium, 6 Low)  
**Total Estimated Effort:** 177-225 hours (~5-6 weeks with 1 developer)  
**Recommended Team:** 2 developers for parallel work on Phase 1 & 2

**Business Impact Priority:**
1. **Security & Compliance** (Critical/High): 48-56 hours
2. **Data Integrity** (High): 16 hours  
3. **Performance & Scalability** (Medium/Low): 25-36 hours
4. **Operations & Maintainability** (Low): 44-50 hours
5. **Testing & Quality** (Low): 44-83 hours

---

## Phase 1: Critical Security Fixes 🚨
**Timeline:** Week 1-2 (48-56 hours)  
**Business Impact:** CRITICAL - Prevents data breach, ensures compliance  
**Dependencies:** None - Can start immediately

### 1.1 Implement Field-Level Encryption for API Credentials
**Issue ID:** SEC-001  
**Effort:** 24 hours  
**Risk if not fixed:** Database breach exposes Facebook and Pathao API tokens → financial fraud, customer data theft

**Implementation Steps:**
```typescript
// 1. Install encryption library
npm install crypto-js @types/crypto-js

// 2. Create encryption utility (src/lib/crypto.ts)
import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const KEY = Buffer.from(process.env.ENCRYPTION_KEY!, 'hex'); // 32 bytes
const IV_LENGTH = 16;

export function encrypt(text: string): string {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

export function decrypt(encryptedData: string): string {
  const [ivHex, authTagHex, encrypted] = encryptedData.split(':');
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv);
  decipher.setAuthTag(authTag);
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

// 3. Add Prisma middleware (src/lib/prisma.ts)
const ENCRYPTED_FIELDS = {
  FacebookIntegration: ['accessToken', 'refreshToken', 'appSecret', 'webhookSecret'],
  Store: ['pathaoClientSecret', 'pathaoPassword', 'pathaoAccessToken', 'pathaoRefreshToken']
};

prisma.$use(async (params, next) => {
  const fieldsToEncrypt = ENCRYPTED_FIELDS[params.model as keyof typeof ENCRYPTED_FIELDS];
  if (!fieldsToEncrypt) return next(params);

  // Encrypt on write
  if (params.action === 'create' || params.action === 'update') {
    for (const field of fieldsToEncrypt) {
      if (params.args.data?.[field]) {
        params.args.data[field] = encrypt(params.args.data[field]);
      }
    }
  }

  const result = await next(params);

  // Decrypt on read
  if (params.action.includes('find')) {
    const decryptRecord = (record: any) => {
      if (!record) return record;
      for (const field of fieldsToEncrypt) {
        if (record[field]) {
          try {
            record[field] = decrypt(record[field]);
          } catch (error) {
            console.error(`Failed to decrypt ${field}:`, error);
            record[field] = null;
          }
        }
      }
      return record;
    };

    if (Array.isArray(result)) {
      return result.map(decryptRecord);
    }
    return decryptRecord(result);
  }

  return result;
});

// 4. Generate encryption key (run once)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

// 5. Add to .env.local and production
ENCRYPTION_KEY=<generated_64_char_hex>

// 6. Migration script to encrypt existing data
import { PrismaClient } from '@prisma/client';
import { encrypt } from './src/lib/crypto';

const prisma = new PrismaClient();

async function migrateCredentials() {
  const integrations = await prisma.$queryRaw`
    SELECT id, "accessToken", "refreshToken", "appSecret", "webhookSecret"
    FROM "FacebookIntegration"
    WHERE "accessToken" NOT LIKE '%:%:%'
  `;

  for (const integration of integrations) {
    await prisma.$executeRaw`
      UPDATE "FacebookIntegration"
      SET 
        "accessToken" = ${encrypt(integration.accessToken)},
        "refreshToken" = ${integration.refreshToken ? encrypt(integration.refreshToken) : null},
        "appSecret" = ${integration.appSecret ? encrypt(integration.appSecret) : null},
        "webhookSecret" = ${integration.webhookSecret ? encrypt(integration.webhookSecret) : null}
      WHERE id = ${integration.id}
    `;
  }

  console.log(`Migrated ${integrations.length} Facebook integrations`);

  // Repeat for Store pathao credentials
  const stores = await prisma.$queryRaw`
    SELECT id, "pathaoClientSecret", "pathaoPassword", "pathaoAccessToken", "pathaoRefreshToken"
    FROM "Store"
    WHERE "pathaoClientSecret" IS NOT NULL
    AND "pathaoClientSecret" NOT LIKE '%:%:%'
  `;

  for (const store of stores) {
    await prisma.$executeRaw`
      UPDATE "Store"
      SET
        "pathaoClientSecret" = ${store.pathaoClientSecret ? encrypt(store.pathaoClientSecret) : null},
        "pathaoPassword" = ${store.pathaoPassword ? encrypt(store.pathaoPassword) : null},
        "pathaoAccessToken" = ${store.pathaoAccessToken ? encrypt(store.pathaoAccessToken) : null},
        "pathaoRefreshToken" = ${store.pathaoRefreshToken ? encrypt(store.pathaoRefreshToken) : null}
      WHERE id = ${store.id}
    `;
  }

  console.log(`Migrated ${stores.length} stores`);
}

migrateCredentials().finally(() => prisma.$disconnect());
```

**Testing Checklist:**
- [ ] Verify Facebook OAuth flow still works after encryption
- [ ] Test Pathao credential validation API
- [ ] Confirm product sync to Facebook succeeds
- [ ] Validate order import from Facebook
- [ ] Test Pathao shipment creation
- [ ] Monitor error logs for decryption failures
- [ ] Backup database before running migration

**Rollback Plan:** Keep unencrypted backups for 7 days. Decryption key stored in 1Password vault.

---

### 1.2 Add Facebook Webhook Replay Protection
**Issue ID:** SEC-002  
**Effort:** 6 hours  
**Risk if not fixed:** Attackers replay webhooks → duplicate orders, inventory errors

**Implementation:**
```typescript
// src/app/api/webhooks/facebook/route.ts
import { Redis } from 'ioredis';

const redis = new Redis(process.env.REDIS_URL!);
const WEBHOOK_DEDUP_TTL = 3600; // 1 hour
const MAX_WEBHOOK_AGE = 300; // 5 minutes

export async function POST(request: NextRequest) {
  const signature = request.headers.get('x-hub-signature-256');
  const rawBody = await request.text();
  
  if (!signature || !validateSignature(rawBody, signature, FACEBOOK_CONFIG.APP_SECRET)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 403 });
  }

  const payload = JSON.parse(rawBody);
  
  // 1. Check webhook timestamp
  const webhookTime = payload.entry?.[0]?.time || Date.now() / 1000;
  const age = Date.now() / 1000 - webhookTime;
  if (age > MAX_WEBHOOK_AGE) {
    console.warn(`Webhook too old: ${age}s`);
    return NextResponse.json({ error: 'Webhook expired' }, { status: 403 });
  }

  // 2. Check for duplicate
  const webhookId = `${payload.entry[0].id}-${payload.entry[0].time}`;
  const dedupKey = `webhook:facebook:${webhookId}`;
  
  const exists = await redis.get(dedupKey);
  if (exists) {
    console.log(`Duplicate webhook detected: ${webhookId}`);
    return NextResponse.json({ message: 'Already processed' }, { status: 200 });
  }

  // 3. Mark as processed
  await redis.setex(dedupKey, WEBHOOK_DEDUP_TTL, '1');

  // 4. Log webhook
  const log = await prisma.facebookWebhookLog.create({
    data: {
      eventType: payload.object,
      rawPayload: payload,
      signature,
      webhookId, // Add this field to model
      receivedAt: new Date(),
    }
  });

  // 5. Process async
  try {
    await processWebhookAsync(payload, log.id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Webhook processing error:', error);
    return NextResponse.json({ success: true }); // Still return 200
  }
}
```

**Required Prisma Migration:**
```prisma
model FacebookWebhookLog {
  // ... existing fields
  webhookId     String?
  processedAt   DateTime?
  
  @@index([webhookId])
}
```

**Dependencies:**
- Install Redis: `npm install ioredis @types/ioredis`
- Add `REDIS_URL=redis://localhost:6379` to environment

---

### 1.3 Enhance Admin Route Security
**Issue ID:** SEC-003  
**Effort:** 8 hours  
**Risk if not fixed:** Admin privilege abuse, insufficient audit trail

**Implementation:**
```typescript
// src/lib/middleware/admin-rate-limiter.ts
import { RateLimiterRedis } from 'rate-limiter-flexible';
import { Redis } from 'ioredis';

const redis = new Redis(process.env.REDIS_URL!);

const adminRateLimiter = new RateLimiterRedis({
  storeClient: redis,
  keyPrefix: 'admin_rl',
  points: 100, // requests
  duration: 3600, // per hour
  blockDuration: 3600, // block for 1 hour if exceeded
});

export async function checkAdminRateLimit(userId: string): Promise<void> {
  try {
    await adminRateLimiter.consume(userId);
  } catch (error) {
    throw new Error('Admin rate limit exceeded');
  }
}

// Update apiHandler middleware (src/lib/api-middleware.ts)
export function apiHandler<T = any>(
  options: ApiHandlerOptions,
  handler: ApiRouteHandler<T>
): ApiRouteHandler<T> {
  return async (request: NextRequest, context: any) => {
    // ... existing auth checks

    // Add rate limiting for admin routes
    if (options.permission?.startsWith('admin:')) {
      try {
        await checkAdminRateLimit(session.user.id);
      } catch (error) {
        return createErrorResponse('Rate limit exceeded', 429);
      }
    }

    // Enhanced audit logging
    if (options.permission?.startsWith('admin:')) {
      await prisma.platformActivity.create({
        data: {
          userId: session.user.id,
          activityType: 'ADMIN_ACTION',
          description: `${request.method} ${request.url}`,
          metadata: {
            permission: options.permission,
            ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip'),
            userAgent: request.headers.get('user-agent'),
            requestBodyHash: request.method === 'POST' ? hashRequestBody(await request.clone().text()) : null
          }
        }
      });
    }

    return handler(request, context);
  };
}
```

**Testing:**
- [ ] Verify 100 admin requests/hour limit works
- [ ] Confirm IP and user agent logged
- [ ] Test rate limit reset after 1 hour

---

### 1.4 Add Soft Delete to All Models
**Issue ID:** DATA-001  
**Effort:** 16 hours  
**Risk if not fixed:** Data loss, broken order history, poor analytics

**Implementation:**
```prisma
// prisma/schema.prisma - Add to models missing soft delete
model Brand {
  // ... existing fields
  deletedAt     DateTime?
  @@index([storeId, deletedAt])
}

model Category {
  // ... existing fields
  deletedAt     DateTime?
  @@index([storeId, deletedAt])
}

model ProductAttribute {
  // ... existing fields
  deletedAt     DateTime?
}

model DiscountCode {
  // ... existing fields
  deletedAt     DateTime?
  @@index([storeId, deletedAt])
}

// Prisma middleware to auto-filter soft-deleted records
prisma.$use(async (params, next) => {
  const modelsWithSoftDelete = ['Brand', 'Category', 'Product', 'Customer', 'ProductAttribute', 'DiscountCode'];
  
  if (modelsWithSoftDelete.includes(params.model as string)) {
    if (params.action === 'findMany' || params.action === 'findFirst') {
      params.args.where = params.args.where || {};
      if (!params.args.where.deletedAt) {
        params.args.where.deletedAt = null;
      }
    }

    if (params.action === 'delete') {
      params.action = 'update';
      params.args.data = { deletedAt: new Date() };
    }

    if (params.action === 'deleteMany') {
      params.action = 'updateMany';
      params.args.data = { deletedAt: new Date() };
    }
  }

  return next(params);
});
```

**Migration:**
```bash
npx prisma migrate dev --name add_soft_delete_to_remaining_models
```

---

## Phase 2: Performance Optimizations ⚡
**Timeline:** Week 3 (25-36 hours)  
**Business Impact:** MEDIUM - Improves UX, reduces infrastructure costs  
**Dependencies:** None

### 2.1 Fix N+1 Query in Inventory Reservations
**Issue ID:** PERF-001  
**Effort:** 3 hours  
**Benefit:** 10x faster checkout for orders with 10+ items

**Implementation:**
```typescript
// src/repos/inventory.ts
async commitToOrder(orderId: string, reservationIds: string[]) {
  if (reservationIds.length === 0) return [];

  const now = new Date();

  // Replace individual updates with batch operation
  const result = await prisma.stockReservation.updateMany({
    where: {
      id: { in: reservationIds },
      status: 'RESERVED', // Safety check
    },
    data: {
      orderId,
      status: 'COMMITTED',
      releasedAt: now,
    }
  });

  // If you need individual records back, fetch after update
  return prisma.stockReservation.findMany({
    where: {
      id: { in: reservationIds }
    }
  });
}
```

**Testing:**
- [ ] Create test order with 20 items
- [ ] Verify all reservations committed atomically
- [ ] Benchmark: before vs after query time
- [ ] Test rollback scenario (insufficient stock)

---

### 2.2 Add Missing Database Indexes
**Issue ID:** PERF-002  
**Effort:** 2 hours  
**Benefit:** 5-10x faster guest order lookups

**Implementation:**
```prisma
// prisma/schema.prisma
model Order {
  // ... existing fields
  
  @@index([customerEmail], name: "idx_order_guest_email")
  @@index([customerEmail, status], name: "idx_order_email_status")
  @@index([trackingCode], name: "idx_order_tracking")
}

model Customer {
  @@index([phone], name: "idx_customer_phone")
  @@index([email, storeId], name: "idx_customer_email_store")
}

model Product {
  @@index([sku, storeId], name: "idx_product_sku_store")
  @@index([slug, storeId], name: "idx_product_slug_store")
}
```

**Migration:**
```bash
npx prisma migrate dev --name add_performance_indexes
```

**Validation:**
```sql
-- Check index usage after 1 week in production
SELECT 
  schemaname,
  tablename,
  indexname,
  idx_scan,
  idx_tup_read,
  idx_tup_fetch
FROM pg_stat_user_indexes
WHERE schemaname = 'public'
ORDER BY idx_scan DESC;
```

---

### 2.3 Optimize Facebook Product Sync with Batch API
**Issue ID:** PERF-003  
**Effort:** 12 hours  
**Benefit:** 50x faster catalog sync (50 products/request vs 1)

**Implementation:**
```typescript
// src/lib/integrations/facebook/product-sync-service.ts
async syncProductsBatch(storeId: string, productIds: string[]) {
  const integration = await this.getActiveIntegration(storeId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, storeId },
    include: { variants: true, category: true }
  });

  // Facebook Batch API: up to 50 items per request
  const BATCH_SIZE = 50;
  const batches = chunk(products, BATCH_SIZE);

  for (const batch of batches) {
    const batchPayload = {
      requests: batch.map(product => ({
        method: 'POST',
        relative_url: `${integration.catalogId}/products`,
        body: this.transformProductToFacebookFormat(product)
      }))
    };

    try {
      const response = await fetch(
        `https://graph.facebook.com/v21.0/`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${integration.accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(batchPayload)
        }
      );

      const results = await response.json();

      // Process batch results
      await this.processBatchResults(results, batch);

    } catch (error) {
      console.error('Batch sync failed:', error);
      // Fallback: sync individually
      await this.syncProductsIndividually(batch);
    }
  }
}

private async processBatchResults(results: any, products: Product[]) {
  const updates = results.map((result: any, index: number) => {
    const product = products[index];
    
    if (result.code === 200) {
      return prisma.facebookProduct.upsert({
        where: { productId_integrationId: { productId: product.id, integrationId: this.integrationId } },
        create: {
          productId: product.id,
          integrationId: this.integrationId,
          facebookProductId: result.body.id,
          syncStatus: 'SYNCED',
          lastSyncedAt: new Date()
        },
        update: {
          syncStatus: 'SYNCED',
          lastSyncedAt: new Date(),
          syncError: null
        }
      });
    } else {
      return prisma.facebookProduct.update({
        where: { productId_integrationId: { productId: product.id, integrationId: this.integrationId } },
        data: {
          syncStatus: 'ERROR',
          syncError: JSON.stringify(result.body)
        }
      });
    }
  });

  await prisma.$transaction(updates);
}
```

**Testing:**
- [ ] Sync 100 products, verify batch API used
- [ ] Test failure handling (1 product invalid in batch)
- [ ] Monitor Facebook API rate limits
- [ ] Verify all products appear in Facebook Catalog

---

### 2.4 Migrate to JWT-Only Sessions
**Issue ID:** SCALE-001  
**Effort:** 10 hours  
**Benefit:** Reduce database write load by 80%, improve session read latency

**Implementation:**
```typescript
// src/lib/auth.ts
export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  session: {
    strategy: 'jwt', // Remove 'database' strategy
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  jwt: {
    secret: process.env.NEXTAUTH_SECRET,
    maxAge: 30 * 24 * 60 * 60,
  },
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      // Embed user data in JWT token
      if (user) {
        token.userId = user.id;
        token.email = user.email;
        token.isSuperAdmin = user.isSuperAdmin;
      }

      // Handle session updates
      if (trigger === 'update' && session) {
        token = { ...token, ...session };
      }

      return token;
    },
    async session({ session, token }) {
      // Extract from JWT token
      if (session?.user) {
        session.user.id = token.userId as string;
        session.user.isSuperAdmin = token.isSuperAdmin as boolean;
      }
      return session;
    }
  },
  pages: {
    signIn: '/login',
    error: '/auth/error',
  },
  providers: [
    // ... existing providers
  ],
};

// Optional: Keep Session table for analytics only
// Background job: Batch insert active sessions every 5 minutes
import { Redis } from 'ioredis';
const redis = new Redis(process.env.REDIS_URL!);

export async function trackActiveSession(userId: string) {
  const key = `session:active:${userId}`;
  await redis.setex(key, 1800, Date.now().toString()); // 30 min TTL
}

// Cron job: Every 5 minutes
export async function syncSessionsToDatabase() {
  const pattern = 'session:active:*';
  const keys = await redis.keys(pattern);
  
  const sessions = await Promise.all(
    keys.map(async (key) => {
      const userId = key.replace('session:active:', '');
      const lastActive = await redis.get(key);
      return { userId, lastActive: new Date(parseInt(lastActive || '0')) };
    })
  );

  await prisma.session.createMany({
    data: sessions.map(s => ({
      userId: s.userId,
      expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      sessionToken: `analytics-${s.userId}-${Date.now()}`,
    })),
    skipDuplicates: true
  });
}
```

**Migration Steps:**
1. Deploy JWT-only code to production
2. Monitor for authentication issues (1 week)
3. Schedule session table cleanup (delete old records)
4. Remove Session model writes from codebase

---

## Phase 3: Architecture & Code Quality 🏗️
**Timeline:** Week 4-5 (44-50 hours)  
**Business Impact:** LOW-MEDIUM - Improves maintainability  
**Dependencies:** None

### 3.1 Add Structured Logging & Monitoring
**Issue ID:** OPS-001  
**Effort:** 8 hours  

**Implementation:**
```typescript
// src/lib/logger.ts
import pino from 'pino';

export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  formatters: {
    level: (label) => {
      return { level: label };
    },
  },
  ...(process.env.NODE_ENV === 'production' && {
    transport: {
      target: 'pino-datadog-transport',
      options: {
        ddClientConf: {
          authMethods: {
            apiKeyAuth: process.env.DATADOG_API_KEY
          }
        },
        ddsource: 'stormcom',
        ddtags: `env:${process.env.NODE_ENV},service:api`
      }
    }
  })
});

// Usage throughout codebase
import { logger } from '@/lib/logger';

// Replace console.error with:
logger.error({ err, userId, storeId, action: 'facebook_sync' }, 'Product sync failed');

// Replace console.log with:
logger.info({ orderId, status: 'imported' }, 'Order imported from Facebook');
```

**Dependencies:**
```bash
npm install pino pino-datadog-transport
```

**Dashboard Creation:**
- Set up Datadog/Grafana dashboard for:
  - Facebook integration error rate
  - Pathao API call success rate
  - Webhook processing time P95/P99
  - Active stores count
  - Orders per hour

---

### 3.2 Document Organization/Store Relationship
**Issue ID:** ARCH-001  
**Effort:** 4 hours (documentation only)  
**OR** 60 hours (full refactor - DEFER to future sprint)

**Documentation Option (Recommended for now):**
```markdown
# StormCom Multi-Tenancy Architecture

## Overview
StormCom uses a two-level tenant hierarchy:
- **Organization**: Billing entity, team management, subscription plan
- **Store**: Business entity, product catalog, orders, customers

## Current State (v1.0)
- **Relationship**: 1 Organization : 1 Store (enforced by unique constraint)
- **Why Two Models?**: Future-proofing for multi-store support

## Data Access Patterns
1. **Authentication**: User → Membership → Organization
2. **Authorization**: User → StoreStaff → Store (permission checks)
3. **Data Queries**: All business data filtered by `storeId`

## Developer Guidelines
- **Query Business Data**: Always filter by `storeId`, not `organizationId`
- **Check Access**: Use `verifyStoreAccess(storeId)` helper
- **Current Store**: Get via `getCurrentStoreId()` from selected store cookie
- **Admin Routes**: Operate at platform level (no store filtering)

## Migration Path (Future)
**If multi-store support added:**
1. Change Store.organizationId unique constraint to non-unique index
2. Add store switcher UI for organizations with multiple stores  
3. Update membership logic to handle multiple stores
4. Add store selection to navigation

**If consolidation desired:**
1. Merge Organization fields into Store model
2. Migrate Membership to reference Store directly
3. Update all references to Organization
4. Estimated effort: 60 hours + testing
```

---

### 3.3 Improve Pathao Credential Handling
**Issue ID:** UX-001  
**Effort:** 4 hours  

**Implementation:**
```typescript
// src/app/dashboard/stores/[storeId]/shipping/pathao-settings-form.tsx
'use client';

import { useState } from 'react';

export function PathaoSettingsForm({ storeId }: { storeId: string }) {
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');

  async function testConnection() {
    setTestStatus('testing');
    
    try {
      const response = await fetch(`/api/shipping/pathao/test-connection`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ storeId })
      });

      if (response.ok) {
        setTestStatus('success');
      } else {
        setTestStatus('error');
      }
    } catch (error) {
      setTestStatus('error');
    }
  }

  return (
    <form>
      {/* Credentials stored on server, never sent to client */}
      
      <div className="space-y-4">
        <div className="flex items-center justify-between p-4 border rounded">
          <div>
            <p className="font-medium">Pathao Credentials</p>
            <p className="text-sm text-muted-foreground">
              Last updated: {lastUpdated ? formatDistanceToNow(lastUpdated) : 'Never'}
            </p>
          </div>
          
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={testConnection}
              disabled={testStatus === 'testing'}
            >
              {testStatus === 'testing' ? 'Testing...' : 'Test Connection'}
            </Button>
            
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowUpdateForm(true)}
            >
              Update Credentials
            </Button>
          </div>
        </div>

        {testStatus === 'success' && (
          <Alert variant="success">
            <CheckCircle className="h-4 w-4" />
            <AlertDescription>
              Connection successful! Credentials are valid.
            </AlertDescription>
          </Alert>
        )}

        {testStatus === 'error' && (
          <Alert variant="destructive">
            <XCircle className="h-4 w-4" />
            <AlertDescription>
              Connection failed. Please check your credentials.
            </AlertDescription>
          </Alert>
        )}
      </div>

      {showUpdateForm && (
        <Dialog open={showUpdateForm} onOpenChange={setShowUpdateForm}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Update Pathao Credentials</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4">
              <Input
                type="text"
                name="clientId"
                label="Client ID"
                required
              />
              <PasswordInput
                name="clientSecret"
                label="Client Secret"
                required
              />
              <Input
                type="text"
                name="username"
                label="Username"
                required
              />
              <PasswordInput
                name="password"
                label="Password"
                required
              />
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowUpdateForm(false)}>
                Cancel
              </Button>
              <Button onClick={handleSaveCredentials}>
                Save & Test
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </form>
  );
}

// API route: POST /api/shipping/pathao/test-connection
export async function POST(request: NextRequest) {
  const { storeId } = await request.json();
  
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: {
      pathaoClientId: true,
      pathaoClientSecret: true,
      pathaoUsername: true,
      pathaoPassword: true
    }
  });

  if (!store?.pathaoClientId) {
    return NextResponse.json({ error: 'Credentials not configured' }, { status: 400 });
  }

  // Test OAuth2 token request
  try {
    const tokenResponse = await fetch('https://api-hermes.pathao.com/oauth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'password',
        client_id: store.pathaoClientId,
        client_secret: store.pathaoClientSecret,
        username: store.pathaoUsername,
        password: store.pathaoPassword
      })
    });

    if (!tokenResponse.ok) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Connection failed' }, { status: 500 });
  }
}
```

---

## Phase 4: Testing & Quality Assurance 🧪
**Timeline:** Week 6-7 (44-83 hours)  
**Business Impact:** LOW - Prevents regressions  
**Dependencies:** Complete Phase 1 first

### 4.1 Multi-Tenant Integration Tests
**Issue ID:** TEST-001  
**Effort:** 20 hours  

**Implementation:**
```typescript
// tests/integration/multi-tenant-isolation.test.ts
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { testApiHandler } from 'next-test-api-route-handler';

const prisma = new PrismaClient();

describe('Multi-Tenant Isolation', () => {
  let store1: any, store2: any;
  let user1: any, user2: any;
  let product1Store1: any, product1Store2: any;

  beforeAll(async () => {
    // Create test fixtures
    store1 = await prisma.store.create({
      data: {
        name: 'Store 1',
        slug: 'store-1',
        organization: {
          create: {
            name: 'Org 1',
            memberships: {
              create: {
                user: {
                  create: {
                    email: 'user1@test.com',
                    name: 'User 1',
                    accountStatus: 'APPROVED'
                  }
                },
                role: 'OWNER'
              }
            }
          }
        }
      },
      include: {
        organization: {
          include: {
            memberships: {
              include: { user: true }
            }
          }
        }
      }
    });

    user1 = store1.organization.memberships[0].user;

    // Create second store with different user
    store2 = await prisma.store.create({
      data: {
        name: 'Store 2',
        slug: 'store-2',
        organization: {
          create: {
            name: 'Org 2',
            memberships: {
              create: {
                user: {
                  create: {
                    email: 'user2@test.com',
                    name: 'User 2',
                    accountStatus: 'APPROVED'
                  }
                },
                role: 'OWNER'
              }
            }
          }
        }
      },
      include: {
        organization: {
          include: {
            memberships: {
              include: { user: true }
            }
          }
        }
      }
    });

    user2 = store2.organization.memberships[0].user;

    // Create test products
    product1Store1 = await prisma.product.create({
      data: {
        name: 'Product 1 Store 1',
        slug: 'product-1-store-1',
        price: 100,
        storeId: store1.id,
        variants: {
          create: {
            sku: 'SKU1-STORE1',
            price: 100,
            isDefault: true
          }
        }
      }
    });

    product1Store2 = await prisma.product.create({
      data: {
        name: 'Product 1 Store 2',
        slug: 'product-1-store-2',
        price: 100,
        storeId: store2.id,
        variants: {
          create: {
            sku: 'SKU1-STORE2',
            price: 100,
            isDefault: true
          }
        }
      }
    });
  });

  afterAll(async () => {
    await prisma.$transaction([
      prisma.product.deleteMany(),
      prisma.store.deleteMany(),
      prisma.organization.deleteMany(),
      prisma.user.deleteMany()
    ]);
  });

  it('should only return products from user1 store', async () => {
    const response = await testApiHandler({
      appHandler: {
        GET: (await import('@/app/api/products/route')).GET
      },
      test: async ({ fetch }) => {
        const res = await fetch({
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            Cookie: `next-auth.session-token=${await createSessionToken(user1.id)}`
          },
          url: `/api/products?storeId=${store1.id}`
        });

        const data = await res.json();
        expect(data.products).toHaveLength(1);
        expect(data.products[0].id).toBe(product1Store1.id);
        expect(data.products[0].storeId).toBe(store1.id);
      }
    });
  });

  it('should NOT allow user1 to access store2 products', async () => {
    const response = await testApiHandler({
      appHandler: {
        GET: (await import('@/app/api/products/route')).GET
      },
      test: async ({ fetch }) => {
        const res = await fetch({
          method: 'GET',
          headers: {
            Cookie: `next-auth.session-token=${await createSessionToken(user1.id)}`
          },
          url: `/api/products?storeId=${store2.id}`
        });

        expect(res.status).toBe(403);
      }
    });
  });

  it('should NOT return store2 products in store1 query', async () => {
    const products = await prisma.product.findMany({
      where: { storeId: store1.id }
    });

    expect(products).toHaveLength(1);
    expect(products[0].storeId).toBe(store1.id);
    expect(products.every(p => p.storeId !== store2.id)).toBe(true);
  });

  it('should isolate orders by store', async () => {
    // Create orders in both stores
    const order1 = await prisma.order.create({
      data: {
        orderNumber: 'ORD-STORE1-001',
        storeId: store1.id,
        customerId: user1.id,
        status: 'PENDING',
        subtotal: 100,
        total: 100
      }
    });

    const order2 = await prisma.order.create({
      data: {
        orderNumber: 'ORD-STORE2-001',
        storeId: store2.id,
        customerId: user2.id,
        status: 'PENDING',
        subtotal: 100,
        total: 100
      }
    });

    // Query store1 orders
    const store1Orders = await prisma.order.findMany({
      where: { storeId: store1.id }
    });

    expect(store1Orders).toHaveLength(1);
    expect(store1Orders[0].id).toBe(order1.id);
    expect(store1Orders.every(o => o.storeId === store1.id)).toBe(true);
  });
});

async function createSessionToken(userId: string): Promise<string> {
  const session = await prisma.session.create({
    data: {
      userId,
      sessionToken: `test-token-${userId}-${Date.now()}`,
      expires: new Date(Date.now() + 24 * 60 * 60 * 1000)
    }
  });
  return session.sessionToken;
}
```

**Test Coverage Goals:**
- [ ] Product queries isolated by store
- [ ] Order queries isolated by store
- [ ] Customer queries isolated by store
- [ ] User cannot access other store's data
- [ ] Super admin can access all stores
- [ ] Store staff can only access assigned store
- [ ] Organization member can access member org's store

---

## Phase 5: Continuous Improvement 🔄
**Ongoing** - Implement as capacity allows

### 5.1 API Documentation with OpenAPI
**Effort:** 16 hours  
**Tool:** `next-swagger-doc`

### 5.2 End-to-End Testing with Playwright
**Effort:** 24 hours initial + 2 hours per feature  
**Coverage:** Happy paths for critical flows

### 5.3 Database Query Performance Monitoring
**Effort:** 8 hours setup + ongoing  
**Tool:** Prisma Pulse or pg_stat_statements

---

## Success Metrics

### Security Metrics
- [ ] 100% of API credentials encrypted at rest
- [ ] Zero multi-tenant data leakage incidents
- [ ] Admin actions 100% logged with IP/user agent
- [ ] Webhook replay attacks blocked (0% success rate)

### Performance Metrics
- [ ] API P95 latency < 500ms
- [ ] Database connection pool utilization < 70%
- [ ] Cache hit rate > 80% for product/category queries
- [ ] Guest order lookup < 100ms
- [ ] Checkout completion < 2 seconds

### Quality Metrics
- [ ] Code coverage > 70% for business logic
- [ ] Zero critical/high vulnerabilities in dependencies
- [ ] All PRs require passing tests
- [ ] Documentation coverage > 80%

---

## Risk Mitigation

### Rollback Plans
1. **Encryption Migration**: Keep encrypted and plaintext columns for 7 days during transition
2. **JWT Sessions**: Feature flag to revert to database sessions if issues arise
3. **Batch API**: Fallback to individual sync if batch fails
4. **Rate Limiting**: Admin override env var for emergencies

### Testing Strategy
1. **Staging Environment**: Deploy all changes to staging first
2. **Canary Deployment**: Roll out to 10% of traffic, monitor for 24h
3. **Feature Flags**: Use for risky changes (LaunchDarkly or custom)
4. **Rollback Monitoring**: Alert on error rate spike (>5% increase)

---

## Resource Allocation

### Recommended Team Structure
- **Phase 1 (Critical Security)**: 2 senior developers full-time
- **Phase 2 (Performance)**: 1 mid-level developer
- **Phase 3 (Architecture)**: 1 senior developer + tech lead (review only)
- **Phase 4 (Testing)**: 1 QA engineer + 1 developer

### Budget Estimate
- **Engineering**: 177-225 hours × $75/hr = **$13,275 - $16,875**
- **Infrastructure**: Redis hosting $50/month, Datadog $100/month
- **Tools**: Sentry $29/month, GitHub Actions minutes $0 (included)
- **Total First Year**: **$15,000 - $18,000**

---

## Conclusion

This plan addresses all 14 findings with a pragmatic, risk-based approach. **Phase 1 (Critical Security)** must be completed before public launch. **Phase 2 (Performance)** significantly improves UX and reduces infrastructure costs. **Phases 3-4** improve long-term maintainability and confidence.

**Recommended execution order:**
1. Week 1-2: SEC-001 (encryption) + SEC-002 (replay protection) in parallel
2. Week 2-3: SEC-003 (admin security) + DATA-001 (soft delete)
3. Week 3: PERF-001, PERF-002, PERF-003 in parallel
4. Week 4-5: OPS-001 (logging) + ARCH-001 (docs) + UX-001
5. Week 6-7: TEST-001 (integration tests)

**Go/No-Go for Production:**
- ✅ MUST: Phase 1 complete (security)
- ✅ SHOULD: Phase 2 items 2.1, 2.2 (performance quick wins)
- ⚠️ NICE TO HAVE: Phase 3-4 (can be post-launch)
