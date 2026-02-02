-- CreateEnum
CREATE TYPE "CartStatus" AS ENUM ('ACTIVE', 'CHECKOUT_INITIATED', 'ABANDONED', 'RECOVERY_SENT', 'RECOVERED', 'CONVERTED', 'EXPIRED', 'MERGED');

-- CreateEnum
CREATE TYPE "RecoveryMessageStatus" AS ENUM ('PENDING', 'SENDING', 'SENT', 'DELIVERED', 'READ', 'CLICKED', 'FAILED', 'BOUNCED', 'BLOCKED');

-- CreateEnum
CREATE TYPE "RecoveryChannel" AS ENUM ('MESSENGER', 'EMAIL', 'SMS', 'PUSH', 'RETARGETING');

-- CreateTable
CREATE TABLE "carts" (
    "id" TEXT NOT NULL,
    "storeId" TEXT,
    "userId" TEXT,
    "sessionId" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "messengerPsid" TEXT,
    "status" "CartStatus" NOT NULL DEFAULT 'ACTIVE',
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "subtotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "taxAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "discountAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "shippingAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalValue" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "discountCode" TEXT,
    "source" TEXT,
    "utmSource" TEXT,
    "utmMedium" TEXT,
    "utmCampaign" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "checkoutInitiatedAt" TIMESTAMP(3),
    "abandonedAt" TIMESTAMP(3),
    "recoveredAt" TIMESTAMP(3),
    "convertedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "orderId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "carts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cart_items" (
    "id" TEXT NOT NULL,
    "cartId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "variantId" TEXT,
    "storeId" TEXT NOT NULL,
    "productName" TEXT NOT NULL,
    "variantName" TEXT,
    "sku" TEXT NOT NULL,
    "image" TEXT,
    "price" DOUBLE PRECISION NOT NULL,
    "compareAtPrice" DOUBLE PRECISION,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "subtotal" DOUBLE PRECISION NOT NULL,
    "options" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cart_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "abandoned_cart_events" (
    "id" TEXT NOT NULL,
    "cartId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "channel" "RecoveryChannel",
    "metadata" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "abandoned_cart_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recovery_messages" (
    "id" TEXT NOT NULL,
    "cartId" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "channel" "RecoveryChannel" NOT NULL,
    "sequenceNumber" INTEGER NOT NULL DEFAULT 1,
    "status" "RecoveryMessageStatus" NOT NULL DEFAULT 'PENDING',
    "externalMessageId" TEXT,
    "subject" TEXT,
    "body" TEXT,
    "templateId" TEXT,
    "discountCode" TEXT,
    "discountType" "DiscountType",
    "discountValue" DOUBLE PRECISION,
    "tokenId" TEXT,
    "scheduledFor" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "readAt" TIMESTAMP(3),
    "clickedAt" TIMESTAMP(3),
    "error" TEXT,
    "errorCode" TEXT,
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "maxRetries" INTEGER NOT NULL DEFAULT 3,
    "nextRetryAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "recovery_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recovery_tokens" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "cartId" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "usedIpAddress" TEXT,
    "usedUserAgent" TEXT,
    "maxUses" INTEGER NOT NULL DEFAULT 1,
    "useCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "recovery_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "messenger_subscribers" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "psid" TEXT NOT NULL,
    "userId" TEXT,
    "firstName" TEXT,
    "lastName" TEXT,
    "profilePic" TEXT,
    "locale" TEXT,
    "timezone" INTEGER,
    "gender" TEXT,
    "optedInForRecovery" BOOLEAN NOT NULL DEFAULT false,
    "optedInAt" TIMESTAMP(3),
    "optedOutAt" TIMESTAMP(3),
    "lastInteractionAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isBlocked" BOOLEAN NOT NULL DEFAULT false,
    "blockedAt" TIMESTAMP(3),
    "metadata" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "messenger_subscribers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendor_recovery_configs" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "isEnabled" BOOLEAN NOT NULL DEFAULT false,
    "enableMessenger" BOOLEAN NOT NULL DEFAULT true,
    "enableEmail" BOOLEAN NOT NULL DEFAULT true,
    "enableSms" BOOLEAN NOT NULL DEFAULT false,
    "enableRetargeting" BOOLEAN NOT NULL DEFAULT true,
    "abandonmentDelayMinutes" INTEGER NOT NULL DEFAULT 30,
    "firstReminderDelayMinutes" INTEGER NOT NULL DEFAULT 60,
    "secondReminderDelayMinutes" INTEGER NOT NULL DEFAULT 1440,
    "maxRecoveryAttempts" INTEGER NOT NULL DEFAULT 2,
    "messengerFirstTemplate" TEXT,
    "messengerSecondTemplate" TEXT,
    "emailFirstTemplate" TEXT,
    "emailSecondTemplate" TEXT,
    "enableDiscount" BOOLEAN NOT NULL DEFAULT true,
    "discountType" "DiscountType" NOT NULL DEFAULT 'PERCENTAGE',
    "discountValue" DOUBLE PRECISION NOT NULL DEFAULT 10,
    "discountExpiryHours" INTEGER NOT NULL DEFAULT 24,
    "tokenExpiryHours" INTEGER NOT NULL DEFAULT 72,
    "maxMessagesPerDay" INTEGER NOT NULL DEFAULT 100,
    "maxMessagesPerUser" INTEGER NOT NULL DEFAULT 2,
    "trackPixelEvents" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vendor_recovery_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recovery_analytics" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "totalCarts" INTEGER NOT NULL DEFAULT 0,
    "abandonedCarts" INTEGER NOT NULL DEFAULT 0,
    "abandonedValue" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "recoveryMessagesSent" INTEGER NOT NULL DEFAULT 0,
    "recoveryMessagesDelivered" INTEGER NOT NULL DEFAULT 0,
    "recoveryClicks" INTEGER NOT NULL DEFAULT 0,
    "recoveryConversions" INTEGER NOT NULL DEFAULT 0,
    "recoveredValue" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "messengerSent" INTEGER NOT NULL DEFAULT 0,
    "messengerClicks" INTEGER NOT NULL DEFAULT 0,
    "messengerConversions" INTEGER NOT NULL DEFAULT 0,
    "emailSent" INTEGER NOT NULL DEFAULT 0,
    "emailClicks" INTEGER NOT NULL DEFAULT 0,
    "emailConversions" INTEGER NOT NULL DEFAULT 0,
    "averageOrderValue" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "recovery_analytics_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "carts_orderId_key" ON "carts"("orderId");

-- CreateIndex
CREATE INDEX "carts_storeId_status_createdAt_idx" ON "carts"("storeId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "carts_userId_status_idx" ON "carts"("userId", "status");

-- CreateIndex
CREATE INDEX "carts_sessionId_idx" ON "carts"("sessionId");

-- CreateIndex
CREATE INDEX "carts_email_status_idx" ON "carts"("email", "status");

-- CreateIndex
CREATE INDEX "carts_messengerPsid_status_idx" ON "carts"("messengerPsid", "status");

-- CreateIndex
CREATE INDEX "carts_status_abandonedAt_idx" ON "carts"("status", "abandonedAt");

-- CreateIndex
CREATE INDEX "carts_status_expiresAt_idx" ON "carts"("status", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "carts_sessionId_status_key" ON "carts"("sessionId", "status");

-- CreateIndex
CREATE INDEX "cart_items_cartId_idx" ON "cart_items"("cartId");

-- CreateIndex
CREATE INDEX "cart_items_storeId_idx" ON "cart_items"("storeId");

-- CreateIndex
CREATE INDEX "cart_items_productId_idx" ON "cart_items"("productId");

-- CreateIndex
CREATE UNIQUE INDEX "cart_items_cartId_productId_variantId_key" ON "cart_items"("cartId", "productId", "variantId");

-- CreateIndex
CREATE INDEX "abandoned_cart_events_cartId_eventType_createdAt_idx" ON "abandoned_cart_events"("cartId", "eventType", "createdAt");

-- CreateIndex
CREATE INDEX "abandoned_cart_events_eventType_createdAt_idx" ON "abandoned_cart_events"("eventType", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "recovery_messages_tokenId_key" ON "recovery_messages"("tokenId");

-- CreateIndex
CREATE INDEX "recovery_messages_cartId_storeId_sequenceNumber_idx" ON "recovery_messages"("cartId", "storeId", "sequenceNumber");

-- CreateIndex
CREATE INDEX "recovery_messages_storeId_status_createdAt_idx" ON "recovery_messages"("storeId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "recovery_messages_status_scheduledFor_idx" ON "recovery_messages"("status", "scheduledFor");

-- CreateIndex
CREATE INDEX "recovery_messages_externalMessageId_idx" ON "recovery_messages"("externalMessageId");

-- CreateIndex
CREATE UNIQUE INDEX "recovery_tokens_token_key" ON "recovery_tokens"("token");

-- CreateIndex
CREATE INDEX "recovery_tokens_token_idx" ON "recovery_tokens"("token");

-- CreateIndex
CREATE INDEX "recovery_tokens_cartId_storeId_idx" ON "recovery_tokens"("cartId", "storeId");

-- CreateIndex
CREATE INDEX "recovery_tokens_expiresAt_idx" ON "recovery_tokens"("expiresAt");

-- CreateIndex
CREATE INDEX "messenger_subscribers_storeId_optedInForRecovery_idx" ON "messenger_subscribers"("storeId", "optedInForRecovery");

-- CreateIndex
CREATE INDEX "messenger_subscribers_userId_idx" ON "messenger_subscribers"("userId");

-- CreateIndex
CREATE INDEX "messenger_subscribers_psid_idx" ON "messenger_subscribers"("psid");

-- CreateIndex
CREATE INDEX "messenger_subscribers_storeId_lastInteractionAt_idx" ON "messenger_subscribers"("storeId", "lastInteractionAt");

-- CreateIndex
CREATE UNIQUE INDEX "messenger_subscribers_storeId_psid_key" ON "messenger_subscribers"("storeId", "psid");

-- CreateIndex
CREATE UNIQUE INDEX "vendor_recovery_configs_storeId_key" ON "vendor_recovery_configs"("storeId");

-- CreateIndex
CREATE INDEX "recovery_analytics_storeId_date_idx" ON "recovery_analytics"("storeId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "recovery_analytics_storeId_date_key" ON "recovery_analytics"("storeId", "date");

-- AddForeignKey
ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_cartId_fkey" FOREIGN KEY ("cartId") REFERENCES "carts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "abandoned_cart_events" ADD CONSTRAINT "abandoned_cart_events_cartId_fkey" FOREIGN KEY ("cartId") REFERENCES "carts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recovery_messages" ADD CONSTRAINT "recovery_messages_cartId_fkey" FOREIGN KEY ("cartId") REFERENCES "carts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recovery_messages" ADD CONSTRAINT "recovery_messages_tokenId_fkey" FOREIGN KEY ("tokenId") REFERENCES "recovery_tokens"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recovery_tokens" ADD CONSTRAINT "recovery_tokens_cartId_fkey" FOREIGN KEY ("cartId") REFERENCES "carts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
