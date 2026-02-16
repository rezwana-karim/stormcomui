// src/app/api/shipping/pathao/create/route.ts
// Create Pathao consignment for an order

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getPathaoServiceByStoreId } from '@/lib/services/pathao.service';
import { ShippingStatus } from '@prisma/client';

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { 
      orderId, 
      // Allow admin to provide Pathao location IDs directly (optional)
      recipientCityId, 
      recipientZoneId, 
      recipientAreaId,
      cityName,
      zoneName,
      areaName,
    } = body;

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
        customer: {
          select: {
            firstName: true,
            lastName: true,
            phone: true,
            email: true,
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
    
    // Use request body values if provided, otherwise fallback to stored address
    const pathaoCityId = recipientCityId ?? getAddressField('pathao_city_id');
    const pathaoZoneId = recipientZoneId ?? getAddressField('pathao_zone_id');
    const pathaoAreaId = recipientAreaId ?? getAddressField('pathao_area_id');
    
    // City and Zone are required; Area is optional for Pathao
    if (!pathaoCityId || !pathaoZoneId) {
      return NextResponse.json(
        { error: 'Shipping address missing Pathao zone information. Please select city and zone.' },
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
      // First check shipping address for name
      const name = getString('name');
      if (name) return name;
      const firstName = getString('firstName');
      const lastName = getString('lastName');
      if (firstName || lastName) return `${firstName} ${lastName}`.trim();
      // Fallback to customer data if available
      if (order.customer?.firstName || order.customer?.lastName) {
        return `${order.customer.firstName || ''} ${order.customer.lastName || ''}`.trim();
      }
      return order.customerName || 'Customer';
    };
    
    // Get phone number - try multiple sources and normalize for Pathao
    const getPhone = (): string => {
      // First check shipping address
      let phone = getString('phone');
      if (!phone && order.customerPhone) phone = order.customerPhone;
      if (!phone && order.customer?.phone) phone = order.customer.phone;
      
      // Normalize phone for Pathao (Bangladesh format: 11 digits starting with 01)
      if (phone) {
        // Remove all non-digit characters
        phone = phone.replace(/\D/g, '');
        // If starts with country code 880, remove it
        if (phone.startsWith('880')) {
          phone = '0' + phone.slice(3);
        }
        // If doesn't start with 0, add it
        if (!phone.startsWith('0')) {
          phone = '0' + phone;
        }
      }
      return phone || '';
    };
    
    // Create order via Pathao API using the specific store's configuration
    const pathaoService = await getPathaoServiceByStoreId(order.storeId);
    
    // Calculate COD amount (convert Decimal to number if needed)
    const totalAmount = typeof order.totalAmount === 'object' && 'toNumber' in order.totalAmount
      ? (order.totalAmount as { toNumber: () => number }).toNumber()
      : Number(order.totalAmount);
    const codAmount = order.paymentMethod === 'CASH_ON_DELIVERY' ? totalAmount : 0;
    
    // Log the order data being sent to Pathao for debugging
    const orderPayload = {
      merchant_order_id: order.orderNumber,
      recipient_name: getName(),
      recipient_phone: getPhone(),
      recipient_address: `${getString('address') || getString('line1')}, ${getString('line2')}, ${getString('city')}`.replace(/,\s*,/g, ',').replace(/^,\s*|,\s*$/g, '').trim() || 'N/A',
      recipient_city: Number(pathaoCityId),
      recipient_zone: Number(pathaoZoneId),
      recipient_area: pathaoAreaId ? Number(pathaoAreaId) : undefined,
      delivery_type: 48 as const, // Normal delivery
      item_type: 2 as const, // Parcel
      item_quantity: order.items.reduce((sum, item) => sum + item.quantity, 0),
      item_weight: Math.max(totalWeight, 0.5), // Minimum 0.5 kg per Pathao requirements
      amount_to_collect: Math.round(codAmount), // Must be integer per Pathao API
      item_description: order.items
        .map((item) => `${item.productName}${item.variantName ? ` (${item.variantName})` : ''}`)
        .join(', ')
        .substring(0, 200), // Limit description length
    };
    
    console.log('[Pathao Create] Order payload:', JSON.stringify(orderPayload, null, 2));
    console.log('[Pathao Create] COD calculation - Total:', totalAmount, 'PaymentMethod:', order.paymentMethod, 'COD:', codAmount);
    
    const consignment = await pathaoService.createOrder(orderPayload);
    
    console.log('[Pathao Create] Response:', JSON.stringify(consignment, null, 2));
    
    // Verify the order was actually created by fetching it back
    try {
      const verifyOrder = await pathaoService.getOrderInfo(consignment.consignment_id);
      console.log('[Pathao Create] Verification - Order exists:', JSON.stringify(verifyOrder, null, 2));
    } catch (verifyError) {
      console.error('[Pathao Create] WARNING: Order verification failed!', verifyError);
      // Don't fail the request, just log the warning
    }

    // Update the shipping address with Pathao IDs if they were provided in the request
    const updatedAddress = {
      ...address,
      pathao_city_id: Number(pathaoCityId),
      pathao_zone_id: Number(pathaoZoneId),
      ...(pathaoAreaId && { pathao_area_id: Number(pathaoAreaId) }),
      ...(cityName && { pathao_city_name: cityName }),
      ...(zoneName && { pathao_zone_name: zoneName }),
      ...(areaName && { pathao_area_name: areaName }),
    };

    // Update order with tracking information and updated shipping address
    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: {
        trackingNumber: consignment.consignment_id,
        pathaoConsignmentId: consignment.consignment_id, // Also store in dedicated field
        trackingUrl: `https://merchant.pathao.com/tracking?consignment_id=${consignment.consignment_id}`,
        shippingMethod: 'Pathao',
        shippingStatus: ShippingStatus.PROCESSING,
        shippedAt: new Date(),
        shippingAddress: JSON.stringify(updatedAddress), // Stringify since it's a String column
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

