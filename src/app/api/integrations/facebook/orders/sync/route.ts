/**
 * Order Status Sync API
 * 
 * Syncs StormCom order status changes to Facebook.
 * 
 * @route POST /api/integrations/facebook/orders/sync
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { OrderStatusSyncService } from '@/lib/integrations/facebook/order-status-sync';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { orderId, orderIds, syncAll } = await request.json();

    // Get user's store
    const membership = await prisma.membership.findFirst({
      where: {
        userId: session.user.id,
        role: { in: ['OWNER', 'ADMIN'] },
      },
      include: {
        organization: {
          include: {
            store: {
              include: {
                facebookIntegration: true,
              },
            },
          },
        },
      },
    });

    if (!membership?.organization?.store) {
      return NextResponse.json(
        { error: 'Store not found' },
        { status: 404 }
      );
    }

    const integration = membership.organization.store.facebookIntegration;

    if (!integration || !integration.isActive) {
      return NextResponse.json(
        { error: 'Facebook integration not found or inactive' },
        { status: 404 }
      );
    }

    // Handle syncAll - sync all pending Facebook orders
    if (syncAll) {
      // Get all Facebook orders that have been imported and need status sync
      const pendingOrders = await prisma.facebookOrder.findMany({
        where: {
          integrationId: integration.id,
          importStatus: 'IMPORTED',
        },
        select: { id: true },
        take: 100, // Limit batch size
      });

      if (pendingOrders.length === 0) {
        return NextResponse.json({
          success: true,
          message: 'No pending orders to sync',
          successCount: 0,
          errorCount: 0,
        });
      }

      const ids = pendingOrders.map(o => o.id);
      const result = await OrderStatusSyncService.batchSyncOrders(ids);
      
      return NextResponse.json({
        success: result.errorCount === 0,
        message: `Synced ${result.successCount} orders, ${result.errorCount} failed`,
        successCount: result.successCount,
        errorCount: result.errorCount,
        results: result.results,
      });
    }

    // Sync single order or batch
    if (orderId) {
      const result = await OrderStatusSyncService.syncOrderToFacebook(orderId);
      
      return NextResponse.json({
        success: result.success,
        facebookOrderId: result.facebookOrderId,
        status: result.status,
        error: result.error,
      });
    } else if (orderIds && Array.isArray(orderIds) && orderIds.length > 0) {
      const result = await OrderStatusSyncService.batchSyncOrders(orderIds);
      
      return NextResponse.json({
        success: result.errorCount === 0,
        successCount: result.successCount,
        errorCount: result.errorCount,
        results: result.results,
      });
    } else {
      return NextResponse.json(
        { error: 'Either orderId or orderIds must be provided' },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error('Order status sync error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to sync order status' },
      { status: 500 }
    );
  }
}

