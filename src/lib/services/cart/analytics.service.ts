/**
 * Recovery Analytics Service
 * 
 * Aggregates, stores, and queries recovery analytics data.
 * Provides vendor-level and platform-level metrics.
 * 
 * @module services/cart/analytics
 */

import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

// ============================================================================
// Types
// ============================================================================

export interface DailyMetrics {
  date: Date;
  storeId: string;
  abandonedCarts: number;
  abandonedValue: number;
  recoveryMessagesSent: number;
  recoveryMessagesDelivered: number;
  recoveryClicks: number;
  recoveryConversions: number;
  recoveredValue: number;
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
  byChannel: Record<string, ChannelMetrics>;
  trend: TrendData[];
}

export interface ChannelMetrics {
  channel: string;
  messagesSent: number;
  messagesDelivered: number;
  deliveryRate: number;
  linksClicked: number;
  clickRate: number;
  cartsRecovered: number;
  recoveryRate: number;
  revenueRecovered: number;
  roi: number;
}

export interface TrendData {
  date: string;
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
  channelPerformance: Record<string, ChannelMetrics>;
}

export interface FunnelData {
  stage: string;
  count: number;
  rate: number;
  dropoff: number;
}

// ============================================================================
// Recovery Analytics Service
// ============================================================================

class RecoveryAnalyticsService {
  /**
   * Aggregate daily metrics for all stores
   */
  async aggregateDailyMetrics(date?: Date): Promise<void> {
    const targetDate = date || new Date();
    targetDate.setHours(0, 0, 0, 0);

    const nextDate = new Date(targetDate);
    nextDate.setDate(nextDate.getDate() + 1);

    logger.info('Starting daily metrics aggregation', { date: targetDate.toISOString() });

    try {
      const configs = await prisma.vendorRecoveryConfig.findMany({
        where: { isEnabled: true },
        select: { storeId: true },
      });

      for (const config of configs) {
        await this.aggregateStoreMetrics(config.storeId, targetDate, nextDate);
      }

      logger.info('Daily metrics aggregation completed', {
        date: targetDate.toISOString(),
        storesProcessed: configs.length,
      });
    } catch (error) {
      logger.error('Failed to aggregate daily metrics', { error });
      throw error;
    }
  }

  private async aggregateStoreMetrics(
    storeId: string,
    startDate: Date,
    endDate: Date
  ): Promise<void> {
    const [abandonedCarts, abandonedValueResult, messagesSent, messagesDelivered, clicks, conversions, recoveredValueResult] = await Promise.all([
      prisma.cart.count({
        where: { storeId, status: 'ABANDONED', abandonedAt: { gte: startDate, lt: endDate } },
      }),
      prisma.cart.aggregate({
        where: { storeId, status: 'ABANDONED', abandonedAt: { gte: startDate, lt: endDate } },
        _sum: { totalValue: true },
      }),
      prisma.recoveryMessage.count({
        where: { storeId, sentAt: { gte: startDate, lt: endDate } },
      }),
      prisma.recoveryMessage.count({
        where: { storeId, status: 'DELIVERED', sentAt: { gte: startDate, lt: endDate } },
      }),
      prisma.recoveryMessage.count({
        where: { storeId, clickedAt: { gte: startDate, lt: endDate } },
      }),
      prisma.cart.count({
        where: { storeId, status: { in: ['RECOVERED', 'CONVERTED'] }, recoveredAt: { gte: startDate, lt: endDate } },
      }),
      prisma.cart.aggregate({
        where: { storeId, status: { in: ['RECOVERED', 'CONVERTED'] }, recoveredAt: { gte: startDate, lt: endDate } },
        _sum: { totalValue: true },
      }),
    ]);

    await prisma.recoveryAnalytics.upsert({
      where: { storeId_date: { storeId, date: startDate } },
      update: {
        abandonedCarts,
        abandonedValue: abandonedValueResult._sum.totalValue || 0,
        recoveryMessagesSent: messagesSent,
        recoveryMessagesDelivered: messagesDelivered,
        recoveryClicks: clicks,
        recoveryConversions: conversions,
        recoveredValue: recoveredValueResult._sum.totalValue || 0,
        averageOrderValue: conversions > 0 ? (recoveredValueResult._sum.totalValue || 0) / conversions : 0,
      },
      create: {
        storeId,
        date: startDate,
        abandonedCarts,
        abandonedValue: abandonedValueResult._sum.totalValue || 0,
        recoveryMessagesSent: messagesSent,
        recoveryMessagesDelivered: messagesDelivered,
        recoveryClicks: clicks,
        recoveryConversions: conversions,
        recoveredValue: recoveredValueResult._sum.totalValue || 0,
        averageOrderValue: conversions > 0 ? (recoveredValueResult._sum.totalValue || 0) / conversions : 0,
      },
    });
  }

