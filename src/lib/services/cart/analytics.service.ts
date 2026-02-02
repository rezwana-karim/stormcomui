/**
 * Recovery Analytics Service
 * 
 * Aggregates, stores, and queries recovery analytics data.
 * Provides vendor-level and platform-level metrics.
 * 
 * Features:
 * - Daily metrics aggregation
 * - Real-time dashboard data
 * - Conversion funnel analysis
 * - Revenue attribution
 * - Channel performance comparison
 * 
 * @module services/cart/analytics
 */

import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import type { RecoveryChannel } from '@prisma/client';

// ============================================================================
// Types
// ============================================================================

export interface DailyMetrics {
  date: Date;
  storeId: string;
  channel: RecoveryChannel;
  cartsAbandoned: number;
  messagesSent: number;
  messagesDelivered: number;
  messagesFailed: number;
  linksClicked: number;
  cartsRecovered: number;
  revenueRecovered: number;
  averageRecoveryTime: number | null; // minutes from abandonment to recovery
}

export interface VendorMetrics {
  storeId: string;
  storeName: string;
  period: {
    start: Date;
    end: Date;
  };
  totals: {
    cartsAbandoned: number;
    cartValueAbandoned: number;
    messagesSent: number;
    messagesDelivered: number;
    deliveryRate: number;
    linksClicked: number;
    clickRate: number;
    cartsRecovered: number;
    recoveryRate: number;
    revenueRecovered: number;
    averageOrderValue: number;
  };
  byChannel: Record<RecoveryChannel, ChannelMetrics>;
  trend: TrendData[];
}

export interface ChannelMetrics {
  channel: RecoveryChannel;
  messagesSent: number;
  messagesDelivered: number;
  deliveryRate: number;
  linksClicked: number;
  clickRate: number;
  cartsRecovered: number;
  recoveryRate: number;
  revenueRecovered: number;
  roi: number; // Based on estimated message costs
}

export interface TrendData {
  date: string; // ISO date string
  cartsAbandoned: number;
  cartsRecovered: number;
  revenueRecovered: number;
  recoveryRate: number;
}

export interface PlatformMetrics {
  period: {
    start: Date;
    end: Date;
  };
  totals: {
    activeVendors: number;
    cartsAbandoned: number;
    cartValueAbandoned: number;
    messagesSent: number;
    cartsRecovered: number;
    recoveryRate: number;
    revenueRecovered: number;
  };
  topVendors: Array<{
    storeId: string;
    storeName: string;
    recoveryRate: number;
    revenueRecovered: number;
  }>;
  channelPerformance: Record<RecoveryChannel, ChannelMetrics>;
}

export interface FunnelData {
  stage: string;
  count: number;
  rate: number; // percentage that reached this stage
  dropoff: number; // percentage that dropped off at this stage
}

// ============================================================================
// Recovery Analytics Service
// ============================================================================

class RecoveryAnalyticsService {
  // --------------------------------------------------------------------------
  // Daily Aggregation
  // --------------------------------------------------------------------------

  /**
   * Aggregate daily metrics for all stores
   * Should be called via cron job at end of each day
   */
  async aggregateDailyMetrics(date?: Date): Promise<void> {
    const targetDate = date || new Date();
    targetDate.setHours(0, 0, 0, 0);

    const nextDate = new Date(targetDate);
    nextDate.setDate(nextDate.getDate() + 1);

    logger.info('Starting daily metrics aggregation', { date: targetDate.toISOString() });

    try {
      // Get all stores with recovery enabled
      const stores = await prisma.store.findMany({
        where: {
          VendorRecoveryConfig: {
            recoveryEnabled: true,
          },
        },
        select: {
          id: true,
        },
      });

      for (const store of stores) {
        await this.aggregateStoreMetrics(store.id, targetDate, nextDate);
      }

      logger.info('Daily metrics aggregation completed', {
        date: targetDate.toISOString(),
        storesProcessed: stores.length,
      });
    } catch (error) {
      logger.error('Failed to aggregate daily metrics', { error, date: targetDate.toISOString() });
      throw error;
    }
  }

