// src/app/api/shipping/pathao/create/route.ts
// Create Pathao consignment for an order

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getPathaoService } from '@/lib/services/pathao.service';
import { ShippingStatus } from '@prisma/client';

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { orderId } = body;

    if (!orderId) {
      return NextResponse.json({ error: 'Order ID required' }, { status: 400 });
    }

    // Fetch order with full details
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: {
          include: {
            product: true,
            variant: true,
          },
        },
        store: {
          select: {
            id: true,
            organizationId: true,
            pathaoStoreId: true,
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
      return NextResponse.json({ error: 'Access denied to this order' }, { status: 403 });
    }

    // Check if order already has a tracking number
    if (order.trackingNumber) {
      return NextResponse.json(
        { error: 'Order already has a tracking number' },
        { status: 400 }
      );
    }

    // Check if order has shipping address
    if (!order.shippingAddress) {
      return NextResponse.json(
        { error: 'Order does not have a shipping address' },
        { status: 400 }
      );
    }

    // Parse shipping address
    let address: Record<string, unknown>;
    try {
      address = typeof order.shippingAddress === 'string' 
        ? JSON.parse(order.shippingAddress) 
        : order.shippingAddress as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        { error: 'Invalid shipping address format' },
        { status: 400 }
      );
    }

    // Validate required Pathao address fields with type guards
    const getAddressField = (field: string): unknown => address[field];
    
    if (!getAddressField('pathao_city_id') || !getAddressField('pathao_zone_id') || !getAddressField('pathao_area_id')) {
      return NextResponse.json(
        { error: 'Shipping address missing Pathao zone information. Please update the address with city, zone, and area IDs.' },
        { status: 400 }
      );
    }

    if (!order.store.pathaoStoreId) {
      return NextResponse.json(
        { error: 'Pathao pickup store not configured' },
        { status: 400 }
      );
    }

    // Calculate total weight (assume 0.5kg per item if not specified)
    const totalWeight = order.items.reduce((total, item) => {
      const weight = item.product?.weight || item.variant?.weight || 0.5;
      return total + (weight * item.quantity);
    }, 0);

    // Helper to safely get address string fields
    const getString = (field: string): string => String(getAddressField(field) || '');
    const getName = (): string => {
      const name = getString('name');
      if (name) return name;
      const firstName = getString('firstName');
      const lastName = getString('lastName');
      if (firstName || lastName) return `${firstName} ${lastName}`.trim();
      return order.customerName || 'Customer';
    };
    
    // Create order via Pathao API
    const pathaoService = await getPathaoService(order.store.organizationId);
    const consignment = await pathaoService.createOrder({
      merchant_order_id: order.orderNumber,
      recipient_name: getName(),
      recipient_phone: getString('phone') || order.customerPhone || '',
      recipient_address: `${getString('address') || getString('line1')}, ${getString('line2')}, ${getString('city')}`.replace(/,\s*,/g, ',').trim(),
      recipient_city: Number(getAddressField('pathao_city_id')),
      recipient_zone: Number(getAddressField('pathao_zone_id')),
      recipient_area: Number(getAddressField('pathao_area_id')),
      delivery_type: 48, // Normal delivery
      item_type: 2, // Parcel
      item_quantity: order.items.reduce((sum, item) => sum + item.quantity, 0),
      item_weight: Math.max(totalWeight, 0.5), // Minimum 0.5 kg per Pathao requirements
      amount_to_collect: order.paymentMethod === 'CASH_ON_DELIVERY' ? order.totalAmount : 0,
      item_description: order.items
        .map((item) => `${item.productName}${item.variantName ? ` (${item.variantName})` : ''}`)
        .join(', ')
        .substring(0, 200), // Limit description length
    });

    // Update order with tracking information
    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: {
        trackingNumber: consignment.consignment_id,
        trackingUrl: `https://merchant.pathao.com/tracking?consignment_id=${consignment.consignment_id}`,
        shippingMethod: 'Pathao',
        shippingStatus: ShippingStatus.PROCESSING,
        shippedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      consignment_id: consignment.consignment_id,
      tracking_url: `https://merchant.pathao.com/tracking?consignment_id=${consignment.consignment_id}`,
      order_status: consignment.order_status,
      delivery_fee: consignment.delivery_fee,
      order: {
        id: updatedOrder.id,
        orderNumber: updatedOrder.orderNumber,
        trackingNumber: updatedOrder.trackingNumber,
        trackingUrl: updatedOrder.trackingUrl,
      },
    });
  } catch (error: unknown) {
    console.error('Pathao consignment creation error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to create consignment' },
      { status: 500 }
    );
  }
}