  async getVendorMetrics(storeId: string, startDate: Date, endDate: Date): Promise<VendorMetrics> {
    const store = await prisma.store.findUnique({ where: { id: storeId }, select: { name: true } });
    if (!store) throw new Error(`Store not found: ${storeId}`);

    const analytics = await prisma.recoveryAnalytics.findMany({
      where: { storeId, date: { gte: startDate, lte: endDate } },
    });

    const totals = this.calculateTotals(analytics);
    const byChannel = await this.getChannelBreakdown(storeId, startDate, endDate);
    const trend = this.calculateTrend(analytics);

    return { storeId, storeName: store.name, period: { start: startDate, end: endDate }, totals, byChannel, trend };
  }

  async getRealTimeMetrics(storeId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [activeAbandonedCarts, pendingRecoveryMessages, todayRecoveredCount, todayRecoveredValue] = await Promise.all([
      prisma.cart.count({ where: { storeId, status: 'ABANDONED' } }),
      prisma.recoveryMessage.count({ where: { storeId, status: 'PENDING' } }),
      prisma.cart.count({ where: { storeId, status: { in: ['RECOVERED', 'CONVERTED'] }, recoveredAt: { gte: today } } }),
      prisma.cart.aggregate({ where: { storeId, status: { in: ['RECOVERED', 'CONVERTED'] }, recoveredAt: { gte: today } }, _sum: { totalValue: true } }),
    ]);

    return {
      activeAbandonedCarts,
      pendingRecoveryMessages,
      todayRecovered: todayRecoveredCount,
      todayRevenue: todayRecoveredValue._sum.totalValue || 0,
    };
  }

