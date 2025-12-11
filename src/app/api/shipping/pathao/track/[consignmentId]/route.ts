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

    // Track consignment
    const pathaoService = await getPathaoService(order.store.organizationId);
    const tracking = await pathaoService.trackConsignment(consignmentId);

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
        status: tracking.status,
        statusMessage: tracking.statusMessage,
        pickupTime: tracking.pickupTime,
        deliveryTime: tracking.deliveryTime,
        deliveryPerson: tracking.deliveryPerson,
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
