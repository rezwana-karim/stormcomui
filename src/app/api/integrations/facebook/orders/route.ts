/**
 * Meta Commerce Orders API Routes
 *
 * Handles order management operations for Facebook/Instagram Commerce orders:
 * - GET: List orders by state or get single order
 * - POST: Acknowledge, ship, cancel, or refund orders
 *
 * @module api/integrations/facebook/orders
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import {
  MetaOrderManager,
  createOrderManager,
  mapMetaStatusToInternal,
  parseMetaAmount,
  type MetaOrderStatus,
  type CancelReasonCode,
  type RefundReasonCode,
  type ShippingCarrier,
} from '@/lib/integrations/facebook/order-manager';

// =============================================================================
// GET - List or retrieve orders
// =============================================================================

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const orderId = searchParams.get('orderId');
    const state = (searchParams.get('state') as MetaOrderStatus) || 'CREATED';
    const limit = parseInt(searchParams.get('limit') || '25', 10);
    const after = searchParams.get('after') || undefined;

    // Get user's store with Facebook integration
    const membership = await prisma.membership.findFirst({
      where: {
        userId: session.user.id,
        OR: [{ role: 'OWNER' }, { role: 'ADMIN' }, { role: 'STORE_ADMIN' }],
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

    const integration = membership?.organization?.store?.facebookIntegration;

    if (!integration) {
      return NextResponse.json(
        { error: 'Facebook integration not found' },
        { status: 404 }
      );
    }

    if (!integration.commerceAccountId) {
      return NextResponse.json(
        { error: 'Commerce Account not configured' },
        { status: 400 }
      );
    }

    const orderManager = createOrderManager({
      accessToken: integration.accessToken,
      appSecret: integration.appSecret,
      commerceAccountId: integration.commerceAccountId,
    });

    // Get single order or list
    if (orderId) {
      const order = await orderManager.getOrder(orderId);
      return NextResponse.json({ success: true, order });
    }

    const orders = await orderManager.listOrders(state, { limit, after });
    return NextResponse.json({ success: true, ...orders });
  } catch (error) {
    console.error('Meta orders GET error:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to fetch orders',
      },
      { status: 500 }
    );
  }
}

// =============================================================================
// POST - Order actions (acknowledge, ship, cancel, refund)
// =============================================================================

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { action, orderId, ...params } = body;

    if (!action || !orderId) {
      return NextResponse.json(
        { error: 'Missing required fields: action, orderId' },
        { status: 400 }
      );
    }

    // Get user's store with Facebook integration
    const membership = await prisma.membership.findFirst({
      where: {
        userId: session.user.id,
        OR: [{ role: 'OWNER' }, { role: 'ADMIN' }, { role: 'STORE_ADMIN' }],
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

    const store = membership?.organization?.store;
    const integration = store?.facebookIntegration;

    if (!integration) {
      return NextResponse.json(
        { error: 'Facebook integration not found' },
        { status: 404 }
      );
    }

    if (!integration.commerceAccountId) {
      return NextResponse.json(
        { error: 'Commerce Account not configured' },
        { status: 400 }
      );
    }

    const orderManager = createOrderManager({
      accessToken: integration.accessToken,
      appSecret: integration.appSecret,
      commerceAccountId: integration.commerceAccountId,
    });

    let result;

    switch (action) {
      case 'acknowledge': {
        const { merchantOrderRef } = params;
        if (!merchantOrderRef) {
          return NextResponse.json(
            { error: 'merchantOrderRef is required' },
            { status: 400 }
          );
        }
        result = await orderManager.acknowledgeOrder(orderId, merchantOrderRef);

        // Update local FacebookOrder if exists
        await prisma.facebookOrder.updateMany({
          where: { facebookOrderId: orderId },
          data: {
            orderStatus: 'IN_PROGRESS',
            importStatus: 'imported',
          },
        });
        break;
      }

      case 'ship': {
        const { items, carrier, trackingNumber, shippingMethod } = params;
        if (!items || !carrier || !trackingNumber) {
          return NextResponse.json(
            { error: 'items, carrier, and trackingNumber are required' },
            { status: 400 }
          );
        }
        result = await orderManager.shipOrder(orderId, items, {
          carrier: carrier as ShippingCarrier,
          tracking_number: trackingNumber,
          shipping_method_name: shippingMethod,
        });

        // Update local FacebookOrder
        await prisma.facebookOrder.updateMany({
          where: { facebookOrderId: orderId },
          data: {
            orderStatus: 'COMPLETED',
            shippingTrackingNumber: trackingNumber,
            shippingCarrier: carrier,
          },
        });
        break;
      }

      case 'cancel': {
        const { reasonCode, reasonDescription } = params;
        if (!reasonCode) {
          return NextResponse.json(
            { error: 'reasonCode is required' },
            { status: 400 }
          );
        }
        result = await orderManager.cancelOrder(
          orderId,
          reasonCode as CancelReasonCode,
          reasonDescription
        );

        // Update local FacebookOrder
        await prisma.facebookOrder.updateMany({
          where: { facebookOrderId: orderId },
          data: { orderStatus: 'CANCELLED' },
        });
        break;
      }

      case 'refund': {
        const { items: refundItems, shippingRefund } = params;
        if (!refundItems || !Array.isArray(refundItems)) {
          return NextResponse.json(
            { error: 'items array is required for refund' },
            { status: 400 }
          );
        }
        result = await orderManager.refundOrder(
          orderId,
          refundItems.map((item: { retailerId: string; quantity: number; reason: RefundReasonCode; description?: string }) => ({
            retailer_id: item.retailerId,
            quantity: item.quantity,
            refund_reason: item.reason,
            reason_description: item.description,
          })),
          shippingRefund
        );
        break;
      }

      default:
        return NextResponse.json(
          { error: `Unknown action: ${action}` },
          { status: 400 }
        );
    }

    return NextResponse.json({ success: true, result });
  } catch (error) {
    console.error('Meta orders POST error:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Order action failed',
      },
      { status: 500 }
    );
  }
}
