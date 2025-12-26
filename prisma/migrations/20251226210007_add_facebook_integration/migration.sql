-- DropForeignKey
ALTER TABLE "WebhookDelivery" DROP CONSTRAINT "WebhookDelivery_webhookId_fkey";

-- CreateTable
CREATE TABLE "facebook_integrations" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "pageId" TEXT NOT NULL,
    "pageName" TEXT NOT NULL,
    "pageAccessToken" TEXT NOT NULL,
    "tokenExpiresAt" TIMESTAMP(3),
    "catalogId" TEXT,
    "catalogName" TEXT,
    "instagramAccountId" TEXT,
    "instagramUsername" TEXT,
    "pixelId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastSyncAt" TIMESTAMP(3),
    "oauthState" TEXT,
    "webhookVerifyToken" TEXT,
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
    "retailerId" TEXT NOT NULL,
    "syncStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "lastSyncedAt" TIMESTAMP(3),
    "syncError" TEXT,
    "availabilityStatus" TEXT NOT NULL DEFAULT 'in stock',
    "condition" TEXT NOT NULL DEFAULT 'new',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "facebook_products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "facebook_orders" (
    "id" TEXT NOT NULL,
    "integrationId" TEXT NOT NULL,
    "facebookOrderId" TEXT NOT NULL,
    "merchantOrderId" TEXT,
    "orderId" TEXT,
    "buyerName" TEXT NOT NULL,
    "buyerEmail" TEXT,
    "buyerPhone" TEXT,
    "shippingStreet1" TEXT,
    "shippingStreet2" TEXT,
    "shippingCity" TEXT,
    "shippingState" TEXT,
    "shippingPostalCode" TEXT,
    "shippingCountry" TEXT,
    "facebookStatus" TEXT NOT NULL,
    "paymentStatus" TEXT NOT NULL,
    "trackingNumber" TEXT,
    "trackingCarrier" TEXT,
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'BDT',
    "rawPayload" TEXT,
    "processingStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "processingError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "facebook_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "facebook_messages" (
    "id" TEXT NOT NULL,
    "integrationId" TEXT NOT NULL,
    "facebookMessageId" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "senderName" TEXT,
    "messageText" TEXT,
    "attachments" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL,
    "isFromCustomer" BOOLEAN NOT NULL DEFAULT true,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "isReplied" BOOLEAN NOT NULL DEFAULT false,
    "handledBy" TEXT,
    "handledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "facebook_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "facebook_sync_logs" (
    "id" TEXT NOT NULL,
    "integrationId" TEXT NOT NULL,
    "operation" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "externalId" TEXT,
    "status" TEXT NOT NULL,
    "errorMessage" TEXT,
    "errorCode" TEXT,
    "requestData" TEXT,
    "responseData" TEXT,
    "duration" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "facebook_sync_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "facebook_integrations_storeId_key" ON "facebook_integrations"("storeId");

-- CreateIndex
CREATE UNIQUE INDEX "facebook_integrations_pageId_key" ON "facebook_integrations"("pageId");

-- CreateIndex
CREATE UNIQUE INDEX "facebook_integrations_catalogId_key" ON "facebook_integrations"("catalogId");

-- CreateIndex
CREATE UNIQUE INDEX "facebook_integrations_instagramAccountId_key" ON "facebook_integrations"("instagramAccountId");

-- CreateIndex
CREATE INDEX "facebook_integrations_storeId_idx" ON "facebook_integrations"("storeId");

-- CreateIndex
CREATE INDEX "facebook_integrations_pageId_idx" ON "facebook_integrations"("pageId");

-- CreateIndex
CREATE INDEX "facebook_integrations_catalogId_idx" ON "facebook_integrations"("catalogId");

-- CreateIndex
CREATE INDEX "facebook_products_productId_idx" ON "facebook_products"("productId");

-- CreateIndex
CREATE INDEX "facebook_products_syncStatus_idx" ON "facebook_products"("syncStatus");

-- CreateIndex
CREATE UNIQUE INDEX "facebook_products_integrationId_productId_key" ON "facebook_products"("integrationId", "productId");

-- CreateIndex
CREATE UNIQUE INDEX "facebook_products_integrationId_facebookProductId_key" ON "facebook_products"("integrationId", "facebookProductId");

-- CreateIndex
CREATE UNIQUE INDEX "facebook_products_integrationId_retailerId_key" ON "facebook_products"("integrationId", "retailerId");

-- CreateIndex
CREATE UNIQUE INDEX "facebook_orders_facebookOrderId_key" ON "facebook_orders"("facebookOrderId");

-- CreateIndex
CREATE UNIQUE INDEX "facebook_orders_orderId_key" ON "facebook_orders"("orderId");

-- CreateIndex
CREATE INDEX "facebook_orders_integrationId_idx" ON "facebook_orders"("integrationId");

-- CreateIndex
CREATE INDEX "facebook_orders_facebookOrderId_idx" ON "facebook_orders"("facebookOrderId");

-- CreateIndex
CREATE INDEX "facebook_orders_orderId_idx" ON "facebook_orders"("orderId");

-- CreateIndex
CREATE INDEX "facebook_orders_processingStatus_idx" ON "facebook_orders"("processingStatus");

-- CreateIndex
CREATE INDEX "facebook_orders_createdAt_idx" ON "facebook_orders"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "facebook_messages_facebookMessageId_key" ON "facebook_messages"("facebookMessageId");

-- CreateIndex
CREATE INDEX "facebook_messages_integrationId_idx" ON "facebook_messages"("integrationId");

-- CreateIndex
CREATE INDEX "facebook_messages_conversationId_idx" ON "facebook_messages"("conversationId");

-- CreateIndex
CREATE INDEX "facebook_messages_senderId_idx" ON "facebook_messages"("senderId");

-- CreateIndex
CREATE INDEX "facebook_messages_isRead_idx" ON "facebook_messages"("isRead");

-- CreateIndex
CREATE INDEX "facebook_messages_timestamp_idx" ON "facebook_messages"("timestamp");

-- CreateIndex
CREATE INDEX "facebook_sync_logs_integrationId_createdAt_idx" ON "facebook_sync_logs"("integrationId", "createdAt");

-- CreateIndex
CREATE INDEX "facebook_sync_logs_status_idx" ON "facebook_sync_logs"("status");

-- CreateIndex
CREATE INDEX "facebook_sync_logs_operation_idx" ON "facebook_sync_logs"("operation");

-- CreateIndex
CREATE INDEX "facebook_sync_logs_createdAt_idx" ON "facebook_sync_logs"("createdAt");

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
ALTER TABLE "facebook_orders" ADD CONSTRAINT "facebook_orders_integrationId_fkey" FOREIGN KEY ("integrationId") REFERENCES "facebook_integrations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "facebook_orders" ADD CONSTRAINT "facebook_orders_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "facebook_messages" ADD CONSTRAINT "facebook_messages_integrationId_fkey" FOREIGN KEY ("integrationId") REFERENCES "facebook_integrations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "facebook_sync_logs" ADD CONSTRAINT "facebook_sync_logs_integrationId_fkey" FOREIGN KEY ("integrationId") REFERENCES "facebook_integrations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
