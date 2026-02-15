# Schema Fix Status & Strategy

## Current Status (After Investigation)

### ✅ Phase 1 & 2: COMPLETED
- All merge conflicts resolved (commit 99b05190)
- All 19 database migrations working perfectly (commit 7d896d64)
- Database structure is CORRECT and fully operational

### ⚠️  Phase 3: CRITICAL DISCOVERY
- **Original TypeScript Errors**: 434 errors across 66 files
- **Root Cause**: schema.prisma is missing 8-10 migrations worth of changes
- **Database vs Schema**: Database has 48+ models, schema.prisma only has 36

### ❌ Introspection Attempt: FAILED
- Ran `prisma db pull --force` to sync schema with database
- **Problem**: Introspection rewrote entire schema, removing:
  - Default values (`@default(cuid())` → required fields)
  - Enum definitions
  - Comments and documentation
  - Careful relationship configurations
- **Result**: 1043 errors (WORSE than before)
- **Action**: Reverted schema to original state

## Missing Models (Need Manual Addition)

Based on migration 20260129045952_add_facebook_integration_tables:

### 1. FacebookIntegration (Core model)
```prisma
model FacebookIntegration {
  id                  String   @id @default(cuid())
  storeId             String   @unique
  accessToken         String
  tokenExpiresAt      DateTime?
  refreshToken        String?
  appSecret           String?
  pageId              String
  pageName            String
  pageCategory        String?
  catalogId           String?
  catalogName         String?
  businessId          String?
  commerceAccountId   String?
  isActive            Boolean  @default(true)
  lastSyncAt          DateTime?
  lastError           String?
  errorCount          Int      @default(0)
  autoSyncEnabled     Boolean  @default(true)
  syncInterval        Int      @default(15)
  webhookSecret       String?
  webhookVerifyToken  String?
  orderImportEnabled  Boolean  @default(true)
  inventorySyncEnabled Boolean @default(true)
  messengerEnabled    Boolean  @default(false)
  createdAt           DateTime @default(now())
  updatedAt           DateTime @updatedAt

  store                      Store                          @relation(fields: [storeId], references: [id], onDelete: Cascade)
  products                   FacebookProduct[]
  inventorySnapshots         FacebookInventorySnapshot[]
  orders                     FacebookOrder[]
  conversations              FacebookConversation[]

  @@index([storeId, isActive])
  @@index([pageId])
  @@index([catalogId])
  @@index([commerceAccountId])
  @@map("facebook_integrations")
}
```

### 2. FacebookProduct
```prisma
model FacebookProduct {
  id                String   @id @default(cuid())
  integrationId     String
  productId         String
  facebookProductId String
  catalogId         String
  syncStatus        String   @default("pending")
  lastSyncAt        DateTime?
  lastSyncError     String?
  syncAttempts      Int      @default(0)
  lastSyncedData    String?
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt

  integration FacebookIntegration @relation(fields: [integrationId], references: [id], onDelete: Cascade)
  product     Product            @relation(fields: [productId], references: [id], onDelete: Cascade)

  @@unique([integrationId, productId])
  @@unique([integrationId, facebookProductId])
  @@index([integrationId, syncStatus])
  @@index([productId])
  @@index([facebookProductId])
  @@map("facebook_products")
}
```

### 3. FacebookInventorySnapshot
```prisma
model FacebookInventorySnapshot {
  id                String   @id @default(cuid())
  integrationId     String
  productId         String
  facebookProductId String
  quantity          Int
  lastSyncedQty     Int?
  pendingSync       Boolean  @default(false)
  lastSyncAt        DateTime?
  lastSyncError     String?
  syncAttempts      Int      @default(0)
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt

  integration FacebookIntegration @relation(fields: [integrationId], references: [id], onDelete: Cascade)
  product     Product            @relation(fields: [productId], references: [id], onDelete: Cascade)

  @@unique([integrationId, productId])
  @@index([integrationId, pendingSync])
  @@index([productId])
  @@index([facebookProductId])
  @@map("facebook_inventory_snapshots")
}
```

### 4. FacebookOrder
```prisma
model FacebookOrder {
  id                      String   @id @default(cuid())
  integrationId           String
  orderId                 String?  @unique
  facebookOrderId         String   @unique
  facebookOrderNumber     String?
  channel                 String   @default("facebook")
  orderStatus             String
  paymentStatus           String?
  shippingCarrier         String?
  shippingTrackingNumber  String?
  shippingMethodName      String?
  shippedAt               DateTime?
  orderData               String
  importStatus            String   @default("pending")
  importedAt              DateTime?
  importError             String?
  importAttempts          Int      @default(0)
  webhookEventId          String?
  createdAt               DateTime @default(now())
  updatedAt               DateTime @updatedAt

  integration FacebookIntegration @relation(fields: [integrationId], references: [id], onDelete: Cascade)
  order       Order?             @relation(fields: [orderId], references: [id], onDelete: SetNull)

  @@unique([integrationId, facebookOrderId])
  @@index([integrationId, importStatus])
  @@index([integrationId, orderStatus])
  @@index([facebookOrderId])
  @@index([orderId])
  @@map("facebook_orders")
}
```

