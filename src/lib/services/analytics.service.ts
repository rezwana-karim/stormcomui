// src/lib/services/analytics.service.ts
// Analytics Service - Dashboard stats, revenue, sales, top products
// Optimized with $transaction batch queries and unstable_cache

import { prisma } from '@/lib/prisma';
import { OrderStatus } from '@prisma/client';
import { unstable_cache } from 'next/cache';
import { CACHE_DURATIONS, getCacheTags } from '@/lib/cache-config';

interface DashboardStats {
  revenue: {
    total: number;
    change: number; // percentage
    trend: 'up' | 'down';
  };
  orders: {
    total: number;
    change: number;
    trend: 'up' | 'down';
  };
  customers: {
    total: number;
    change: number;
    trend: 'up' | 'down';
  };
  products: {
    total: number;
    change: number;
    trend: 'up' | 'down';
  };
}

interface SalesDataPoint {
  date: string;
  sales: number;
  orders: number;
}

interface RevenueDataPoint {
  date: string;
  revenue: number;
  orders: number;
}

interface TopProduct {
  id: string;
  name: string;
  sku: string;
  sales: number;
  revenue: number;
  orders: number;
}

interface DateRange {
  from: Date;
  to: Date;
}

export class AnalyticsService {
  private static instance: AnalyticsService;

  private constructor() {}

  static getInstance(): AnalyticsService {
    if (!AnalyticsService.instance) {
      AnalyticsService.instance = new AnalyticsService();
    }
    return AnalyticsService.instance;
  }

