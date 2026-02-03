/**
 * Abandonment Detection Service
 * 
 * Detects and marks carts as abandoned based on configurable vendor-specific timeouts.
 * Handles multi-vendor cart splitting for isolated recovery campaigns.
 * 
 * @module lib/services/cart/abandonment.service
 */

import { prisma } from '@/lib/prisma';
import { CartStatus } from '@prisma/client';
import { logger } from '@/lib/logger';
import { cartService } from './cart.service';

// ============================================================================
// Constants
// ============================================================================

/** Default abandonment delay in minutes */
const DEFAULT_ABANDONMENT_DELAY_MINUTES = 30;

/** Batch size for processing carts */
const BATCH_SIZE = 100;

/** Maximum carts to process per run */
const MAX_CARTS_PER_RUN = 1000;

// ============================================================================
// Abandonment Detection Service
// ============================================================================

export class AbandonmentDetectionService {
  /**
   * Detect and mark abandoned carts
   * 
   * This should be called by a cron job every few minutes.
   * It processes carts that initiated checkout but didn't complete.
   */
  async detectAbandonedCarts(): Promise<{
    processed: number;
    abandoned: number;
    errors: number;
  }> {
    const startTime = Date.now();
    let processed = 0;
    let abandoned = 0;
    let errors = 0;

    try {
      logger.info('Starting abandonment detection');

      // Get all vendor configs for abandonment delays (with fallback to default)
      const vendorConfigs = await this.getVendorAbandonmentConfigs();

      // Calculate the cutoff time (30 minutes ago by default)
      const cutoffTime = new Date(Date.now() - DEFAULT_ABANDONMENT_DELAY_MINUTES * 60 * 1000);

      // Get all carts that initiated checkout before the cutoff
      const carts = await prisma.cart.findMany({
        where: {
          status: 'CHECKOUT_INITIATED',
          checkoutInitiatedAt: {
            not: null,
            lt: cutoffTime
          }
        },
        select: {
          id: true,
          storeId: true,
          checkoutInitiatedAt: true,
          sessionId: true,
          email: true,
          totalValue: true,
          items: {
            select: { storeId: true },
            take: 1 // Just need to know if items exist
          },
        },
        orderBy: { checkoutInitiatedAt: 'asc' },
        take: MAX_CARTS_PER_RUN,
      });

      logger.info(`Found ${carts.length} carts to check for abandonment`);

      for (const cart of carts) {
        try {
          const shouldAbandon = this.shouldMarkAsAbandoned(cart, vendorConfigs);

          if (shouldAbandon) {
            await this.markCartAsAbandoned(cart.id);
            abandoned++;
            
            logger.info('Cart marked as abandoned', { 
              cartId: cart.id,
              sessionId: cart.sessionId,
              email: cart.email,
              totalValue: cart.totalValue,
              checkoutInitiatedAt: cart.checkoutInitiatedAt
            });
          }

          processed++;
        } catch (error) {
          errors++;
          logger.error('Error processing cart for abandonment', {
            cartId: cart.id,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      }

      const duration = Date.now() - startTime;
      logger.info('Abandonment detection completed', {
        processed,
        abandoned,
        errors,
        durationMs: duration,
      });

      return { processed, abandoned, errors };
    } catch (error) {
      logger.error('Abandonment detection failed', { error });
      throw error;
    }
  }

  /**
   * Get carts that have initiated checkout
   */
  private async getCheckoutInitiatedCarts(
    cursor?: string,
    limit: number = BATCH_SIZE
  ): Promise<
    {
      id: string;
      storeId: string | null;
      checkoutInitiatedAt: Date | null;
      items: { storeId: string }[];
    }[]
  > {
    return prisma.cart.findMany({
      where: {
        status: 'CHECKOUT_INITIATED',
        checkoutInitiatedAt: { not: null },
      },
      select: {
        id: true,
        storeId: true,
        checkoutInitiatedAt: true,
        items: {
          select: { storeId: true },
        },
      },
      orderBy: { checkoutInitiatedAt: 'asc' },
      take: limit,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
  }

  /**
   * Get vendor abandonment configurations
   * Returns default config if none found for a store
   */
  private async getVendorAbandonmentConfigs(): Promise<
    Map<string, { abandonmentDelayMinutes: number; isEnabled: boolean }>
  > {
    try {
      const configs = await prisma.vendorRecoveryConfig.findMany({
        select: {
          storeId: true,
          abandonmentDelayMinutes: true,
          isEnabled: true,
        },
      });

      const configMap = new Map<
        string,
        { abandonmentDelayMinutes: number; isEnabled: boolean }
      >();

      for (const config of configs) {
        configMap.set(config.storeId, {
          abandonmentDelayMinutes: config.abandonmentDelayMinutes,
          isEnabled: config.isEnabled,
        });
      }

      logger.info(`Loaded ${configs.length} vendor recovery configs`);
      return configMap;
    } catch (error) {
      logger.warn('Failed to load vendor configs, using defaults', { error });
      // Return empty map, will fall back to defaults
      return new Map();
    }
  }

  /**
   * Check if a cart should be marked as abandoned
   */
  private shouldMarkAsAbandoned(
    cart: {
      id: string;
      storeId: string | null;
      checkoutInitiatedAt: Date | null;
      items: { storeId: string }[];
    },
    vendorConfigs: Map<
      string,
      { abandonmentDelayMinutes: number; isEnabled: boolean }
    >
  ): boolean {
    if (!cart.checkoutInitiatedAt) {
      return false;
    }

    const now = Date.now();
    const checkoutTime = cart.checkoutInitiatedAt.getTime();

    // Get the shortest abandonment delay from all vendors in the cart
    let shortestDelay = DEFAULT_ABANDONMENT_DELAY_MINUTES;
    let hasEnabledConfig = false;

    const storeIds = new Set<string>();
    if (cart.storeId) {
      storeIds.add(cart.storeId);
    }
    for (const item of cart.items) {
      storeIds.add(item.storeId);
    }

    // Check each store's config
    for (const storeId of storeIds) {
      const config = vendorConfigs.get(storeId);
      if (config && config.isEnabled) {
        hasEnabledConfig = true;
        shortestDelay = Math.min(shortestDelay, config.abandonmentDelayMinutes);
      }
    }

    // If no stores have configs or all are disabled, use default but still process
    // This ensures abandonment detection works even without specific configs
    if (!hasEnabledConfig && storeIds.size > 0) {
      logger.debug(`No recovery config found for stores ${Array.from(storeIds)}, using default delay`);
    }

    const delayMs = shortestDelay * 60 * 1000;
    const isExpired = now - checkoutTime >= delayMs;
    
    if (isExpired) {
      logger.debug(`Cart ${cart.id} is ready for abandonment`, {
        checkoutTime: cart.checkoutInitiatedAt.toISOString(),
        delayMinutes: shortestDelay,
        minutesSinceCheckout: Math.floor((now - checkoutTime) / (60 * 1000))
      });
    }
    
    return isExpired;
  }

  /**
   * Mark a cart as abandoned
   */
  private async markCartAsAbandoned(cartId: string): Promise<void> {
    await prisma.cart.update({
      where: { id: cartId },
      data: {
        status: 'ABANDONED',
        abandonedAt: new Date(),
      },
    });

    // Try to log the event, but don't fail if it doesn't work
    try {
      await cartService.logCartEvent(cartId, 'abandoned', {
        detectedAt: new Date().toISOString(),
        method: 'automatic',
      });
    } catch (error) {
      logger.warn('Failed to log cart abandonment event', { 
        cartId, 
        error: error instanceof Error ? error.message : String(error)
      });
    }

    logger.info('Cart marked as abandoned', { cartId });
  }

  /**
   * Get abandoned cart statistics for a store
   */
  async getAbandonedCartStats(
    storeId: string,
    startDate: Date,
    endDate: Date
  ): Promise<{
    totalAbandoned: number;
    totalValue: number;
    averageValue: number;
    byDay: { date: string; count: number; value: number }[];
  }> {
    // Get all abandoned carts for the store in the date range
    const carts = await prisma.cart.findMany({
      where: {
        status: { in: ['ABANDONED', 'RECOVERED', 'RECOVERY_SENT'] },
        abandonedAt: {
          gte: startDate,
          lte: endDate,
        },
        items: {
          some: { storeId },
        },
      },
      include: {
        items: {
          where: { storeId },
        },
      },
    });

    // Aggregate stats
    let totalValue = 0;
    const byDayMap = new Map<string, { count: number; value: number }>();

    for (const cart of carts) {
      const cartValue = cart.items.reduce((sum, item) => sum + item.subtotal, 0);
      totalValue += cartValue;

      const dateKey = cart.abandonedAt
        ? cart.abandonedAt.toISOString().split('T')[0]
        : 'unknown';

      const existing = byDayMap.get(dateKey) || { count: 0, value: 0 };
      byDayMap.set(dateKey, {
        count: existing.count + 1,
        value: existing.value + cartValue,
      });
    }

    const byDay = Array.from(byDayMap.entries())
      .map(([date, data]) => ({ date, ...data }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return {
      totalAbandoned: carts.length,
      totalValue,
      averageValue: carts.length > 0 ? totalValue / carts.length : 0,
      byDay,
    };
  }

  /**
   * Check if a cart was recovered
   */
  async markCartAsRecovered(
    cartId: string,
    recoveredVia: 'token' | 'direct',
    metadata?: Record<string, unknown>
  ): Promise<void> {
    await prisma.cart.update({
      where: { id: cartId },
      data: {
        status: 'RECOVERED',
        recoveredAt: new Date(),
      },
    });

    await cartService.logCartEvent(cartId, 'recovered', {
      recoveredVia,
      ...metadata,
    });

    logger.info('Cart marked as recovered', { cartId, recoveredVia });
  }
}

// Export singleton instance
export const abandonmentDetectionService = new AbandonmentDetectionService();
