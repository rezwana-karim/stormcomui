/**
 * Facebook Order Status Sync API Route
 * 
 * Manually trigger order status sync to Facebook.
 * 
 * POST: Sync StormCom order status to Facebook
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { OrderStatusSyncService } from '@/lib/integrations/facebook/order-status-sync';

/**
 * POST /api/integrations/facebook/orders/[orderId]/sync-status
 * Manually sync order status to Facebook
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { orderId: string } }
) {
  try {
    // Authenticate user
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { orderId } = params;

    if (!orderId) {
      return NextResponse.json(
        { error: 'Order ID is required' },
        { status: 400 }
      );
    }

    // Get order with store and verify access
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        store: {
          include: {
            organization: {
              include: {
                memberships: {
                  where: { userId: session.user.id },
                },
              },
            },
          },
        },
        facebookOrder: true,
      },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Verify user has access to this store
    const hasAccess = order.store.organization.memberships.length > 0;
    if (!hasAccess) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Verify this is a Facebook order
    if (!order.facebookOrder) {
      return NextResponse.json(
        { error: 'This order is not from Facebook' },
        { status: 400 }
      );
    }

    // Sync order status to Facebook
    const result = await OrderStatusSyncService.syncOrderToFacebook(orderId);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to sync order status' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      facebookOrderId: result.facebookOrderId,
      status: result.status,
      message: 'Order status synced successfully',
    });
  } catch (error) {
    console.error('Failed to sync order status:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to sync order status',
      },
      { status: 500 }
    );
  }
}