### 5. FacebookConversation
```prisma
model FacebookConversation {
  id              String   @id @default(cuid())
  integrationId   String
  conversationId  String
  customerId      String?
  customerName    String?
  customerEmail   String?
  messageCount    Int      @default(0)
  unreadCount     Int      @default(0)
  snippet         String?
  isArchived      Boolean  @default(false)
  lastMessageAt   DateTime?
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  integration FacebookIntegration @relation(fields: [integrationId], references: [id], onDelete: Cascade)
  messages    FacebookMessage[]

  @@unique([integrationId, conversationId])
  @@index([integrationId, isArchived])
  @@index([integrationId, lastMessageAt])
  @@index([conversationId])
  @@map("facebook_conversations")
}
```

### 6. FacebookMessage
```prisma
model FacebookMessage {
  id                 String   @id @default(cuid())
  conversationId     String
  facebookMessageId  String   @unique
  text               String?
  attachments        String?
  fromUserId         String
  fromUserName       String?
  toUserId           String?
  isFromCustomer     Boolean
  isRead             Boolean  @default(false)
  deliveredAt        DateTime?
  readAt             DateTime?
  createdAt          DateTime @default(now())

  conversation FacebookConversation @relation(fields: [conversationId], references: [id], onDelete: Cascade)

  @@index([conversationId, createdAt])
  @@index([facebookMessageId])
  @@index([fromUserId])
  @@map("facebook_messages")
}
```

### 7-9. Additional Facebook Models
- `FacebookWebhookLog`
- `FacebookOAuthState`
- `FacebookCheckoutSession`

*(See full migration file for complete structures)*

## Missing Fields in Existing Models

### Store Model (from migration 20260203111109)
```prisma
// Add to existing Store model:
pathaoEnabled         Boolean   @default(false)
pathaoClientId        String?
pathaoClientSecret    String?
pathaoUsername        String?
pathaoPassword        String?
pathaoMode            String?   @default("sandbox")
pathaoStoreId         Int?
pathaoStoreName       String?
pathaoAccessToken     String?
pathaoRefreshToken    String?
pathaoTokenExpiry     DateTime?
```

### Product Model (from migration 20260210)
```prisma
// Add to existing Product model:
discountType          DiscountType?  @default(NONE)
discountValue         Float?
discountStartDate     DateTime?
discountEndDate       DateTime?
courierPriceInsideDhaka Float?  // from migration 20260202
```

### ProductVariant Model (from migration 20260210)
```prisma
// Add to existing ProductVariant model:
discountType          DiscountType?  @default(NONE)
discountValue         Float?
discountStartDate     DateTime?
discountEndDate       DateTime?
```

### Order Model (from migration 20260210)
```prisma
// Add to existing Order model:
shippingStatus        String?
trackingNumber        String?
shippedAt             DateTime?
deliveredAt           DateTime?
facebookOrder         FacebookOrder?  @relation(fields: [facebookOrderId], references: [id])
facebookOrderId       String?
```

## Enum Corrections Needed

### DiscountType
```prisma
// Current (WRONG):
enum DiscountType {
  PERCENTAGE
  FIXED
  FREE_SHIPPING
}

// Should be (CORRECT):
enum DiscountType {
  NONE           // Add this for default value
  PERCENTAGE
  FIXED_AMOUNT   // Rename from FIXED
  FREE_SHIPPING
}
```

## Other Missing Models

From other migrations:
- **ConversionEvent** (migration 20260203233725)
- **FacebookBatchJob** (migration 20260131195755)
- **StorefrontVersion** (migration 20260213191300) - might already exist

## Recommended Strategy

### Option 1: Manual Reconstruction (SAFE & PRECISE)
**Pros:**
- Preserves all defaults and current schema structure
- No risk of breaking existing models
- Full control over additions
- Can add models incrementally and test

**Cons:**
- Time-consuming (1-2 hours for all models)
- Manual translation from SQL to Prisma syntax
- Need to verify all relations carefully

**Steps:**
1. Add Facebook models (9 models) to schema
2. Add missing fields to Store, Product, ProductVariant, Order
3. Fix DiscountType enum
4. Add ConversionEvent and other missing models
5. Run `prisma generate`
6. Run type-check to verify errors resolved
7. Create "schema sync" migration to record changes

### Option 2: Selective Introspection (EXPERIMENTAL)
**Pros:**
- Faster
- Guaranteed to match database

**Cons:**
- Risk of losing existing defaults again
- Would need to carefully merge introspected models with existing ones
- More complex merging logic

**Steps:**
1. Run introspection into temporary file
2. Extract only missing models from introspected schema
3. Manually merge into existing schema
4. Restore all defaults manually anyway

### Option 3: Check Main Branch First (INVESTIGATIVE)
**Pros:**
- Might find schema already fixed in main branch
- Could simply merge from main

**Cons:**
- Might have same issue
- Doesn't solve the problem if main is also behind

**Steps:**
1. Check main branch schema.prisma
2. Compare with current branch
3. If main is ahead, merge from there
4. Otherwise, fall back to Option 1

## Recommendation

**Start with Option 3** (check main branch), then proceed with **Option 1** (manual reconstruction) if needed.

Main branch might have newer schema updates that could resolve this. If not, manual reconstruction is the safest path forward.

## Estimated Timeline

- **Option 3 check**: 5 minutes
- **Manual reconstruction** (if needed): 60-90 minutes
  - Facebook models: 30-40 minutes
  - Field additions: 15-20 minutes
  - Other models: 15-20 minutes
  - Testing & verification: 10-15 minutes

## Next Steps

1. Check main branch schema status
2. Compare main vs current branch schema
3. If main is ahead: Merge schema from main
4. If main is behind: Proceed with manual reconstruction
5. After schema fixed: Re-run type-check
6. Create schema sync migration
7. Resume codebase review (API/DB/UI)
