import { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiHandler, createSuccessResponse } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';
import { prisma } from '@/lib/prisma';

type RouteContext = {
  params: Promise<{ id: string }>;
};

const getStatsQuerySchema = z.object({
  storeId: cuidSchema,
});

/**
 * GET /api/stores/[id]/stats
 * Get store statistics
 */
export const GET = apiHandler(
  { permission: 'stores:read' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { storeId } = getStatsQuerySchema.parse({ storeId: params.id });

    // Get product stats  
    const [totalProducts, activeProducts, lowStockProducts, outOfStockProducts] = await Promise.all([
      prisma.Product.count({ where: { storeId } }),
      prisma.Product.count({ where: { storeId } }),
      prisma.Product.count({ where: { storeId } }),  // TODO: Add stock tracking
      prisma.Product.count({ where: { storeId } }),  // TODO: Add stock tracking
    ]);

    // Get order stats
    const orders = await prisma.order.findMany({
      where: { storeId },
      select: {
        status: true,
        totalAmount: true,
      },
    });

    const orderStats = {
      total: orders.length,
      pending: orders.filter(o => o.status === 'PENDING').length,
      processing: orders.filter(o => o.status === 'PROCESSING').length,
      completed: orders.filter(o => o.status === 'SHIPPED' || o.status === 'DELIVERED').length,
      revenue: orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0),
    };

    // Get customer stats (unique customers who placed orders)
    const uniqueCustomers = await prisma.order.groupBy({
      by: ['customerId'],
      where: { 
        storeId,
        customerId: { not: null },
      },
      _min: {
        createdAt: true,
      },
    });

    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const customerStats = {
      total: uniqueCustomers.length,
      active: uniqueCustomers.filter(c => c._min.createdAt && new Date(c._min.createdAt) > thirtyDaysAgo).length,
      new: uniqueCustomers.filter(c => c._min.createdAt && new Date(c._min.createdAt) > thirtyDaysAgo).length,
    };

    // Calculate performance metrics
    const avgOrderValue = orderStats.total > 0 ? orderStats.revenue / orderStats.total : 0;
    const conversionRate = customerStats.total > 0 && totalProducts > 0
      ? (orderStats.total / (customerStats.total * totalProducts)) * 100
      : 0;

    const stats = {
      products: {
        total: totalProducts,
        active: activeProducts,
        lowStock: lowStockProducts,
        outOfStock: outOfStockProducts,
      },
      orders: orderStats,
      customers: customerStats,
      performance: {
        avgOrderValue,
        conversionRate: Math.min(conversionRate, 100), // Cap at 100%
        customerSatisfaction: 4.5, // TODO: Implement real reviews/ratings
      },
    };

    return createSuccessResponse(stats);
  }
);
