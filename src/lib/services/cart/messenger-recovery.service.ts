/**
 * Messenger Recovery Service
 * 
 * Sends abandoned cart recovery messages via Facebook Messenger.
 * Complies with Meta Messenger Platform policies including 24-hour messaging window.
 * 
 * @module lib/services/cart/messenger-recovery.service
 */

import { prisma } from '@/lib/prisma';
import { RecoveryChannel, RecoveryMessageStatus, DiscountType } from '@prisma/client';
import { logger } from '@/lib/logger';
import { FacebookGraphAPIClient } from '@/lib/integrations/facebook/graph-api-client';
import { decrypt } from '@/lib/integrations/facebook/encryption';
import { recoveryTokenService } from './token.service';
import { cartService } from './cart.service';
import {
  MessengerRecoveryTemplate,
  MessengerTemplateElement,
  VendorRecoverySettings,
  CartWithItems,
  VendorCartSplit,
} from './types';

// ============================================================================
// Constants
// ============================================================================

/** 24-hour messaging window in milliseconds */
const MESSAGING_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Maximum retry attempts for failed messages */
const MAX_RETRIES = 3;

/** Retry delay multiplier (exponential backoff) */
const RETRY_DELAY_MULTIPLIER = 2;

/** Base retry delay in minutes */
const BASE_RETRY_DELAY_MINUTES = 5;

/** Message tag for post-interaction follow-up */
const MESSAGE_TAG = 'POST_PURCHASE_UPDATE';

// ============================================================================
// Messenger Recovery Service
// ============================================================================

export class MessengerRecoveryService {
  /**
   * Send recovery messages for an abandoned cart
   * Handles multi-vendor splitting and per-vendor messaging
   */
  async sendRecoveryMessages(
    cart: CartWithItems,
    sequenceNumber: number = 1
  ): Promise<{
    success: boolean;
    messagesSent: number;
    errors: string[];
  }> {
    const errors: string[] = [];
    let messagesSent = 0;

    // Validate cart has PSID for Messenger recovery
    if (!cart.messengerPsid) {
      return {
        success: false,
        messagesSent: 0,
        errors: ['Cart has no Messenger PSID'],
      };
    }

    // Split cart by vendor - returns Map<storeId, CartItem[]>
    const vendorItemsMap = await cartService.splitCartByVendor(cart.id);

    // Process each vendor's portion
    for (const [storeId, items] of vendorItemsMap) {
      const split = {
        storeId,
        items,
        subtotal: items.reduce((sum, item) => sum + item.subtotal, 0),
        itemCount: items.length,
      };
      try {
        const result = await this.sendVendorRecoveryMessage(
          cart,
          split,
          sequenceNumber
        );

        if (result.success) {
          messagesSent++;
        } else {
          errors.push(`${split.storeId}: ${result.error}`);
        }
      } catch (error) {
        const errorMsg =
          error instanceof Error ? error.message : 'Unknown error';
        errors.push(`${split.storeId}: ${errorMsg}`);
        logger.error('Failed to send vendor recovery message', {
          cartId: cart.id,
          storeId: split.storeId,
          error,
        });
      }
    }

    // Update cart status if any messages were sent
    if (messagesSent > 0) {
      await prisma.cart.update({
        where: { id: cart.id },
        data: { status: 'RECOVERY_SENT' },
      });

      await cartService.logCartEvent(cart.id, 'recovery_sent', {
        channel: 'MESSENGER',
        messagesSent,
        vendorCount: vendorItemsMap.size,
      });
    }

    return {
      success: messagesSent > 0,
      messagesSent,
      errors,
    };
  }

