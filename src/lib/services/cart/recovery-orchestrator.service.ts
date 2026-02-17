/**
 * Recovery Orchestration Service
 * 
 * Coordinates the entire abandoned cart recovery flow across multiple channels.
 * Handles scheduling, rate limiting, and multi-vendor recovery campaigns.
 * 
 * @module lib/services/cart/recovery-orchestrator.service
 */

import { prisma } from '@/lib/prisma';
import { RecoveryChannel, RecoveryMessageStatus } from '@prisma/client';
import { logger } from '@/lib/logger';
import { cartService } from './cart.service';
import { abandonmentDetectionService } from './abandonment.service';
import { emailRecoveryService } from './email-recovery.service';
import { recoveryTokenService } from './token.service';
import { messengerRecoveryService } from './messenger-recovery.service';
import { CartWithItems, VendorRecoverySettings } from './types';

// ============================================================================
// Constants
// ============================================================================

/** Maximum carts to process per recovery run */
const MAX_CARTS_PER_RUN = 100;

/** Rate limit: max messages per vendor per run */
const MAX_MESSAGES_PER_VENDOR_PER_RUN = 50;

// ============================================================================
// Recovery Orchestrator Service
// ============================================================================

export class RecoveryOrchestrationService {
  /**
   * Main entry point: Process abandoned carts and send recovery messages
   * 
   * This should be called by a cron job every few minutes.
   */
  async processRecoveries(): Promise<{
    cartsProcessed: number;
    messagesSent: number;
    errors: number;
    byVendor: Record<string, { sent: number; failed: number }>;
  }> {
    const startTime = Date.now();
    let cartsProcessed = 0;
    let totalMessagesSent = 0;
    let totalErrors = 0;
    const byVendor: Record<string, { sent: number; failed: number }> = {};

    try {
      // Get all enabled vendor configs
      const enabledVendors = await this.getEnabledVendors();

      for (const vendorConfig of enabledVendors) {
        const vendorResult = await this.processVendorRecoveries(vendorConfig);

        cartsProcessed += vendorResult.cartsProcessed;
        totalMessagesSent += vendorResult.messagesSent;
        totalErrors += vendorResult.errors;

        byVendor[vendorConfig.storeId] = {
          sent: vendorResult.messagesSent,
          failed: vendorResult.errors,
        };
      }

      const duration = Date.now() - startTime;
      logger.info('Recovery processing completed', {
        cartsProcessed,
        messagesSent: totalMessagesSent,
        errors: totalErrors,
        vendorCount: enabledVendors.length,
        durationMs: duration,
      });

      return {
        cartsProcessed,
        messagesSent: totalMessagesSent,
        errors: totalErrors,
        byVendor,
      };
    } catch (error) {
      logger.error('Recovery processing failed', { error });
      throw error;
    }
  }

  /**
   * Process recoveries for a specific vendor
   */
  private async processVendorRecoveries(
    config: VendorRecoverySettings
  ): Promise<{
    cartsProcessed: number;
    messagesSent: number;
    errors: number;
  }> {
    let cartsProcessed = 0;
    let messagesSent = 0;
    let errors = 0;

    // Check daily rate limit
    const todaysSentCount = await this.getTodaysMessageCount(config.storeId);
    if (todaysSentCount >= config.maxMessagesPerDay) {
      logger.info('Vendor at daily message limit', {
        storeId: config.storeId,
        limit: config.maxMessagesPerDay,
      });
      return { cartsProcessed: 0, messagesSent: 0, errors: 0 };
    }

    const remainingQuota = config.maxMessagesPerDay - todaysSentCount;
    const batchLimit = Math.min(
      remainingQuota,
      MAX_MESSAGES_PER_VENDOR_PER_RUN
    );

    // Get carts ready for first reminder
    const firstReminderCarts = await this.getCartsForFirstReminder(
      config.storeId,
      config.firstReminderDelayMinutes,
      Math.floor(batchLimit / 2)
    );

    for (const cart of firstReminderCarts) {
      try {
        const result = await this.sendRecoveryForCart(cart, config, 1);
        cartsProcessed++;
        if (result.success) {
          messagesSent += result.messagesSent;
        } else {
          errors++;
        }
      } catch (error) {
        errors++;
        logger.error('Error sending first reminder', {
          cartId: cart.id,
          error,
        });
      }
    }

    // Get carts ready for second reminder (with discount)
    const secondReminderCarts = await this.getCartsForSecondReminder(
      config.storeId,
      config.secondReminderDelayMinutes,
      Math.floor(batchLimit / 2)
    );

    for (const cart of secondReminderCarts) {
      try {
        const result = await this.sendRecoveryForCart(cart, config, 2);
        cartsProcessed++;
        if (result.success) {
          messagesSent += result.messagesSent;
        } else {
          errors++;
        }
      } catch (error) {
        errors++;
        logger.error('Error sending second reminder', {
          cartId: cart.id,
          error,
        });
      }
    }

    return { cartsProcessed, messagesSent, errors };
  }

