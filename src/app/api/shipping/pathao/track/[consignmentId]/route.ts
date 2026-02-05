// src/app/api/shipping/pathao/track/[consignmentId]/route.ts
// Track Pathao consignment

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getPathaoService } from '@/lib/services/pathao.service';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ consignmentId: string }> }
) {
  try {
    const params = await context.params;
    const { consignmentId } = params;

    if (!consignmentId) {
      return NextResponse.json({ error: 'Consignment ID required' }, { status: 400 });
    }

    // Find order by tracking number
    const order = await prisma.order.findFirst({
      where: { trackingNumber: consignmentId },
      include: {
        store: {
          select: {
            id: true,
            organizationId: true,
            name: true,
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Track consignment using trackOrder method
    const pathaoService = await getPathaoService(order.store.organizationId);
    const tracking = await pathaoService.trackOrder(consignmentId);

    return NextResponse.json({
      success: true,
      consignment_id: consignmentId,
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        shippingStatus: order.shippingStatus,
      },
      tracking: {
        status: tracking.order_status,
        statusSlug: tracking.order_status_slug,
        recipientName: tracking.recipient_name,
        recipientPhone: tracking.recipient_phone,
        recipientAddress: tracking.recipient_address,
        amountToCollect: tracking.amount_to_collect,
        deliveryFee: tracking.delivery_fee,
        createdAt: tracking.created_at,
        updatedAt: tracking.updated_at,
        pickedAt: tracking.picked_at,
        deliveredAt: tracking.delivered_at,
      },
    });
  } catch (error: unknown) {
    console.error('Track consignment error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to track consignment' },
      { status: 500 }
    );
  }
}
