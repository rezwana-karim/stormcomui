/**
 * Facebook Order Shipment Sync API Route
 * 
 * Manually trigger shipment notification sync to Facebook.
 * 
 * POST: Sync shipment tracking to Facebook
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { OrderStatusSyncService } from '@/lib/integrations/facebook/order-status-sync';
import { decrypt } from '@/lib/integrations/facebook/encryption';

/**
 * POST /api/integrations/facebook/orders/[orderId]/sync-shipment
 * Manually sync shipment tracking to Facebook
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

    // Get request body for optional override data
    const body = await req.json().catch(() => ({}));
    const { trackingNumber, carrier, shippedAt } = body;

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
        fulfillments: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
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

    // Get fulfillment data
    const fulfillment = order.fulfillments[0];
    const tracking = trackingNumber || fulfillment?.trackingNumber;
    const shippingCarrier = carrier || fulfillment?.carrier;
    const shipDate = shippedAt ? new Date(shippedAt) : fulfillment?.shippedAt;

    // Decrypt access token
    const accessToken = decrypt(integration.accessToken);
    const appSecret = process.env.FACEBOOK_APP_SECRET || '';

    const service = new OrderStatusSyncService(
      integration.id,
      accessToken,
      appSecret
    );

    // Sync shipment to Facebook
    const result = await service.markOrderAsShipped(
      order.facebookOrder.facebookOrderId,
      tracking,
      shippingCarrier,
      shipDate || undefined
    );

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to sync shipment' },
        { status: 500 }
      );
    }

    // Update local Facebook order record
    await prisma.facebookOrder.update({
      where: { id: order.facebookOrder.id },
      data: {
        orderStatus: 'SHIPPED',
        shippingCarrier: shippingCarrier || order.facebookOrder.shippingCarrier,
        shippingTrackingNumber: tracking || order.facebookOrder.shippingTrackingNumber,
        shippedAt: shipDate || order.facebookOrder.shippedAt,
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      facebookOrderId: result.facebookOrderId,
      status: result.status,
      trackingNumber: tracking,
      carrier: shippingCarrier,
      message: 'Shipment synced successfully',
    });
  } catch (error) {
    console.error('Failed to sync shipment:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to sync shipment',
      },
      { status: 500 }
    );
  }
}
