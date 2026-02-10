// src/app/api/shipping/pathao/shipments/route.ts
// Get all orders with Pathao shipments for a store

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const storeId = searchParams.get('storeId');
    const type = searchParams.get('type') || 'shipped'; // 'shipped' or 'pending'
    const search = searchParams.get('search');
    const shippingStatus = searchParams.get('shippingStatus');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');

    if (!storeId) {
      return NextResponse.json({ error: 'Store ID required' }, { status: 400 });
    }

    // Verify user has access to this store
    const store = await prisma.Store.findUnique({
      where: { id: storeId },
      select: { organizationId: true },
    });

    if (!store) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 });
    }

    // Check if user is a Super Admin
    const currentUser = await prisma.User.findUnique({
      where: { id: session.user.id },
      select: { isSuperAdmin: true },
    });
    const isSuperAdmin = currentUser?.isSuperAdmin ?? false;

    const membership = await prisma.Membership.findUnique({
      where: {
        userId_organizationId: {
          userId: session.user.id,
          organizationId: store.organizationId,
        },
      },
    });

    // Super admins can access any store; regular users need membership
    if (!isSuperAdmin && !membership) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    // Build where clause
    const where: Prisma.OrderWhereInput = {
      storeId,
    };

    // Filter by type
    if (type === 'pending') {
      where.pathaoConsignmentId = null;
      where.status = { in: ['PAID', 'PROCESSING'] };
    } else {
      where.pathaoConsignmentId = { not: null };
    }

    // Filter by shipping status
    if (shippingStatus && shippingStatus !== 'all') {
      where.shippingStatus = shippingStatus as Prisma.EnumShippingStatusFilter;
    }

    // Search filter
    if (search) {
      where.OR = [
        { orderNumber: { contains: search, mode: 'insensitive' } },
        { customerName: { contains: search, mode: 'insensitive' } },
        { customerPhone: { contains: search, mode: 'insensitive' } },
        { pathaoConsignmentId: { contains: search, mode: 'insensitive' } },
      ];
    }

    // Get orders
    const orders = await prisma.Order.findMany({
      where,
      select: {
        id: true,
        orderNumber: true,
        customerName: true,
        customerPhone: true,
        status: true,
        shippingStatus: true,
        shippingAddress: true,
        totalAmount: true,
        pathaoConsignmentId: true,
        pathaoStatus: true,
        createdAt: true,
        shippedAt: true,
        deliveredAt: true,
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    });

    // Get total count
    const totalCount = await prisma.Order.count({ where });

    // Parse addresses
    const formattedOrders = orders.map((order) => {
      let shippingCity = '';
      let shippingAddressText = '';

      if (order.shippingAddress) {
        try {
          const addr = typeof order.shippingAddress === 'string' 
            ? JSON.parse(order.shippingAddress)
            : order.shippingAddress;
          shippingAddressText = `${addr.address || addr.line1 || ''}, ${addr.city || ''}`.trim();
          shippingCity = addr.city || '';
        } catch {
          shippingAddressText = String(order.shippingAddress);
        }
      }

      return {
        ...order,
        shippingAddress: shippingAddressText,
        shippingCity,
      };
    });

    return NextResponse.json({
      success: true,
      orders: formattedOrders,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit),
      },
    });
  } catch (error) {
    console.error('Get shipments error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to get shipments' },
      { status: 500 }
    );
  }
}

