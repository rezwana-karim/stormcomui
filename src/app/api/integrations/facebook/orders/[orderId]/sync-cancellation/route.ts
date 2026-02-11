/**
 * Facebook Order Cancellation Sync API Route
 * 
 * Manually trigger order cancellation sync to Facebook.
 * 
 * POST: Sync order cancellation to Facebook
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { OrderStatusSyncService } from '@/lib/integrations/facebook/order-status-sync';
import { decrypt } from '@/lib/integrations/facebook/encryption';

/**
 * POST /api/integrations/facebook/orders/[orderId]/sync-cancellation
 * Manually sync order cancellation to Facebook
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
            facebookIntegration: true,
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

    // Verify Facebook integration is active
    const integration = order.store.facebookIntegration;
    if (!integration || !integration.isActive) {
      return NextResponse.json(
        { error: 'Facebook integration not active' },
        { status: 400 }
      );
    }

    // Decrypt access token
    const accessToken = decrypt(integration.accessToken);
    const appSecret = process.env.FACEBOOK_APP_SECRET || '';

    const service = new OrderStatusSyncService(
      integration.id,
      accessToken,
      appSecret
    );

    // Sync cancellation to Facebook
    const result = await service.cancelOrder(order.facebookOrder.facebookOrderId);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to sync cancellation' },
        { status: 500 }
      );
    }

    // Update local Facebook order record
    await prisma.facebookOrder.update({
      where: { id: order.facebookOrder.id },
      data: {
        orderStatus: 'CANCELLED',
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      facebookOrderId: result.facebookOrderId,
      status: result.status,
      message: 'Cancellation synced successfully',
    });
  } catch (error) {
    console.error('Failed to sync cancellation:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to sync cancellation',
      },
      { status: 500 }
    );
  }
}