  /**
   * Get dashboard statistics with period-over-period comparison
   * OPTIMIZED: Uses $transaction to batch all queries into a single round-trip
   * 
   * Transaction Error Handling:
   * If any single query in the transaction fails, all queries are rolled back.
   * The error is logged with contextual information and re-thrown for upstream handling.
   * Callers should implement appropriate error handling (e.g., show fallback UI).
   */
  async getDashboardStats(
    storeId: string,
    dateRange: DateRange
  ): Promise<DashboardStats> {
    const { from, to } = dateRange;
    const periodLength = to.getTime() - from.getTime();
    const previousFrom = new Date(from.getTime() - periodLength);
    const previousTo = from;

    let currentRevenueResult;
    let currentOrdersCount;
    let currentCustomersCount;
    let productsCount;
    let previousRevenueResult;
    let previousOrdersCount;
    let previousCustomersCount;

    try {
      // Use $transaction to batch all queries - reduces DB round-trips from 7 to 1
      [
        currentRevenueResult,
        currentOrdersCount,
        currentCustomersCount,
        productsCount,
        previousRevenueResult,
        previousOrdersCount,
        previousCustomersCount,
      ] = await prisma.$transaction([
        // Current period revenue
        prisma.order.aggregate({
          where: {
            storeId,
            createdAt: { gte: from, lte: to },
            status: { in: [OrderStatus.PAID, OrderStatus.PROCESSING, OrderStatus.SHIPPED, OrderStatus.DELIVERED] },
            deletedAt: null,
          },
          _sum: { totalAmount: true },
        }),
        // Current period orders
        prisma.order.count({
          where: {
            storeId,
            createdAt: { gte: from, lte: to },
            deletedAt: null,
          },
        }),
        // Current period new customers
        prisma.customer.count({
          where: {
            storeId,
            createdAt: { gte: from, lte: to },
            deletedAt: null,
          },
        }),
        // Total active products (not period-specific)
        prisma.product.count({
          where: {
            storeId,
            deletedAt: null,
            status: 'ACTIVE',
          },
        }),
        // Previous period revenue
        prisma.order.aggregate({
          where: {
            storeId,
            createdAt: { gte: previousFrom, lte: previousTo },
            status: { in: [OrderStatus.PAID, OrderStatus.PROCESSING, OrderStatus.SHIPPED, OrderStatus.DELIVERED] },
            deletedAt: null,
          },
          _sum: { totalAmount: true },
        }),
        // Previous period orders
        prisma.order.count({
          where: {
            storeId,
            createdAt: { gte: previousFrom, lte: previousTo },
            deletedAt: null,
          },
        }),
        // Previous period new customers
        prisma.customer.count({
          where: {
            storeId,
            createdAt: { gte: previousFrom, lte: previousTo },
            deletedAt: null,
          },
        }),
      ]);
    } catch (error) {
      // Provide contextual information for transaction failures
      // while allowing upstream handlers to decide how to respond.
      console.error('Failed to fetch dashboard stats via Prisma transaction', {
        storeId,
        from: from.toISOString(),
        to: to.toISOString(),
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }

    const currentRevenue = Number(currentRevenueResult._sum.totalAmount ?? 0);
    const previousRevenue = Number(previousRevenueResult._sum.totalAmount ?? 0);

    return {
      revenue: {
        total: currentRevenue,
        change: this.calculateChange(currentRevenue, previousRevenue),
        trend: currentRevenue >= previousRevenue ? 'up' : 'down',
      },
      orders: {
        total: currentOrdersCount,
        change: this.calculateChange(currentOrdersCount, previousOrdersCount),
        trend: currentOrdersCount >= previousOrdersCount ? 'up' : 'down',
      },
      customers: {
        total: currentCustomersCount,
        change: this.calculateChange(currentCustomersCount, previousCustomersCount),
        trend: currentCustomersCount >= previousCustomersCount ? 'up' : 'down',
      },
      products: {
        total: productsCount,
        change: 0, // Products don't have period comparison
        trend: 'up',
      },
    };
  }

  /**
   * Get dashboard statistics with caching
   * Uses unstable_cache for 5-minute persistent caching across requests
   */
  async getDashboardStatsCached(
    storeId: string,
    dateRange: DateRange
  ): Promise<DashboardStats> {
    const cacheKey = `dashboard-stats-${storeId}-${dateRange.from.getTime()}-${dateRange.to.getTime()}`;
    const tags = getCacheTags('analytics', storeId);
    
    const cachedFn = unstable_cache(
      () => this.getDashboardStats(storeId, dateRange),
      [cacheKey],
      {
        tags,
        revalidate: CACHE_DURATIONS.dynamic.revalidate, // 5 minutes
      }
    );
    
    return cachedFn();
  }

  /**
   * Get sales report with daily aggregations
   */
  async getSalesReport(
    storeId: string,
    dateRange: DateRange
  ): Promise<SalesDataPoint[]> {
    const { from, to } = dateRange;

    const orders = await prisma.order.findMany({
      where: {
        storeId,
        createdAt: {
          gte: from,
          lte: to,
        },
        status: {
          in: [OrderStatus.PAID, OrderStatus.PROCESSING, OrderStatus.SHIPPED, OrderStatus.DELIVERED],
        },
        deletedAt: null,
      },
      select: {
        createdAt: true,
        totalAmount: true,
      },
    });

    // Group by date
    const dataByDate = new Map<string, { sales: number; orders: number }>();

    orders.forEach((order) => {
      const date = order.createdAt.toISOString().split('T')[0];
      const existing = dataByDate.get(date) || { sales: 0, orders: 0 };
      
      dataByDate.set(date, {
        sales: existing.sales + Number(order.totalAmount),
        orders: existing.orders + 1,
      });
    });

    // Convert to array and sort by date
    return Array.from(dataByDate.entries())
      .map(([date, data]) => ({
        date,
        sales: data.sales,
        orders: data.orders,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  /**
   * Get revenue report with daily aggregations
   */
  async getRevenueReport(
    storeId: string,
    dateRange: DateRange
  ): Promise<RevenueDataPoint[]> {
    const { from, to } = dateRange;

    const orders = await prisma.order.findMany({
      where: {
        storeId,
        createdAt: {
          gte: from,
          lte: to,
        },
        status: {
          in: [OrderStatus.PAID, OrderStatus.PROCESSING, OrderStatus.SHIPPED, OrderStatus.DELIVERED],
        },
        deletedAt: null,
      },
      select: {
        createdAt: true,
        totalAmount: true,
      },
    });

    // Group by date
    const dataByDate = new Map<string, { revenue: number; orders: number }>();

    orders.forEach((order) => {
      const date = order.createdAt.toISOString().split('T')[0];
      const existing = dataByDate.get(date) || { revenue: 0, orders: 0 };
      
      dataByDate.set(date, {
        revenue: existing.revenue + Number(order.totalAmount),
        orders: existing.orders + 1,
      });
    });

    // Convert to array and sort by date
    return Array.from(dataByDate.entries())
      .map(([date, data]) => ({
        date,
        revenue: data.revenue,
        orders: data.orders,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  /**
   * Get top selling products
   */
  async getTopProducts(
    storeId: string,
    limit: number = 10
  ): Promise<TopProduct[]> {
    const orderItems = await prisma.orderItem.groupBy({
      by: ['productId'],
      where: {
        order: {
          storeId,
          status: {
            in: [OrderStatus.PAID, OrderStatus.PROCESSING, OrderStatus.SHIPPED, OrderStatus.DELIVERED],
          },
          deletedAt: null,
        },
      },
      _sum: {
        quantity: true,
        totalAmount: true,
      },
      _count: {
        _all: true,
      },
      orderBy: {
        _sum: {
          totalAmount: 'desc',
        },
      },
      take: limit,
    });

    // Get product details
    const productIds = orderItems.map((item) => item.productId).filter((id): id is string => id !== null);
    const products = await prisma.product.findMany({
      where: {
        id: {
          in: productIds,
        },
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        sku: true,
      },
    });

    const productMap = new Map(products.map((p) => [p.id, p]));

    return orderItems
      .map((item) => {
        if (!item.productId) return null;
        const product = productMap.get(item.productId);
        if (!product) return null;

        return {
          id: product.id,
          name: product.name,
          sku: product.sku,
          sales: item._sum?.quantity || 0,
          revenue: Number(item._sum?.totalAmount || 0),
          orders: item._count?._all || 0,
        };
      })
      .filter((item): item is TopProduct => item !== null);
  }

  /**
   * Get customer metrics and analytics for a specific time period
   * All metrics are now properly scoped to the selected date range
   */
  async getCustomerMetrics(
    storeId: string,
    dateRange: { startDate: Date; endDate: Date }
  ) {
    const { startDate, endDate } = dateRange;
    const periodLength = endDate.getTime() - startDate.getTime();
    const previousPeriodStart = new Date(startDate.getTime() - periodLength);

    // Batch all queries using $transaction for better performance
    const [
      // Total customers who have interacted (ordered) in this period
      customersWithOrdersInPeriod,
      // New customers created in this period
      newCustomersCount,
      // Customers who ordered in previous period
      customersInPreviousPeriod,
      // Revenue in this period (for period-specific average order value)
      periodRevenueData,
      // All customers for the store (for reference)
      allCustomersCount,
    ] = await prisma.$transaction([
      // Customers who ordered in this period
      prisma.order.findMany({
        where: {
          storeId,
          createdAt: { gte: startDate, lte: endDate },
          deletedAt: null,
        },
        select: { customerId: true },
        distinct: ['customerId'],
      }),
      // New customers in period
      prisma.customer.count({
        where: {
          storeId,
          createdAt: { gte: startDate, lte: endDate },
          deletedAt: null,
        },
      }),
      // Customers who ordered in previous period
      prisma.order.findMany({
        where: {
          storeId,
          createdAt: { gte: previousPeriodStart, lt: startDate },
          deletedAt: null,
        },
        select: { customerId: true },
        distinct: ['customerId'],
      }),
      // Period revenue for avg value calculation
      prisma.order.aggregate({
        where: {
          storeId,
          createdAt: { gte: startDate, lte: endDate },
          status: { in: [OrderStatus.PAID, OrderStatus.PROCESSING, OrderStatus.SHIPPED, OrderStatus.DELIVERED] },
          deletedAt: null,
        },
        _sum: { totalAmount: true },
      }),
      // All customers (cumulative up to endDate)
      prisma.customer.count({
        where: {
          storeId,
          createdAt: { lte: endDate },
          deletedAt: null,
        },
      }),
    ]);

    const customerIdsInPeriod = customersWithOrdersInPeriod
      .map(o => o.customerId)
      .filter((id): id is string => id !== null);

    const previousPeriodCustomerIds = customersInPreviousPeriod
      .map(o => o.customerId)
      .filter((id): id is string => id !== null);

    // Active customers in this period (those who made orders)
    const activeCustomersInPeriod = customerIdsInPeriod.length;

    // Returning customers: ordered in this period AND had ordered before this period
    let returningCustomers = 0;
    if (customerIdsInPeriod.length > 0) {
      const customersWithPreviousOrders = await prisma.order.findMany({
        where: {
          storeId,
          customerId: { in: customerIdsInPeriod },
          createdAt: { lt: startDate },
          deletedAt: null,
        },
        select: { customerId: true },
        distinct: ['customerId'],
      });
      returningCustomers = customersWithPreviousOrders.length;
    }

    // Retained customers: were in previous period AND came back in current period
    const retainedCustomers = previousPeriodCustomerIds.length > 0
      ? customerIdsInPeriod.filter(id => previousPeriodCustomerIds.includes(id)).length
      : 0;

    // Retention rate: % of previous period customers who came back
    const customerRetentionRate = previousPeriodCustomerIds.length > 0
      ? (retainedCustomers / previousPeriodCustomerIds.length) * 100
      : (activeCustomersInPeriod > 0 ? 100 : 0);

    // Churn rate: % of previous period customers who didn't return
    const churnRate = 100 - customerRetentionRate;

    // Average Lifetime Value for this period (period revenue / active customers)
    const periodRevenue = Number(periodRevenueData._sum.totalAmount ?? 0);
    const avgLifetimeValue = activeCustomersInPeriod > 0
      ? periodRevenue / activeCustomersInPeriod
      : 0;

    return {
      totalCustomers: allCustomersCount, // Cumulative customers up to this period
      newCustomers: newCustomersCount, // New in this period
      returningCustomers, // Returning in this period
      customerRetentionRate: Math.round(customerRetentionRate * 100) / 100,
      avgLifetimeValue: Math.round(avgLifetimeValue * 100) / 100,
      churnRate: Math.max(0, Math.round(churnRate * 100) / 100),
    };
  }

  /**
   * Get total revenue for a period
   */
  private async getRevenueTotal(
    storeId: string,
    from: Date,
    to: Date
  ): Promise<number> {
    const result = await prisma.order.aggregate({
      where: {
        storeId,
        createdAt: {
          gte: from,
          lte: to,
        },
        status: {
          in: [OrderStatus.PAID, OrderStatus.PROCESSING, OrderStatus.SHIPPED, OrderStatus.DELIVERED],
        },
        deletedAt: null,
      },
      _sum: {
        totalAmount: true,
      },
    });

    return Number(result._sum?.totalAmount || 0);
  }

  /**
   * Get orders count for a period
   */
  private async getOrdersCount(
    storeId: string,
    from: Date,
    to: Date
  ): Promise<number> {
    return prisma.order.count({
      where: {
        storeId,
        createdAt: {
          gte: from,
          lte: to,
        },
        status: {
          in: [OrderStatus.PAID, OrderStatus.PROCESSING, OrderStatus.SHIPPED, OrderStatus.DELIVERED],
        },
        deletedAt: null,
      },
    });
  }

  /**
   * Get customers count for a period
   */
  private async getCustomersCount(
    storeId: string,
    from: Date,
    to: Date
  ): Promise<number> {
    const customers = await prisma.order.findMany({
      where: {
        storeId,
        createdAt: {
          gte: from,
          lte: to,
        },
        deletedAt: null,
      },
      select: {
        customerId: true,
      },
      distinct: ['customerId'],
    });

    return customers.length;
  }

  /**
   * Get total products count
   */
  private async getProductsCount(storeId: string): Promise<number> {
    return prisma.product.count({
      where: {
        storeId,
        deletedAt: null,
      },
    });
  }

  /**
   * Calculate percentage change
   */
  private calculateChange(current: number, previous: number): number {
    if (previous === 0) return current > 0 ? 100 : 0;
    return Math.round(((current - previous) / previous) * 100);
  }
}
