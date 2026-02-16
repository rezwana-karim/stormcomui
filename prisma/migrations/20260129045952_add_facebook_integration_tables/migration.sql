-- DropForeignKey (conditional - only drop if exists)
DO $$ BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'WebhookDelivery_webhookId_fkey'
    ) THEN
        ALTER TABLE "WebhookDelivery" DROP CONSTRAINT "WebhookDelivery_webhookId_fkey";
    END IF;
END $$;

-- CreateTable
CREATE TABLE "facebook_integrations" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "accessToken" TEXT NOT NULL,
    "tokenExpiresAt" TIMESTAMP(3),
    "refreshToken" TEXT,
    "appSecret" TEXT,
    "pageId" TEXT NOT NULL,
    "pageName" TEXT NOT NULL,
    "pageCategory" TEXT,
    "catalogId" TEXT,
    "catalogName" TEXT,
    "businessId" TEXT,
    "commerceAccountId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastSyncAt" TIMESTAMP(3),
    "lastError" TEXT,
    "errorCount" INTEGER NOT NULL DEFAULT 0,
    "autoSyncEnabled" BOOLEAN NOT NULL DEFAULT true,
    "syncInterval" INTEGER NOT NULL DEFAULT 15,
    "webhookSecret" TEXT,
    "webhookVerifyToken" TEXT,
    "orderImportEnabled" BOOLEAN NOT NULL DEFAULT true,
    "inventorySyncEnabled" BOOLEAN NOT NULL DEFAULT true,
    "messengerEnabled" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "facebook_integrations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "facebook_products" (
    "id" TEXT NOT NULL,
    "integrationId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "facebookProductId" TEXT NOT NULL,
    "catalogId" TEXT NOT NULL,
    "syncStatus" TEXT NOT NULL DEFAULT 'pending',
    "lastSyncAt" TIMESTAMP(3),
    "lastSyncError" TEXT,
    "syncAttempts" INTEGER NOT NULL DEFAULT 0,
    "lastSyncedData" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "facebook_products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "facebook_inventory_snapshots" (
    "id" TEXT NOT NULL,
    "integrationId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "facebookProductId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "lastSyncedQty" INTEGER,
    "pendingSync" BOOLEAN NOT NULL DEFAULT false,
    "lastSyncAt" TIMESTAMP(3),
    "lastSyncError" TEXT,
    "syncAttempts" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "facebook_inventory_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "facebook_orders" (
    "id" TEXT NOT NULL,
    "integrationId" TEXT NOT NULL,
    "orderId" TEXT,
    "facebookOrderId" TEXT NOT NULL,
    "facebookOrderNumber" TEXT,
    "channel" TEXT NOT NULL DEFAULT 'facebook',
    "orderStatus" TEXT NOT NULL,
    "paymentStatus" TEXT,
    "shippingCarrier" TEXT,
    "shippingTrackingNumber" TEXT,
    "shippingMethodName" TEXT,
    "shippedAt" TIMESTAMP(3),
    "orderData" TEXT NOT NULL,
    "importStatus" TEXT NOT NULL DEFAULT 'pending',
    "importedAt" TIMESTAMP(3),
    "importError" TEXT,
    "importAttempts" INTEGER NOT NULL DEFAULT 0,
    "webhookEventId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "facebook_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "facebook_conversations" (
    "id" TEXT NOT NULL,
    "integrationId" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "customerId" TEXT,
    "customerName" TEXT,
    "customerEmail" TEXT,
    "messageCount" INTEGER NOT NULL DEFAULT 0,
    "unreadCount" INTEGER NOT NULL DEFAULT 0,
    "snippet" TEXT,
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "lastMessageAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "facebook_conversations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "facebook_messages" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "facebookMessageId" TEXT NOT NULL,
    "text" TEXT,
    "attachments" TEXT,
    "fromUserId" TEXT NOT NULL,
    "fromUserName" TEXT,
    "toUserId" TEXT,
    "isFromCustomer" BOOLEAN NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "deliveredAt" TIMESTAMP(3),
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "facebook_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "facebook_webhook_logs" (
    "id" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "objectType" TEXT NOT NULL,
    "payload" TEXT NOT NULL,
    "signature" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "processedAt" TIMESTAMP(3),
    "error" TEXT,
    "eventId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "facebook_webhook_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "facebook_oauth_states" (
    "id" TEXT NOT NULL,
    "stateToken" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "facebook_oauth_states_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "facebook_checkout_sessions" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "products" TEXT NOT NULL,
    "coupon" TEXT,
    "cartOrigin" TEXT NOT NULL,
    "utmParams" TEXT,
    "redirectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "orderId" TEXT,

    CONSTRAINT "facebook_checkout_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "facebook_integrations_storeId_key" ON "facebook_integrations"("storeId");

-- CreateIndex
CREATE INDEX "facebook_integrations_storeId_isActive_idx" ON "facebook_integrations"("storeId", "isActive");

-- CreateIndex
CREATE INDEX "facebook_integrations_pageId_idx" ON "facebook_integrations"("pageId");

-- CreateIndex
CREATE INDEX "facebook_integrations_catalogId_idx" ON "facebook_integrations"("catalogId");

-- CreateIndex
CREATE INDEX "facebook_integrations_commerceAccountId_idx" ON "facebook_integrations"("commerceAccountId");

-- CreateIndex
CREATE INDEX "facebook_products_integrationId_syncStatus_idx" ON "facebook_products"("integrationId", "syncStatus");

-- CreateIndex
CREATE INDEX "facebook_products_productId_idx" ON "facebook_products"("productId");

-- CreateIndex
CREATE INDEX "facebook_products_facebookProductId_idx" ON "facebook_products"("facebookProductId");

-- CreateIndex
CREATE UNIQUE INDEX "facebook_products_integrationId_productId_key" ON "facebook_products"("integrationId", "productId");

-- CreateIndex
CREATE UNIQUE INDEX "facebook_products_integrationId_facebookProductId_key" ON "facebook_products"("integrationId", "facebookProductId");

-- CreateIndex
CREATE INDEX "facebook_inventory_snapshots_integrationId_pendingSync_idx" ON "facebook_inventory_snapshots"("integrationId", "pendingSync");

-- CreateIndex
CREATE INDEX "facebook_inventory_snapshots_productId_idx" ON "facebook_inventory_snapshots"("productId");

-- CreateIndex
CREATE INDEX "facebook_inventory_snapshots_facebookProductId_idx" ON "facebook_inventory_snapshots"("facebookProductId");

-- CreateIndex
CREATE UNIQUE INDEX "facebook_inventory_snapshots_integrationId_productId_key" ON "facebook_inventory_snapshots"("integrationId", "productId");

-- CreateIndex
CREATE UNIQUE INDEX "facebook_orders_orderId_key" ON "facebook_orders"("orderId");

-- CreateIndex
CREATE UNIQUE INDEX "facebook_orders_facebookOrderId_key" ON "facebook_orders"("facebookOrderId");

-- CreateIndex
CREATE INDEX "facebook_orders_integrationId_importStatus_idx" ON "facebook_orders"("integrationId", "importStatus");

-- CreateIndex
CREATE INDEX "facebook_orders_integrationId_orderStatus_idx" ON "facebook_orders"("integrationId", "orderStatus");

-- CreateIndex
CREATE INDEX "facebook_orders_facebookOrderId_idx" ON "facebook_orders"("facebookOrderId");

-- CreateIndex
CREATE INDEX "facebook_orders_orderId_idx" ON "facebook_orders"("orderId");

-- CreateIndex
CREATE UNIQUE INDEX "facebook_orders_integrationId_facebookOrderId_key" ON "facebook_orders"("integrationId", "facebookOrderId");

-- CreateIndex
CREATE INDEX "facebook_conversations_integrationId_isArchived_idx" ON "facebook_conversations"("integrationId", "isArchived");

-- CreateIndex
CREATE INDEX "facebook_conversations_integrationId_lastMessageAt_idx" ON "facebook_conversations"("integrationId", "lastMessageAt");

-- CreateIndex
CREATE INDEX "facebook_conversations_conversationId_idx" ON "facebook_conversations"("conversationId");

-- CreateIndex
CREATE UNIQUE INDEX "facebook_conversations_integrationId_conversationId_key" ON "facebook_conversations"("integrationId", "conversationId");

-- CreateIndex
CREATE UNIQUE INDEX "facebook_messages_facebookMessageId_key" ON "facebook_messages"("facebookMessageId");

-- CreateIndex
CREATE INDEX "facebook_messages_conversationId_createdAt_idx" ON "facebook_messages"("conversationId", "createdAt");

-- CreateIndex
CREATE INDEX "facebook_messages_facebookMessageId_idx" ON "facebook_messages"("facebookMessageId");

-- CreateIndex
CREATE INDEX "facebook_messages_fromUserId_idx" ON "facebook_messages"("fromUserId");

-- CreateIndex
CREATE UNIQUE INDEX "facebook_webhook_logs_eventId_key" ON "facebook_webhook_logs"("eventId");

-- CreateIndex
CREATE INDEX "facebook_webhook_logs_eventType_status_idx" ON "facebook_webhook_logs"("eventType", "status");

-- CreateIndex
CREATE INDEX "facebook_webhook_logs_createdAt_idx" ON "facebook_webhook_logs"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "facebook_oauth_states_stateToken_key" ON "facebook_oauth_states"("stateToken");

-- CreateIndex
CREATE INDEX "facebook_oauth_states_stateToken_idx" ON "facebook_oauth_states"("stateToken");

-- CreateIndex
CREATE INDEX "facebook_oauth_states_expiresAt_idx" ON "facebook_oauth_states"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "facebook_checkout_sessions_sessionId_key" ON "facebook_checkout_sessions"("sessionId");

-- CreateIndex
CREATE UNIQUE INDEX "facebook_checkout_sessions_orderId_key" ON "facebook_checkout_sessions"("orderId");

-- CreateIndex
CREATE INDEX "facebook_checkout_sessions_storeId_sessionId_idx" ON "facebook_checkout_sessions"("storeId", "sessionId");

-- CreateIndex
CREATE INDEX "facebook_checkout_sessions_orderId_idx" ON "facebook_checkout_sessions"("orderId");

-- CreateIndex
CREATE INDEX "facebook_checkout_sessions_redirectedAt_idx" ON "facebook_checkout_sessions"("redirectedAt");

-- CreateIndex
CREATE INDEX "Customer_storeId_totalSpent_idx" ON "Customer"("storeId", "totalSpent");

-- CreateIndex
CREATE INDEX "Customer_storeId_lastOrderAt_totalOrders_idx" ON "Customer"("storeId", "lastOrderAt", "totalOrders");

-- CreateIndex
CREATE INDEX "Customer_storeId_createdAt_idx" ON "Customer"("storeId", "createdAt");

-- CreateIndex
CREATE INDEX "Order_storeId_paymentStatus_createdAt_idx" ON "Order"("storeId", "paymentStatus", "createdAt");

-- CreateIndex
CREATE INDEX "Product_storeId_isFeatured_status_idx" ON "Product"("storeId", "isFeatured", "status");

-- CreateIndex
CREATE INDEX "Product_storeId_price_status_idx" ON "Product"("storeId", "price", "status");

-- CreateIndex
CREATE INDEX "Product_name_idx" ON "Product"("name");

-- AddForeignKey
ALTER TABLE "facebook_integrations" ADD CONSTRAINT "facebook_integrations_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "facebook_products" ADD CONSTRAINT "facebook_products_integrationId_fkey" FOREIGN KEY ("integrationId") REFERENCES "facebook_integrations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "facebook_products" ADD CONSTRAINT "facebook_products_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "facebook_inventory_snapshots" ADD CONSTRAINT "facebook_inventory_snapshots_integrationId_fkey" FOREIGN KEY ("integrationId") REFERENCES "facebook_integrations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "facebook_inventory_snapshots" ADD CONSTRAINT "facebook_inventory_snapshots_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "facebook_orders" ADD CONSTRAINT "facebook_orders_integrationId_fkey" FOREIGN KEY ("integrationId") REFERENCES "facebook_integrations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "facebook_orders" ADD CONSTRAINT "facebook_orders_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "facebook_conversations" ADD CONSTRAINT "facebook_conversations_integrationId_fkey" FOREIGN KEY ("integrationId") REFERENCES "facebook_integrations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "facebook_messages" ADD CONSTRAINT "facebook_messages_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "facebook_conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "facebook_checkout_sessions" ADD CONSTRAINT "facebook_checkout_sessions_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "facebook_checkout_sessions" ADD CONSTRAINT "facebook_checkout_sessions_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE;
