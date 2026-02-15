// src/app/api/orders/[id]/route.ts
// Order Detail API Routes - Get, Update Status

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { checkPermission, hasStoreAccess } from '@/lib/auth-helpers';
import { OrderService } from '@/lib/services/order.service';
import { OrderStatus } from '@prisma/client';
import { createSuccessResponse } from '@/lib/api-middleware';

type RouteContext = {
  params: Promise<{ id: string }>;
};

// GET /api/orders/[id] - Get order by ID
export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const session = await getServerSession(authOptions);
    const params = await context.params;
    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('storeId');
    
    // For authenticated admin users checking order details
    if (session?.user) {
      // Check permission for reading orders
      const hasPermission = await checkPermission('orders:read');
      if (!hasPermission) {
        return NextResponse.json(
          { error: 'Access denied. You do not have permission to view orders.' },
          { status: 403 }
        );
      }

      if (!storeId) {
        return NextResponse.json(
          { error: 'storeId is required' },
          { status: 400 }
        );
      }

      const orderService = OrderService.getInstance();
      const order = await orderService.getOrderById(params.id, storeId);

      if (!order) {
        return NextResponse.json(
          { error: 'Order not found' },
          { status: 404 }
        );
      }

      return NextResponse.json(order);
    }
    
    // For unauthenticated users (checkout success page)
    // Allow fetching order by ID only (no permission check)
    const orderService = OrderService.getInstance();
    // Pass empty string if storeId is null - service method conditionally uses it
    const order = await orderService.getOrderById(params.id, storeId || '');

    if (!order) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      );
    }

    // Transform OrderItem to items for client compatibility
    const transformedOrder = {
      ...order,
      items: order.items?.map((item) => ({
        id: item.id,
        productName: item.productName,
        variantName: item.variantName,
        sku: item.sku,
        price: item.price,
        quantity: item.quantity,
        subtotal: item.subtotal,
        taxAmount: item.taxAmount,
        discountAmount: item.discountAmount,
        totalAmount: item.totalAmount,
        Product: item.product,
        ProductVariant: item.variant,
      })) || [],
    };

    return createSuccessResponse(transformedOrder);
  } catch (error) {
    console.error('GET /api/orders/[id] error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch order' },
      { status: 500 }
    );
  }
}

// PATCH /api/orders/[id] - Update order status
export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const session = await getServerSession(authOptions);
    console.log('[PATCH Order] Session user:', session?.user?.id);

    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const params = await context.params;
    const body = await request.json();
    
    console.log('[PATCH Order] Request body:', JSON.stringify(body, null, 2));
    console.log('[PATCH Order] Order ID:', params.id);
    
    if (!body.storeId) {
      return NextResponse.json(
        { error: 'storeId is required' },
        { status: 400 }
      );
    }

    // newStatus is optional for tracking-only updates
    if (!body.newStatus && !body.trackingNumber && !body.trackingUrl) {
      return NextResponse.json(
        { error: 'Either newStatus, trackingNumber, or trackingUrl must be provided' },
        { status: 400 }
      );
    }

    // Check store access FIRST before checking permissions
    const hasAccess = await hasStoreAccess(body.storeId);
    console.log('[PATCH Order] Has store access:', hasAccess);
    
    if (!hasAccess) {
      return NextResponse.json(
        { error: 'Access denied. You do not have access to this store.' },
        { status: 403 }
      );
    }

    // Check permission for updating orders
    const hasPermission = await checkPermission('orders:update');
    console.log('[PATCH Order] Has permission:', hasPermission);
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Access denied. You do not have permission to update orders.' },
        { status: 403 }
      );
    }

    const orderService = OrderService.getInstance();
    console.log('[PATCH Order] Calling updateOrderStatus with:', {
      orderId: params.id,
      storeId: body.storeId,
      newStatus: body.newStatus,
      trackingNumber: body.trackingNumber,
      trackingUrl: body.trackingUrl,
    });
    
    const order = await orderService.updateOrderStatus({
      orderId: params.id,
      storeId: body.storeId,
      newStatus: body.newStatus as OrderStatus,
      trackingNumber: body.trackingNumber,
      trackingUrl: body.trackingUrl,
      adminNote: body.adminNote,
    });

    // Transform OrderItem to items for client compatibility
    const transformedOrder = {
      ...order,
      items: order.items?.map((item) => ({
        id: item.id,
        productName: item.productName,
        variantName: item.variantName,
        sku: item.sku,
        price: item.price,
        quantity: item.quantity,
        subtotal: item.subtotal,
        taxAmount: item.taxAmount,
        discountAmount: item.discountAmount,
        totalAmount: item.totalAmount,
        Product: item.product,
        ProductVariant: item.variant,
      })) || [],
    };

    console.log('[PATCH Order] Update successful, order ID:', order.id);
    return NextResponse.json(transformedOrder);
  } catch (error) {
    console.error('PATCH /api/orders/[id] error:', error);
    
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to update order' },
      { status: 500 }
    );
  }
}

// DELETE /api/orders/[id] - Delete order (soft delete)
export async function DELETE(
  request: NextRequest,
  context: RouteContext
) {
  try {
    // Check permission for deleting orders
    const hasPermission = await checkPermission('orders:delete');
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Access denied. You do not have permission to delete orders.' },
        { status: 403 }
      );
    }

    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const params = await context.params;
    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('storeId');
    
    if (!storeId) {
      return NextResponse.json(
        { error: 'storeId is required' },
        { status: 400 }
      );
    }

    const orderService = OrderService.getInstance();
    await orderService.deleteOrder(params.id, storeId);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/orders/[id] error:', error);
    
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to delete order' },
      { status: 500 }
    );
  }
}