  /**
   * Send recovery for a specific cart
   */
  private async sendRecoveryForCart(
    cart: CartWithItems,
    config: VendorRecoverySettings,
    sequenceNumber: number
  ): Promise<{ success: boolean; messagesSent: number }> {
    let messagesSent = 0;
    let success = false;

    // Send via enabled channels
    if (config.enableMessenger && cart.messengerPsid) {
      const result = await messengerRecoveryService.sendRecoveryMessages(
        cart,
        sequenceNumber
      );
      if (result.success) {
        messagesSent += result.messagesSent;
        success = true;
      }
    }

    // Email recovery channel
    if (config.enableEmail && cart.email) {
      const result = await emailRecoveryService.sendRecoveryEmail(cart, sequenceNumber);
      if (result.success) {
        messagesSent += result.messagesSent;
        success = true;
      }
    }

    // TODO: Add SMS recovery channel
    // if (config.enableSms && cart.phone) {
    //   const result = await smsRecoveryService.sendRecoverySms(cart, sequenceNumber);
    //   if (result.success) {
    //     messagesSent++;
    //     success = true;
    //   }
    // }

    return { success, messagesSent };
  }

  /**
   * Get enabled vendor configurations
   */
  private async getEnabledVendors(): Promise<VendorRecoverySettings[]> {
    const configs = await prisma.vendorRecoveryConfig.findMany({
      where: { isEnabled: true },
    });

    return configs.map((config) => ({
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
    }));
  }

  /**
   * Get carts ready for first reminder
   */
  private async getCartsForFirstReminder(
    storeId: string,
    delayMinutes: number,
    limit: number
  ): Promise<CartWithItems[]> {
    const cutoffTime = new Date(Date.now() - delayMinutes * 60 * 1000);

    const carts = await prisma.cart.findMany({
      where: {
        status: 'ABANDONED',
        abandonedAt: { lte: cutoffTime },
        items: { some: { storeId } },
        // Has contact info
        OR: [
          { messengerPsid: { not: null } },
          { email: { not: null } },
          { phone: { not: null } },
        ],
        // No recovery messages sent yet for this store
        recoveryMessages: {
          none: {
            storeId,
            sequenceNumber: 1,
          },
        },
      },
      include: { items: true },
      orderBy: { abandonedAt: 'asc' },
      take: limit,
    });

    return carts.map((cart) => this.formatCart(cart));
  }

  /**
   * Get carts ready for second reminder
   */
  private async getCartsForSecondReminder(
    storeId: string,
    delayMinutes: number,
    limit: number
  ): Promise<CartWithItems[]> {
    const cutoffTime = new Date(Date.now() - delayMinutes * 60 * 1000);

    const carts = await prisma.cart.findMany({
      where: {
        status: { in: ['ABANDONED', 'RECOVERY_SENT'] },
        abandonedAt: { lte: cutoffTime },
        items: { some: { storeId } },
        // Has contact info
        OR: [
          { messengerPsid: { not: null } },
          { email: { not: null } },
          { phone: { not: null } },
        ],
        // First reminder was sent
        recoveryMessages: {
          some: {
            storeId,
            sequenceNumber: 1,
            status: { in: ['SENT', 'DELIVERED', 'READ'] },
          },
        },
        // Second reminder not sent yet
        NOT: {
          recoveryMessages: {
            some: {
              storeId,
              sequenceNumber: 2,
            },
          },
        },
      },
      include: { items: true },
      orderBy: { abandonedAt: 'asc' },
      take: limit,
    });

    return carts.map((cart) => this.formatCart(cart));
  }

