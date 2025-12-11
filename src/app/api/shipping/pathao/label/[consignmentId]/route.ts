// src/app/api/shipping/pathao/label/[consignmentId]/route.ts
// Get shipping label PDF for Pathao consignment

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getPathaoService } from '@/lib/services/pathao.service';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ consignmentId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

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
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Verify user has access to this store's organization
    const membership = await prisma.membership.findUnique({
      where: {
        userId_organizationId: {
          userId: session.user.id,
          organizationId: order.store.organizationId,
        },
      },
    });

    // Also check if user is store staff
    const isStoreStaff = await prisma.storeStaff.findUnique({
      where: {
        userId_storeId: {
          userId: session.user.id,
          storeId: order.storeId,
        },
        isActive: true,
      },
    });

    if (!membership && !isStoreStaff) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    // Get shipping label
    const pathaoService = await getPathaoService(order.store.organizationId);
    const labelBuffer = await pathaoService.getShippingLabel(consignmentId);

    // Return PDF - convert Buffer to Uint8Array for NextResponse
    return new NextResponse(new Uint8Array(labelBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="pathao-label-${consignmentId}.pdf"`,
      },
    });
  } catch (error: unknown) {
    console.error('Get shipping label error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to get shipping label' },
      { status: 500 }
    );
  }
}
