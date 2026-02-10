// src/app/api/shipping/pathao/label/[consignmentId]/route.ts
// Redirect to Pathao merchant portal for label printing

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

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

    // Check if user is a Super Admin
    const currentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { isSuperAdmin: true },
    });
    const isSuperAdmin = currentUser?.isSuperAdmin ?? false;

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

    // Super admins can access any order; regular users need membership or store staff role
    if (!isSuperAdmin && !membership && !isStoreStaff) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    // Pathao doesn't provide direct label download via API
    // Redirect to merchant portal for label printing
    const labelUrl = `https://merchant.pathao.com/print-label/${consignmentId}`;
    
    return NextResponse.json({
      success: true,
      labelUrl,
      message: 'Please open this URL in a browser to print the shipping label',
    });
  } catch (error: unknown) {
    console.error('Get shipping label error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to get shipping label' },
      { status: 500 }
    );
  }
}