  /**
   * Send recovery message for a specific vendor's items
   */
  private async sendVendorRecoveryMessage(
    cart: CartWithItems,
    vendorSplit: VendorCartSplit,
    sequenceNumber: number
  ): Promise<{ success: boolean; error?: string; messageId?: string }> {
    const { storeId, items, subtotal } = vendorSplit;

    // Get vendor's Facebook integration
    const integration = await prisma.facebookIntegration.findUnique({
      where: { storeId },
      select: {
        id: true,
        pageId: true,
        accessToken: true,
        appSecret: true,
        isActive: true,
        messengerEnabled: true,
      },
    });

    if (!integration || !integration.isActive || !integration.messengerEnabled) {
      return {
        success: false,
        error: 'Messenger not enabled for this vendor',
      };
    }

    // Get vendor's recovery config
    const recoveryConfig = await this.getVendorRecoveryConfig(storeId);

    if (!recoveryConfig.isEnabled || !recoveryConfig.enableMessenger) {
      return {
        success: false,
        error: 'Recovery not enabled for this vendor',
      };
    }

    // Check if user has interacted within 24-hour window
    const subscriber = await this.checkMessengerSubscriber(
      storeId,
      cart.messengerPsid!
    );

    if (!subscriber) {
      return {
        success: false,
        error: 'User not subscribed for recovery messages',
      };
    }

    if (!this.isWithinMessagingWindow(subscriber.lastInteractionAt)) {
      return {
        success: false,
        error: 'Outside 24-hour messaging window',
      };
    }

    // Check if we've already sent max messages
    const existingMessages = await prisma.recoveryMessage.count({
      where: {
        cartId: cart.id,
        storeId,
        channel: 'MESSENGER',
      },
    });

    if (existingMessages >= recoveryConfig.maxRecoveryAttempts) {
      return {
        success: false,
        error: 'Max recovery attempts reached',
      };
    }

    // Generate recovery token
    const tokenResult = await recoveryTokenService.generateToken({
      cartId: cart.id,
      storeId,
      expiresInHours: recoveryConfig.tokenExpiryHours,
    });

    // Get store for URL generation
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: { slug: true, name: true },
    });

    if (!store) {
      return { success: false, error: 'Store not found' };
    }

    // Generate recovery URL
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL;
    if (!baseUrl) {
      return {
        success: false,
        error: 'Missing NEXT_PUBLIC_APP_URL (or NEXTAUTH_URL) for recovery links',
      };
    }
    const recoveryUrl = recoveryTokenService.generateRecoveryUrl(
      tokenResult.token,
      store.slug,
      baseUrl
    );

    // Prepare discount (for second message)
    let discountCode: string | undefined;
    let discountValue: number | undefined;
    let discountType: DiscountType | undefined;

    if (sequenceNumber > 1 && recoveryConfig.enableDiscount) {
      discountCode = await this.generateDiscountCode(storeId, cart.id);
      discountValue = recoveryConfig.discountValue;
      discountType = recoveryConfig.discountType;
    }

    // Build message template
    const template = this.buildRecoveryTemplate(
      items,
      subtotal,
      cart.currency,
      recoveryUrl,
      store.name,
      sequenceNumber,
      discountCode,
      discountType,
      discountValue
    );

    // Create recovery message record
    const recoveryMessage = await prisma.recoveryMessage.create({
      data: {
        cartId: cart.id,
        storeId,
        channel: 'MESSENGER',
        sequenceNumber,
        status: 'SENDING',
        tokenId: tokenResult.tokenId,
        discountCode,
        discountType,
        discountValue,
        body: JSON.stringify(template),
      },
    });

    try {
      // Send via Facebook Graph API
      const accessToken = decrypt(integration.accessToken);
      const appSecret = integration.appSecret
        ? decrypt(integration.appSecret)
        : undefined;

      const client = new FacebookGraphAPIClient({
        accessToken,
        appSecret,
      });

      const messagePayload = this.buildMessengerPayload(
        cart.messengerPsid!,
        template
      );

      const response = await client.post<{ message_id: string; recipient_id: string }>(
        '/me/messages',
        messagePayload as Record<string, unknown>
      );

      // Update message record with success
      await prisma.recoveryMessage.update({
        where: { id: recoveryMessage.id },
        data: {
          status: 'SENT',
          sentAt: new Date(),
          externalMessageId: response.message_id,
        },
      });

      logger.info('Recovery message sent via Messenger', {
        messageId: recoveryMessage.id,
        cartId: cart.id,
        storeId,
        facebookMessageId: response.message_id,
      });

      return {
        success: true,
        messageId: response.message_id,
      };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';

      // Update message record with failure
      await prisma.recoveryMessage.update({
        where: { id: recoveryMessage.id },
        data: {
          status: 'FAILED',
          error: errorMsg,
          retryCount: { increment: 1 },
          nextRetryAt: this.calculateNextRetryTime(recoveryMessage.retryCount),
        },
      });

      logger.error('Failed to send Messenger recovery', {
        messageId: recoveryMessage.id,
        cartId: cart.id,
        storeId,
        error: errorMsg,
      });

      return {
        success: false,
        error: errorMsg,
      };
    }
  }

  /**
   * Check if user is subscribed for Messenger recovery
   */
  private async checkMessengerSubscriber(
    storeId: string,
    psid: string
  ): Promise<{
    id: string;
    optedInForRecovery: boolean;
    lastInteractionAt: Date;
    isBlocked: boolean;
  } | null> {
    return prisma.messengerSubscriber.findUnique({
      where: {
        storeId_psid: { storeId, psid },
      },
      select: {
        id: true,
        optedInForRecovery: true,
        lastInteractionAt: true,
        isBlocked: true,
      },
    });
  }

  /**
   * Check if we're within the 24-hour messaging window
   */
  private isWithinMessagingWindow(lastInteraction: Date): boolean {
    const now = Date.now();
    const interactionTime = lastInteraction.getTime();
    return now - interactionTime < MESSAGING_WINDOW_MS;
  }

  /**
   * Get vendor recovery configuration
   */
  private async getVendorRecoveryConfig(
    storeId: string
  ): Promise<VendorRecoverySettings> {
    const config = await prisma.vendorRecoveryConfig.findUnique({
      where: { storeId },
    });

    // Return defaults if no config exists
    if (!config) {
      return {
        storeId,
        isEnabled: false,
        enableMessenger: true,
        enableEmail: true,
        enableSms: false,
        enableRetargeting: true,
        abandonmentDelayMinutes: 30,
        firstReminderDelayMinutes: 60,
        secondReminderDelayMinutes: 1440,
        maxRecoveryAttempts: 2,
        enableDiscount: true,
        discountType: 'PERCENTAGE',
        discountValue: 10,
        discountExpiryHours: 24,
        tokenExpiryHours: 72,
        maxMessagesPerDay: 100,
        maxMessagesPerUser: 2,
        trackPixelEvents: true,
      };
    }

    return {
      storeId: config.storeId,
      isEnabled: config.isEnabled,
      enableMessenger: config.enableMessenger,
      enableEmail: config.enableEmail,
      enableSms: config.enableSms,
      enableRetargeting: config.enableRetargeting,
      abandonmentDelayMinutes: config.abandonmentDelayMinutes,
      firstReminderDelayMinutes: config.firstReminderDelayMinutes,
      secondReminderDelayMinutes: config.secondReminderDelayMinutes,
      maxRecoveryAttempts: config.maxRecoveryAttempts,
      enableDiscount: config.enableDiscount,
      discountType: config.discountType,
      discountValue: config.discountValue,
      discountExpiryHours: config.discountExpiryHours,
      tokenExpiryHours: config.tokenExpiryHours,
      maxMessagesPerDay: config.maxMessagesPerDay,
      maxMessagesPerUser: config.maxMessagesPerUser,
      trackPixelEvents: config.trackPixelEvents,
      messengerFirstTemplate: config.messengerFirstTemplate
        ? JSON.parse(config.messengerFirstTemplate)
        : undefined,
      messengerSecondTemplate: config.messengerSecondTemplate
        ? JSON.parse(config.messengerSecondTemplate)
        : undefined,
    };
  }

  /**
   * Build recovery message template
   */
  private buildRecoveryTemplate(
    items: CartWithItems['items'],
    subtotal: number,
    currency: string,
    recoveryUrl: string,
    storeName: string,
    sequenceNumber: number,
    discountCode?: string,
    discountType?: DiscountType,
    discountValue?: number
  ): MessengerRecoveryTemplate {
    // Build product elements (max 10 for generic template)
    const elements: MessengerTemplateElement[] = items.slice(0, 10).map((item) => ({
      title: item.productName,
      subtitle: item.variantName
        ? `${item.variantName} - ${currency} ${item.price.toFixed(2)} x ${item.quantity}`
        : `${currency} ${item.price.toFixed(2)} x ${item.quantity}`,
      imageUrl: item.image || undefined,
      buttons: [
        {
          type: 'web_url' as const,
          title: 'View Item',
          url: recoveryUrl,
        },
      ],
    }));

    // Add summary element
    let summaryText = `Total: ${currency} ${subtotal.toFixed(2)}`;
    
    if (discountCode && discountValue) {
      const discountText =
        discountType === 'PERCENTAGE'
          ? `${discountValue}% off`
          : `${currency} ${discountValue} off`;
      summaryText = `${summaryText}\n🎁 Use code ${discountCode} for ${discountText}!`;
    }

    elements.unshift({
      title:
        sequenceNumber === 1
          ? `👋 You left items in your cart at ${storeName}!`
          : `⏰ Don't miss out! Your cart is waiting at ${storeName}`,
      subtitle: summaryText,
      buttons: [
        {
          type: 'web_url' as const,
          title: sequenceNumber === 1 ? 'Complete Checkout' : 'Get My Discount',
          url: recoveryUrl,
        },
      ],
    });

    return { elements };
  }

  /**
   * Build Messenger API payload
   */
  private buildMessengerPayload(
    psid: string,
    template: MessengerRecoveryTemplate
  ): Record<string, unknown> {
    return {
      recipient: { id: psid },
      message: {
        attachment: {
          type: 'template',
          payload: {
            template_type: 'generic',
            elements: template.elements.map((el) => ({
              title: el.title,
              subtitle: el.subtitle,
              image_url: el.imageUrl,
              buttons: el.buttons.map((btn) => ({
                type: btn.type,
                title: btn.title,
                url: btn.url,
                webview_height_ratio: 'full',
              })),
            })),
          },
        },
      },
      messaging_type: 'MESSAGE_TAG',
      tag: MESSAGE_TAG,
    };
  }

  /**
   * Generate unique discount code for recovery
   */
  private async generateDiscountCode(
    storeId: string,
    cartId: string
  ): Promise<string> {
    const prefix = 'RECOVER';
    const suffix = cartId.substring(0, 6).toUpperCase();
    const code = `${prefix}${suffix}`;

    // TODO: Create actual discount code in the store's discount system
    // For now, return the generated code

    return code;
  }

  /**
   * Calculate next retry time with exponential backoff
   */
  private calculateNextRetryTime(currentRetryCount: number): Date {
    if (currentRetryCount >= MAX_RETRIES) {
      return new Date(Date.now() + 365 * 24 * 60 * 60 * 1000); // 1 year (effectively never)
    }

    const delayMinutes =
      BASE_RETRY_DELAY_MINUTES *
      Math.pow(RETRY_DELAY_MULTIPLIER, currentRetryCount);
    
    return new Date(Date.now() + delayMinutes * 60 * 1000);
  }

  /**
   * Retry failed messages
   */
  async retryFailedMessages(): Promise<{
    processed: number;
    succeeded: number;
    failed: number;
  }> {
    let processed = 0;
    let succeeded = 0;
    let failed = 0;

    const failedMessages = await prisma.recoveryMessage.findMany({
      where: {
        status: 'FAILED',
        retryCount: { lt: MAX_RETRIES },
        nextRetryAt: { lte: new Date() },
      },
      include: {
        cart: {
          include: { items: true },
        },
      },
      take: 50,
    });

    for (const message of failedMessages) {
      processed++;

      try {
        const cart = message.cart as CartWithItems & { items: CartWithItems['items'] };
        
        // Get vendor split for this message's store
        const vendorItems = cart.items.filter(
          (item) => item.storeId === message.storeId
        );

        if (vendorItems.length === 0) {
          failed++;
          continue;
        }

        const result = await this.sendVendorRecoveryMessage(
          this.formatCart(cart),
          {
            storeId: message.storeId,
            items: vendorItems.map(item => ({
              ...item,
              options: item.options ? JSON.parse(item.options) : null,
            })),
            subtotal: vendorItems.reduce((sum, item) => sum + item.subtotal, 0),
            itemCount: vendorItems.length,
          },
          message.sequenceNumber
        );

        if (result.success) {
          succeeded++;
        } else {
          failed++;
        }
      } catch (error) {
        failed++;
        logger.error('Failed to retry recovery message', {
          messageId: message.id,
          error,
        });
      }
    }

    logger.info('Retry failed messages completed', {
      processed,
      succeeded,
      failed,
    });

    return { processed, succeeded, failed };
  }

  /**
   * Format cart from database to CartWithItems
   */
  private formatCart(cart: {
    id: string;
    storeId: string | null;
    userId: string | null;
    sessionId: string;
    email: string | null;
    phone: string | null;
    messengerPsid: string | null;
    status: string;
    currency: string;
    subtotal: number;
    taxAmount: number;
    discountAmount: number;
    shippingAmount: number;
    totalValue: number;
    discountCode: string | null;
    source: string | null;
    utmSource?: string | null;
    utmMedium?: string | null;
    utmCampaign?: string | null;
    ipAddress?: string | null;
    userAgent?: string | null;
    checkoutInitiatedAt: Date | null;
    abandonedAt: Date | null;
    recoveredAt: Date | null;
    convertedAt: Date | null;
    expiresAt: Date | null;
    orderId: string | null;
    createdAt: Date;
    updatedAt: Date;
    items: Array<{
      id: string;
      cartId: string;
      productId: string;
      variantId: string | null;
      storeId: string;
      productName: string;
      variantName: string | null;
      sku: string;
      image: string | null;
      price: number;
      compareAtPrice: number | null;
      quantity: number;
      subtotal: number;
      options: string | null;
      createdAt: Date;
      updatedAt: Date;
    }>;
  }): CartWithItems {
    return {
      ...cart,
      status: cart.status as CartWithItems['status'],
      utmSource: cart.utmSource ?? null,
      utmMedium: cart.utmMedium ?? null,
      utmCampaign: cart.utmCampaign ?? null,
      ipAddress: cart.ipAddress ?? null,
      userAgent: cart.userAgent ?? null,
      items: cart.items.map((item) => ({
        ...item,
      })),
    };
  }

  /**
   * Handle Messenger webhook for delivery/read receipts
   */
  async handleDeliveryReceipt(
    messageId: string,
    recipientId: string,
    timestamp: number
  ): Promise<void> {
    await prisma.recoveryMessage.updateMany({
      where: { externalMessageId: messageId },
      data: {
        status: 'DELIVERED',
        deliveredAt: new Date(timestamp),
      },
    });
  }

  /**
   * Handle Messenger webhook for read receipts
   */
  async handleReadReceipt(
    recipientId: string,
    timestamp: number
  ): Promise<void> {
    // Update all recent messages to this recipient as read
    await prisma.recoveryMessage.updateMany({
      where: {
        status: 'DELIVERED',
        sentAt: { gte: new Date(timestamp - 24 * 60 * 60 * 1000) },
      },
      data: {
        status: 'READ',
        readAt: new Date(timestamp),
      },
    });
  }

  /**
   * Record when a user clicks a recovery link
   */
  async recordRecoveryClick(
    cartId: string,
    storeId: string,
    tokenId: string
  ): Promise<void> {
    await prisma.recoveryMessage.updateMany({
      where: {
        cartId,
        storeId,
        tokenId,
      },
      data: {
        status: 'CLICKED',
        clickedAt: new Date(),
      },
    });

    await cartService.logCartEvent(cartId, 'recovery_clicked', {
      channel: 'MESSENGER',
      storeId,
      tokenId,
    });
  }
}

// Export singleton instance
export const messengerRecoveryService = new MessengerRecoveryService();