  /**
   * Get today's message count for rate limiting
   */
  private async getTodaysMessageCount(storeId: string): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return prisma.recoveryMessage.count({
      where: {
        storeId,
        createdAt: { gte: today },
        status: { in: ['SENT', 'DELIVERED', 'READ', 'CLICKED'] },
      },
    });
  }

  /**
   * Restore a cart from a recovery token
   */
  async restoreCart(
    token: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<{
    success: boolean;
    cart?: CartWithItems;
    storeSlug?: string;
    error?: string;
  }> {
    // Validate token
    const validation = await recoveryTokenService.validateToken(
      token,
      ipAddress,
      userAgent
    );

    if (!validation.isValid) {
      // If we can resolve the store slug (expired/used tokens still include storeId),
      // return it so callers can redirect to a valid store page.
      let storeSlug: string | undefined;
      if (validation.storeId) {
        const store = await prisma.store.findUnique({
          where: { id: validation.storeId },
          select: { slug: true },
        });
        storeSlug = store?.slug;
      }
      return {
        success: false,
        error: validation.error,
        storeSlug,
      };
    }

    const { cartId, storeId, tokenId } = validation;

    // Get cart
    const cart = await cartService.getCartById(cartId!);
    if (!cart) {
      return {
        success: false,
        error: 'Cart not found',
      };
    }

    // Get store slug for redirect
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: { slug: true },
    });

    if (!store) {
      return {
        success: false,
        error: 'Store not found',
      };
    }

    // Mark cart as recovered
    await abandonmentDetectionService.markCartAsRecovered(
      cartId!,
      'token',
      { tokenId, storeId }
    );

    // Record the click
    await messengerRecoveryService.recordRecoveryClick(
      cartId!,
      storeId!,
      tokenId!
    );

    logger.info('Cart restored via recovery link', {
      cartId,
      storeId,
      tokenId,
    });

    return {
      success: true,
      cart,
      storeSlug: store.slug,
    };
  }

  /**
   * Get recovery campaign statistics
   */
  async getCampaignStats(
    storeId: string,
    startDate: Date,
    endDate: Date
  ): Promise<{
    totalAbandonedCarts: number;
    totalAbandonedValue: number;
    recoveryMessagesSent: number;
    recoveryClicks: number;
    recoveredCarts: number;
    recoveredValue: number;
    conversionRate: number;
    revenueRecoveryRate: number;
    channelBreakdown: {
      channel: RecoveryChannel;
      sent: number;
      clicked: number;
      converted: number;
    }[];
  }> {
    // Get abandoned cart stats
    const abandonedStats = await abandonmentDetectionService.getAbandonedCartStats(
      storeId,
      startDate,
      endDate
    );

    // Get recovery message stats
    const messageStats = await prisma.recoveryMessage.groupBy({
      by: ['channel', 'status'],
      where: {
        storeId,
        createdAt: { gte: startDate, lte: endDate },
      },
      _count: true,
    });

    // Aggregate by channel
    const channelMap = new Map<
      RecoveryChannel,
      { sent: number; clicked: number; converted: number }
    >();

    for (const stat of messageStats) {
      const existing = channelMap.get(stat.channel) || {
        sent: 0,
        clicked: 0,
        converted: 0,
      };

      if (['SENT', 'DELIVERED', 'READ', 'CLICKED'].includes(stat.status)) {
        existing.sent += stat._count;
      }
      if (stat.status === 'CLICKED') {
        existing.clicked += stat._count;
      }

      channelMap.set(stat.channel, existing);
    }

    // Get recovered carts
    const recoveredCarts = await prisma.cart.count({
      where: {
        status: { in: ['RECOVERED', 'CONVERTED'] },
        items: { some: { storeId } },
        recoveredAt: { gte: startDate, lte: endDate },
      },
    });

    // Get converted carts and value
    const convertedCarts = await prisma.cart.findMany({
      where: {
        status: 'CONVERTED',
        items: { some: { storeId } },
        convertedAt: { gte: startDate, lte: endDate },
      },
      include: { items: { where: { storeId } } },
    });

    const recoveredValue = convertedCarts.reduce((sum, cart) => {
      const cartValue = cart.items.reduce((s, item) => s + item.subtotal, 0);
      return sum + cartValue;
    }, 0);

    // Calculate rates
    const totalSent = Array.from(channelMap.values()).reduce(
      (sum, v) => sum + v.sent,
      0
    );
    const totalClicked = Array.from(channelMap.values()).reduce(
      (sum, v) => sum + v.clicked,
      0
    );

    const conversionRate =
      abandonedStats.totalAbandoned > 0
        ? (recoveredCarts / abandonedStats.totalAbandoned) * 100
        : 0;

    const revenueRecoveryRate =
      abandonedStats.totalValue > 0
        ? (recoveredValue / abandonedStats.totalValue) * 100
        : 0;

    const channelBreakdown = Array.from(channelMap.entries()).map(
      ([channel, stats]) => ({
        channel,
        ...stats,
      })
    );

    return {
      totalAbandonedCarts: abandonedStats.totalAbandoned,
      totalAbandonedValue: abandonedStats.totalValue,
      recoveryMessagesSent: totalSent,
      recoveryClicks: totalClicked,
      recoveredCarts,
      recoveredValue,
      conversionRate,
      revenueRecoveryRate,
      channelBreakdown,
    };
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
}

// Export singleton instance
export const recoveryOrchestrationService = new RecoveryOrchestrationService();