  /**
   * Aggregate metrics for a specific store and date
   */
  private async aggregateStoreMetrics(
    storeId: string,
    startDate: Date,
    endDate: Date
  ): Promise<void> {
    const channels: RecoveryChannel[] = ['MESSENGER', 'EMAIL', 'SMS'];

    for (const channel of channels) {
      // Count abandoned carts
      const abandonedCarts = await prisma.abandonedCartEvent.count({
        where: {
          cart: {
            storeId,
          },
          detectedAt: {
            gte: startDate,
            lt: endDate,
          },
        },
      });

      // Get message statistics
      const messageStats = await prisma.recoveryMessage.groupBy({
        by: ['status'],
        where: {
          storeId,
          channel,
          sentAt: {
            gte: startDate,
            lt: endDate,
          },
        },
        _count: true,
      });

      const messagesSent = messageStats.reduce((sum, s) => sum + s._count, 0);
      const messagesDelivered = messageStats.find(s => s.status === 'DELIVERED')?._count || 0;
      const messagesFailed = messageStats.find(s => s.status === 'FAILED')?._count || 0;

      // Count clicks
      const linksClicked = await prisma.recoveryMessage.count({
        where: {
          storeId,
          channel,
          clickedAt: {
            gte: startDate,
            lt: endDate,
          },
        },
      });

      // Get recovered carts and revenue
      const recoveredData = await prisma.recoveryMessage.findMany({
        where: {
          storeId,
          channel,
          convertedAt: {
            gte: startDate,
            lt: endDate,
          },
        },
        select: {
          recoveredRevenue: true,
          sentAt: true,
          convertedAt: true,
        },
      });

      const cartsRecovered = recoveredData.length;
      const revenueRecovered = recoveredData.reduce(
        (sum, r) => sum + (r.recoveredRevenue?.toNumber() || 0),
        0
      );

      // Calculate average recovery time
      const recoveryTimes = recoveredData
        .filter(r => r.sentAt && r.convertedAt)
        .map(r => {
          const sent = new Date(r.sentAt!).getTime();
          const converted = new Date(r.convertedAt!).getTime();
          return (converted - sent) / (1000 * 60); // minutes
        });

      const averageRecoveryTime = recoveryTimes.length > 0
        ? recoveryTimes.reduce((a, b) => a + b, 0) / recoveryTimes.length
        : null;

      // Upsert daily metrics
      await prisma.recoveryAnalytics.upsert({
        where: {
          storeId_date_channel: {
            storeId,
            date: startDate,
            channel,
          },
        },
        update: {
          cartsAbandoned: abandonedCarts,
          messagesSent,
          messagesDelivered,
          messagesFailed,
          linksClicked,
          cartsRecovered,
          revenueRecovered,
          averageRecoveryTime,
        },
        create: {
          storeId,
          date: startDate,
          channel,
          cartsAbandoned: abandonedCarts,
          messagesSent,
          messagesDelivered,
          messagesFailed,
          linksClicked,
          cartsRecovered,
          revenueRecovered,
          averageRecoveryTime,
        },
      });
    }
  }

  // --------------------------------------------------------------------------
  // Vendor Metrics
  // --------------------------------------------------------------------------