  async getPlatformMetrics(startDate: Date, endDate: Date): Promise<PlatformMetrics> {
    const analytics = await prisma.recoveryAnalytics.findMany({
      where: { date: { gte: startDate, lte: endDate } },
    });

    // Fetch store names separately
    const storeIds = [...new Set(analytics.map(a => a.storeId))];
    const stores = await prisma.store.findMany({
      where: { id: { in: storeIds } },
      select: { id: true, name: true },
    });
    const storeNameMap = new Map(stores.map(s => [s.id, s.name]));

    const totals = this.calculateTotals(analytics);
    const activeVendors = new Set(analytics.map(a => a.storeId)).size;

    const vendorStats = new Map<string, { name: string; recovered: number; revenue: number; abandoned: number }>();
    for (const a of analytics) {
      const storeName = storeNameMap.get(a.storeId) || 'Unknown';
      const existing = vendorStats.get(a.storeId) || { name: storeName, recovered: 0, revenue: 0, abandoned: 0 };
      existing.recovered += a.recoveryConversions;
      existing.revenue += a.recoveredValue;
      existing.abandoned += a.abandonedCarts;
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

    const channelPerformance: Record<string, ChannelMetrics> = {
      MESSENGER: await this.getAggregatedChannelMetrics('MESSENGER', startDate, endDate),
      EMAIL: await this.getAggregatedChannelMetrics('EMAIL', startDate, endDate),
      SMS: await this.getAggregatedChannelMetrics('SMS', startDate, endDate),
    };

    return { period: { start: startDate, end: endDate }, totals: { activeVendors, ...totals }, topVendors, channelPerformance };
  }

  async getFunnelData(storeId: string, startDate: Date, endDate: Date): Promise<FunnelData[]> {
    const analytics = await prisma.recoveryAnalytics.findMany({
      where: { storeId, date: { gte: startDate, lte: endDate } },
    });

    const totals = {
      abandoned: analytics.reduce((s, a) => s + a.abandonedCarts, 0),
      sent: analytics.reduce((s, a) => s + a.recoveryMessagesSent, 0),
      delivered: analytics.reduce((s, a) => s + a.recoveryMessagesDelivered, 0),
      clicked: analytics.reduce((s, a) => s + a.recoveryClicks, 0),
      recovered: analytics.reduce((s, a) => s + a.recoveryConversions, 0),
    };

    const baseCount = totals.abandoned || 1;

    return [
      { stage: 'Carts Abandoned', count: totals.abandoned, rate: 100, dropoff: 0 },
      { stage: 'Messages Sent', count: totals.sent, rate: (totals.sent / baseCount) * 100, dropoff: 100 - (totals.sent / baseCount) * 100 },
      { stage: 'Messages Delivered', count: totals.delivered, rate: (totals.delivered / baseCount) * 100, dropoff: totals.sent > 0 ? ((totals.sent - totals.delivered) / totals.sent) * 100 : 0 },
      { stage: 'Links Clicked', count: totals.clicked, rate: (totals.clicked / baseCount) * 100, dropoff: totals.delivered > 0 ? ((totals.delivered - totals.clicked) / totals.delivered) * 100 : 0 },
      { stage: 'Carts Recovered', count: totals.recovered, rate: (totals.recovered / baseCount) * 100, dropoff: totals.clicked > 0 ? ((totals.clicked - totals.recovered) / totals.clicked) * 100 : 0 },
    ];
  }

  private calculateTotals(analytics: Array<{
    abandonedCarts: number;
    abandonedValue: number;
    recoveryMessagesSent: number;
    recoveryMessagesDelivered: number;
    recoveryClicks: number;
    recoveryConversions: number;
    recoveredValue: number;
  }>) {
    let cartsAbandoned = 0, cartValueAbandoned = 0, messagesSent = 0, messagesDelivered = 0, linksClicked = 0, cartsRecovered = 0, revenueRecovered = 0;
    for (const a of analytics) {
      cartsAbandoned += a.abandonedCarts;
      cartValueAbandoned += a.abandonedValue;
      messagesSent += a.recoveryMessagesSent;
      messagesDelivered += a.recoveryMessagesDelivered;
      linksClicked += a.recoveryClicks;
      cartsRecovered += a.recoveryConversions;
      revenueRecovered += a.recoveredValue;
    }
    return {
      cartsAbandoned, cartValueAbandoned, messagesSent, messagesDelivered,
      deliveryRate: messagesSent > 0 ? (messagesDelivered / messagesSent) * 100 : 0,
      linksClicked, clickRate: messagesDelivered > 0 ? (linksClicked / messagesDelivered) * 100 : 0,
      cartsRecovered, recoveryRate: cartsAbandoned > 0 ? (cartsRecovered / cartsAbandoned) * 100 : 0,
      revenueRecovered, averageOrderValue: cartsRecovered > 0 ? revenueRecovered / cartsRecovered : 0,
    };
  }

  private async getChannelBreakdown(storeId: string, startDate: Date, endDate: Date): Promise<Record<string, ChannelMetrics>> {
    return {
      MESSENGER: await this.getChannelMetrics(storeId, 'MESSENGER', startDate, endDate),
      EMAIL: await this.getChannelMetrics(storeId, 'EMAIL', startDate, endDate),
      SMS: await this.getChannelMetrics(storeId, 'SMS', startDate, endDate),
    };
  }

  private async getChannelMetrics(storeId: string, channel: string, startDate: Date, endDate: Date): Promise<ChannelMetrics> {
    const [sent, delivered, clicked, convertedCarts] = await Promise.all([
      prisma.recoveryMessage.count({ where: { storeId, channel: channel as never, sentAt: { gte: startDate, lte: endDate } } }),
      prisma.recoveryMessage.count({ where: { storeId, channel: channel as never, status: 'DELIVERED', sentAt: { gte: startDate, lte: endDate } } }),
      prisma.recoveryMessage.count({ where: { storeId, channel: channel as never, clickedAt: { not: null } } }),
      prisma.cart.findMany({ where: { storeId, status: { in: ['RECOVERED', 'CONVERTED'] }, recoveredAt: { gte: startDate, lte: endDate } }, select: { totalValue: true } }),
    ]);
    const revenue = convertedCarts.reduce((sum, c) => sum + c.totalValue, 0);
    const cost = sent * ({ MESSENGER: 0.01, EMAIL: 0.001, SMS: 0.05 }[channel] || 0);
    return {
      channel, messagesSent: sent, messagesDelivered: delivered,
      deliveryRate: sent > 0 ? (delivered / sent) * 100 : 0,
      linksClicked: clicked, clickRate: delivered > 0 ? (clicked / delivered) * 100 : 0,
      cartsRecovered: convertedCarts.length, recoveryRate: sent > 0 ? (convertedCarts.length / sent) * 100 : 0,
      revenueRecovered: revenue, roi: cost > 0 ? ((revenue - cost) / cost) * 100 : 0,
    };
  }

  private async getAggregatedChannelMetrics(channel: string, startDate: Date, endDate: Date): Promise<ChannelMetrics> {
    const [sent, delivered, clicked, carts] = await Promise.all([
      prisma.recoveryMessage.count({ where: { channel: channel as never, sentAt: { gte: startDate, lte: endDate } } }),
      prisma.recoveryMessage.count({ where: { channel: channel as never, status: 'DELIVERED', sentAt: { gte: startDate, lte: endDate } } }),
      prisma.recoveryMessage.count({ where: { channel: channel as never, clickedAt: { not: null } } }),
      prisma.cart.findMany({ where: { status: { in: ['RECOVERED', 'CONVERTED'] }, recoveredAt: { gte: startDate, lte: endDate } }, select: { totalValue: true } }),
    ]);
    const revenue = carts.reduce((sum, c) => sum + c.totalValue, 0);
    return {
      channel, messagesSent: sent, messagesDelivered: delivered,
      deliveryRate: sent > 0 ? (delivered / sent) * 100 : 0,
      linksClicked: clicked, clickRate: delivered > 0 ? (clicked / delivered) * 100 : 0,
      cartsRecovered: carts.length, recoveryRate: sent > 0 ? (carts.length / sent) * 100 : 0,
      revenueRecovered: revenue, roi: 0,
    };
  }

  private calculateTrend(analytics: Array<{ date: Date; abandonedCarts: number; recoveryConversions: number; recoveredValue: number; }>): TrendData[] {
    return analytics
      .map(a => ({
        date: a.date.toISOString().split('T')[0],
        cartsAbandoned: a.abandonedCarts,
        cartsRecovered: a.recoveryConversions,
        revenueRecovered: a.recoveredValue,
        recoveryRate: a.abandonedCarts > 0 ? (a.recoveryConversions / a.abandonedCarts) * 100 : 0,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }
}

export const recoveryAnalyticsService = new RecoveryAnalyticsService();
