/**
 * Cart Dashboard API
 * Provides real-time cart status and abandonment data for dashboard
 * 
 * GET /api/dashboard/cart-stats
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    // Check if user is authenticated
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('storeId');
    const timeRange = searchParams.get('timeRange') || '24h'; // 24h, 7d, 30d

    // Calculate time range
    const now = new Date();
    let startDate: Date;
    switch (timeRange) {
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      default: // 24h
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    }

    // Base where conditions
    const baseWhere: {
      createdAt: { gte: Date };
      storeId?: string;
    } = {
      createdAt: { gte: startDate }
    };

    // Add store filter if specified
    if (storeId && storeId !== 'all') {
      baseWhere.storeId = storeId;
    }

    // Get current cart status counts
    const [
      activeCount,
      checkoutInitiatedCount,
      abandonedCount,
      recoverySentCount,
      recoveredCount,
      convertedCount
    ] = await Promise.all([
      prisma.cart.count({ where: { ...baseWhere, status: 'ACTIVE' } }),
      prisma.cart.count({ where: { ...baseWhere, status: 'CHECKOUT_INITIATED' } }),
      prisma.cart.count({ where: { ...baseWhere, status: 'ABANDONED' } }),
      prisma.cart.count({ where: { ...baseWhere, status: 'RECOVERY_SENT' } }),
      prisma.cart.count({ where: { ...baseWhere, status: 'RECOVERED' } }),
      prisma.cart.count({ where: { ...baseWhere, status: 'CONVERTED' } })
    ]);

    // Get abandonment rate and recovery rate
    const totalCartsWithCheckout = checkoutInitiatedCount + abandonedCount + recoverySentCount + recoveredCount + convertedCount;
    const totalAbandoned = abandonedCount + recoverySentCount + recoveredCount;
    const totalRecovered = recoveredCount;

    const abandonmentRate = totalCartsWithCheckout > 0 
      ? (totalAbandoned / totalCartsWithCheckout) * 100 
      : 0;
    
    const recoveryRate = totalAbandoned > 0 
      ? (totalRecovered / totalAbandoned) * 100 
      : 0;

    // Get recent abandoned carts (last 10)
    const recentAbandonedCarts = await prisma.cart.findMany({
      where: {
        ...baseWhere,
        status: { in: ['ABANDONED', 'RECOVERY_SENT'] }
      },
      select: {
        id: true,
        sessionId: true,
        email: true,
        totalValue: true,
        abandonedAt: true,
        checkoutInitiatedAt: true,
        status: true,
        items: {
          select: {
            productName: true,
            quantity: true
          },
          take: 3 // Just first 3 items
        }
      },
      orderBy: { abandonedAt: 'desc' },
      take: 10
    });

    // Get value-based metrics
    const [
      totalAbandonedValue,
      totalRecoveredValue
    ] = await Promise.all([
      prisma.cart.aggregate({
        where: {
          ...baseWhere,
          status: { in: ['ABANDONED', 'RECOVERY_SENT'] }
        },
        _sum: { totalValue: true }
      }),
      prisma.cart.aggregate({
        where: {
          ...baseWhere,
          status: 'RECOVERED'
        },
        _sum: { totalValue: true }
      })
    ]);

    // Get hourly breakdown for the last 24 hours
    const hourlyData: Array<{
      hour: string;
      abandoned: number;
      recovered: number;
      value: number;
    }> = [];

    for (let i = 23; i >= 0; i--) {
      const hourStart = new Date(now.getTime() - i * 60 * 60 * 1000);
      const hourEnd = new Date(hourStart.getTime() + 60 * 60 * 1000);
      
      const [hourAbandoned, hourRecovered, hourValue] = await Promise.all([
        prisma.cart.count({
          where: {
            ...baseWhere,
            status: { in: ['ABANDONED', 'RECOVERY_SENT'] },
            abandonedAt: { gte: hourStart, lt: hourEnd }
          }
        }),
        prisma.cart.count({
          where: {
            ...baseWhere,
            status: 'RECOVERED',
            recoveredAt: { gte: hourStart, lt: hourEnd }
          }
        }),
        prisma.cart.aggregate({
          where: {
            ...baseWhere,
            status: { in: ['ABANDONED', 'RECOVERY_SENT'] },
            abandonedAt: { gte: hourStart, lt: hourEnd }
          },
          _sum: { totalValue: true }
        })
      ]);

      hourlyData.push({
        hour: hourStart.toISOString(),
        abandoned: hourAbandoned,
        recovered: hourRecovered,
        value: hourValue._sum.totalValue || 0
      });
    }

    const response = {
      summary: {
        active: activeCount,
        checkoutInitiated: checkoutInitiatedCount,
        abandoned: abandonedCount,
        recoverySent: recoverySentCount,
        recovered: recoveredCount,
        converted: convertedCount,
        total: activeCount + checkoutInitiatedCount + abandonedCount + recoverySentCount + recoveredCount + convertedCount
      },
      metrics: {
        abandonmentRate: Math.round(abandonmentRate * 100) / 100,
        recoveryRate: Math.round(recoveryRate * 100) / 100,
        totalAbandonedValue: totalAbandonedValue._sum.totalValue || 0,
        totalRecoveredValue: totalRecoveredValue._sum.totalValue || 0,
        averageAbandonedValue: totalAbandoned > 0 
          ? Math.round((totalAbandonedValue._sum.totalValue || 0) / totalAbandoned * 100) / 100
          : 0
      },
      recentAbandonedCarts: recentAbandonedCarts.map(cart => ({
        id: cart.id,
        sessionId: cart.sessionId,
        email: cart.email || null,
        totalValue: cart.totalValue,
        status: cart.status,
        abandonedAt: cart.abandonedAt,
        checkoutInitiatedAt: cart.checkoutInitiatedAt,
        itemsPreview: cart.items.map(item => 
          `${item.productName} (${item.quantity}x)`
        ).join(', '),
        itemCount: cart.items.length
      })),
      hourlyData,
      timeRange,
      storeId: storeId || 'all',
      generatedAt: now.toISOString()
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error('Cart dashboard API error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to fetch cart statistics',
        details: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    );
  }
}