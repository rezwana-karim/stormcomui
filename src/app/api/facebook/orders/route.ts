/**
 * Facebook Orders API
 * 
 * GET /api/facebook/orders
 * Returns Facebook orders for the authenticated user's store
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get search params for filtering
    const { searchParams } = new URL(request.url);
    const orderStatus = searchParams.get('status');
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '10');
    const skip = (page - 1) * pageSize;

    // Get user's store
    const membership = await prisma.membership.findFirst({
      where: { userId: session.user.id },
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

    if (!membership?.organization?.store?.facebookIntegration) {
      return NextResponse.json(
        { error: 'Facebook integration not found' },
        { status: 404 }
      );
    }

    const integration = membership.organization.store.facebookIntegration;

    // Build where clause
    const where: Prisma.FacebookOrderWhereInput = {
      integrationId: integration.id,
    };

    if (orderStatus && orderStatus !== 'ALL') {
      where.facebookStatus = orderStatus;
    }

    // Fetch orders with pagination
    const [orders, totalCount] = await Promise.all([
      prisma.facebookOrder.findMany({
        where,
        include: {
          order: {
            select: {
              id: true,
              orderNumber: true,
              status: true,
              totalAmount: true,
            },
          },
        },
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.facebookOrder.count({ where }),
    ]);

    return NextResponse.json({
      orders: orders.map(o => ({
        id: o.id,
        facebookOrderId: o.facebookOrderId,
        merchantOrderId: o.merchantOrderId,
        customerName: o.buyerName,
        buyerName: o.buyerName,
        buyerEmail: o.buyerEmail,
        status: o.facebookStatus,
        facebookStatus: o.facebookStatus,
        paymentStatus: o.paymentStatus,
        totalAmount: o.totalAmount,
        currency: o.currency,
        createdAt: o.createdAt.toISOString(),
        order: o.order,
      })),
      pagination: {
        page,
        pageSize,
        totalCount,
        totalPages: Math.ceil(totalCount / pageSize),
      },
    });
  } catch (error) {
    console.error('Error fetching Facebook orders:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