  /**
   * Get comprehensive metrics for a vendor/store
   */
  async getVendorMetrics(
    storeId: string,
    startDate: Date,
    endDate: Date
  ): Promise<VendorMetrics> {
    // Get store info
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: { name: true },
    });

    if (!store) {
      throw new Error(`Store not found: ${storeId}`);
    }

    // Get aggregated metrics from analytics table
    const analytics = await prisma.recoveryAnalytics.findMany({
      where: {
        storeId,
        date: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    // Calculate totals
    const totals = this.calculateTotals(analytics);

    // Calculate abandoned cart value
    const abandonedValue = await this.getAbandonedCartValue(storeId, startDate, endDate);
    totals.cartValueAbandoned = abandonedValue;

    // Group by channel
    const byChannel = this.groupByChannel(analytics);

    // Calculate daily trend
    const trend = this.calculateTrend(analytics);

    return {
      storeId,
      storeName: store.name,
      period: { start: startDate, end: endDate },
      totals,
      byChannel,
      trend,
    };
  }

  /**
   * Get real-time metrics (not aggregated, from raw data)
   */
  async getRealTimeMetrics(storeId: string): Promise<{
    activeAbandonedCarts: number;
    pendingRecoveryMessages: number;
    todayRecovered: number;
    todayRevenue: number;
  }> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      activeAbandonedCarts,
      pendingRecoveryMessages,
      todayRecoveredData,
    ] = await Promise.all([
      // Active abandoned carts (not yet recovered or expired)
      prisma.cart.count({
        where: {
          storeId,
          status: 'ABANDONED',
          AbandonedCartEvent: {
            some: {
              recoveredAt: null,
            },
          },
        },
      }),

      // Pending recovery messages
      prisma.recoveryMessage.count({
        where: {
          storeId,
          status: 'PENDING',
        },
      }),

      // Today's recovered carts
      prisma.recoveryMessage.aggregate({
        where: {
          storeId,
          convertedAt: {
            gte: today,
          },
        },
        _count: true,
        _sum: {
          recoveredRevenue: true,
        },
      }),
    ]);

    return {
      activeAbandonedCarts,
      pendingRecoveryMessages,
      todayRecovered: todayRecoveredData._count,
      todayRevenue: todayRecoveredData._sum.recoveredRevenue?.toNumber() || 0,
    };
  }

  // --------------------------------------------------------------------------
  // Platform Metrics (Admin)
  // --------------------------------------------------------------------------

  /**
   * Get platform-wide metrics for admin dashboard
   */
  async getPlatformMetrics(startDate: Date, endDate: Date): Promise<PlatformMetrics> {
    // Get all analytics data
    const analytics = await prisma.recoveryAnalytics.findMany({
      where: {
        date: {
          gte: startDate,
          lte: endDate,
        },
      },
      include: {
        store: {
          select: { name: true },
        },
      },
    });

    // Calculate totals
    const totals = this.calculateTotals(analytics);

    // Get abandoned cart value
    const abandonedValue = await prisma.cart.aggregate({
      where: {
        status: 'ABANDONED',
        updatedAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      _sum: {
        totalAmount: true,
      },
    });
    totals.cartValueAbandoned = abandonedValue._sum.totalAmount?.toNumber() || 0;

    // Count active vendors
    const activeVendors = new Set(analytics.map(a => a.storeId)).size;

    // Get top vendors by revenue recovered
    const vendorStats = new Map<string, { name: string; recovered: number; revenue: number; abandoned: number }>();
    for (const a of analytics) {
      const existing = vendorStats.get(a.storeId) || {
        name: a.store.name,
        recovered: 0,
        revenue: 0,
        abandoned: 0,
      };
      existing.recovered += a.cartsRecovered;
      existing.revenue += a.revenueRecovered.toNumber();
      existing.abandoned += a.cartsAbandoned;
      vendorStats.set(a.storeId, existing);
    }

    const topVendors = Array.from(vendorStats.entries())
      .map(([storeId, stats]) => ({
        storeId,
        storeName: stats.name,
        recoveryRate: stats.abandoned > 0 ? (stats.recovered / stats.abandoned) * 100 : 0,
        revenueRecovered: stats.revenue,
      }))
      .sort((a, b) => b.revenueRecovered - a.revenueRecovered)
      .slice(0, 10);

    // Channel performance
    const channelPerformance = this.groupByChannel(analytics);

    return {
      period: { start: startDate, end: endDate },
      totals: {
        activeVendors,
        ...totals,
      },
      topVendors,
      channelPerformance,
    };
  }

  // --------------------------------------------------------------------------
  // Funnel Analysis
  // --------------------------------------------------------------------------

  /**
   * Get recovery funnel data for a store
   */
  async getFunnelData(
    storeId: string,
    startDate: Date,
    endDate: Date
  ): Promise<FunnelData[]> {
    const analytics = await prisma.recoveryAnalytics.findMany({
      where: {
        storeId,
        date: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    const totals = {
      abandoned: analytics.reduce((s, a) => s + a.cartsAbandoned, 0),
      sent: analytics.reduce((s, a) => s + a.messagesSent, 0),
      delivered: analytics.reduce((s, a) => s + a.messagesDelivered, 0),
      clicked: analytics.reduce((s, a) => s + a.linksClicked, 0),
      recovered: analytics.reduce((s, a) => s + a.cartsRecovered, 0),
    };

    const baseCount = totals.abandoned || 1; // Avoid division by zero

    return [
      {
        stage: 'Carts Abandoned',
        count: totals.abandoned,
        rate: 100,
        dropoff: 0,
      },
      {
        stage: 'Messages Sent',
        count: totals.sent,
        rate: (totals.sent / baseCount) * 100,
        dropoff: 100 - (totals.sent / baseCount) * 100,
      },
      {
        stage: 'Messages Delivered',
        count: totals.delivered,
        rate: (totals.delivered / baseCount) * 100,
        dropoff: totals.sent > 0 ? ((totals.sent - totals.delivered) / totals.sent) * 100 : 0,
      },
      {
        stage: 'Links Clicked',
        count: totals.clicked,
        rate: (totals.clicked / baseCount) * 100,
        dropoff: totals.delivered > 0 ? ((totals.delivered - totals.clicked) / totals.delivered) * 100 : 0,
      },
      {
        stage: 'Carts Recovered',
        count: totals.recovered,
        rate: (totals.recovered / baseCount) * 100,
        dropoff: totals.clicked > 0 ? ((totals.clicked - totals.recovered) / totals.clicked) * 100 : 0,
      },
    ];
  }

  // --------------------------------------------------------------------------
  // Helper Methods
  // --------------------------------------------------------------------------

  private calculateTotals(analytics: Array<{
    cartsAbandoned: number;
    messagesSent: number;
    messagesDelivered: number;
    linksClicked: number;
    cartsRecovered: number;
    revenueRecovered: { toNumber(): number } | number;
  }>) {
    const totals = {
      cartsAbandoned: 0,
      cartValueAbandoned: 0,
      messagesSent: 0,
      messagesDelivered: 0,
      deliveryRate: 0,
      linksClicked: 0,
      clickRate: 0,
      cartsRecovered: 0,
      recoveryRate: 0,
      revenueRecovered: 0,
      averageOrderValue: 0,
    };

    for (const a of analytics) {
      totals.cartsAbandoned += a.cartsAbandoned;
      totals.messagesSent += a.messagesSent;
      totals.messagesDelivered += a.messagesDelivered;
      totals.linksClicked += a.linksClicked;
      totals.cartsRecovered += a.cartsRecovered;
      totals.revenueRecovered += typeof a.revenueRecovered === 'number' 
        ? a.revenueRecovered 
        : a.revenueRecovered.toNumber();
    }

    // Calculate rates
    totals.deliveryRate = totals.messagesSent > 0
      ? (totals.messagesDelivered / totals.messagesSent) * 100
      : 0;
    totals.clickRate = totals.messagesDelivered > 0
      ? (totals.linksClicked / totals.messagesDelivered) * 100
      : 0;
    totals.recoveryRate = totals.cartsAbandoned > 0
      ? (totals.cartsRecovered / totals.cartsAbandoned) * 100
      : 0;
    totals.averageOrderValue = totals.cartsRecovered > 0
      ? totals.revenueRecovered / totals.cartsRecovered
      : 0;

    return totals;
  }

  private groupByChannel(analytics: Array<{
    channel: RecoveryChannel;
    messagesSent: number;
    messagesDelivered: number;
    linksClicked: number;
    cartsRecovered: number;
    revenueRecovered: { toNumber(): number } | number;
  }>): Record<RecoveryChannel, ChannelMetrics> {
    const channels: RecoveryChannel[] = ['MESSENGER', 'EMAIL', 'SMS'];
    const result = {} as Record<RecoveryChannel, ChannelMetrics>;

    for (const channel of channels) {
      const channelData = analytics.filter(a => a.channel === channel);

      const sent = channelData.reduce((s, a) => s + a.messagesSent, 0);
      const delivered = channelData.reduce((s, a) => s + a.messagesDelivered, 0);
      const clicked = channelData.reduce((s, a) => s + a.linksClicked, 0);
      const recovered = channelData.reduce((s, a) => s + a.cartsRecovered, 0);
      const revenue = channelData.reduce((s, a) => {
        return s + (typeof a.revenueRecovered === 'number' 
          ? a.revenueRecovered 
          : a.revenueRecovered.toNumber());
      }, 0);

      // Estimate cost per message for ROI calculation
      const costPerMessage = {
        MESSENGER: 0.01, // Free (platform fee)
        EMAIL: 0.001,    // ~$0.001 per email
        SMS: 0.05,       // ~$0.05 per SMS
      };

      const cost = sent * costPerMessage[channel];
      const roi = cost > 0 ? ((revenue - cost) / cost) * 100 : 0;

      result[channel] = {
        channel,
        messagesSent: sent,
        messagesDelivered: delivered,
        deliveryRate: sent > 0 ? (delivered / sent) * 100 : 0,
        linksClicked: clicked,
        clickRate: delivered > 0 ? (clicked / delivered) * 100 : 0,
        cartsRecovered: recovered,
        recoveryRate: sent > 0 ? (recovered / sent) * 100 : 0,
        revenueRecovered: revenue,
        roi,
      };
    }

    return result;
  }

  private calculateTrend(analytics: Array<{
    date: Date;
    cartsAbandoned: number;
    cartsRecovered: number;
    revenueRecovered: { toNumber(): number } | number;
  }>): TrendData[] {
    // Group by date
    const byDate = new Map<string, TrendData>();

    for (const a of analytics) {
      const dateKey = a.date.toISOString().split('T')[0];
      const existing = byDate.get(dateKey) || {
        date: dateKey,
        cartsAbandoned: 0,
        cartsRecovered: 0,
        revenueRecovered: 0,
        recoveryRate: 0,
      };

      existing.cartsAbandoned += a.cartsAbandoned;
      existing.cartsRecovered += a.cartsRecovered;
      existing.revenueRecovered += typeof a.revenueRecovered === 'number'
        ? a.revenueRecovered
        : a.revenueRecovered.toNumber();

      byDate.set(dateKey, existing);
    }

    // Calculate recovery rates and sort by date
    return Array.from(byDate.values())
      .map(d => ({
        ...d,
        recoveryRate: d.cartsAbandoned > 0
          ? (d.cartsRecovered / d.cartsAbandoned) * 100
          : 0,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  private async getAbandonedCartValue(
    storeId: string,
    startDate: Date,
    endDate: Date
  ): Promise<number> {
    const result = await prisma.cart.aggregate({
      where: {
        storeId,
        status: 'ABANDONED',
        updatedAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      _sum: {
        totalAmount: true,
      },
    });

    return result._sum.totalAmount?.toNumber() || 0;
  }
}

// ============================================================================
// Export Singleton
// ============================================================================

export const recoveryAnalyticsService = new RecoveryAnalyticsService();
