// src/app/api/orders/route.ts
// Orders API Routes - List and Create orders

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { checkPermission } from '@/lib/auth-helpers';
import { OrderService } from '@/lib/services/order.service';
import { OrderProcessingService } from '@/lib/services/order-processing.service';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { OrderStatus } from '@prisma/client';

// Validation schema for query parameters
const querySchema = z.object({
  storeId: z.string().cuid(),
  page: z.coerce.number().int().positive().default(1),
  perPage: z.coerce.number().int().positive().max(100).default(20),
  status: z.nativeEnum(OrderStatus).optional(),
  search: z.string().max(200).optional(),
  dateFrom: z.string().datetime().optional(),
  dateTo: z.string().datetime().optional(),
  sortBy: z.enum(['createdAt', 'totalAmount', 'orderNumber']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

// Validation schema for order creation
const createOrderSchema = z.object({
  customerEmail: z.string().email(),
  customerName: z.string().min(1),
  customerPhone: z.string().regex(/^\+?[0-9]{10,15}$/, 'Invalid phone number format'),
  shippingAddress: z.string().min(5),
  billingAddress: z.string().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().cuid(),
        variantId: z.string().cuid().optional(),
        quantity: z.number().int().positive(),
      })
    )
    .min(1),
  paymentMethod: z.enum(['STRIPE', 'BKASH', 'CASH_ON_DELIVERY', 'CREDIT_CARD']),
  shippingMethod: z.string().optional(),
  notes: z.string().optional(),
});

// GET /api/orders - List orders
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Parse and validate query parameters
    const { searchParams } = new URL(request.url);
    const params = querySchema.parse(Object.fromEntries(searchParams));

    // Enforce store-scoped access to prevent cross-tenant data exposure
    const isSuperAdmin = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { isSuperAdmin: true },
    });

    if (!isSuperAdmin?.isSuperAdmin) {
      const storeAccess = await prisma.store.findFirst({
        where: {
          id: params.storeId,
          OR: [
            { organization: { memberships: { some: { userId: session.user.id } } } },
            { staff: { some: { userId: session.user.id, isActive: true } } },
          ],
        },
        select: { id: true },
      });

      if (!storeAccess) {
        return NextResponse.json(
          { error: 'Access denied. You do not have access to this store.' },
          { status: 403 }
        );
      }
    }

    // Check permission for reading orders
    const hasPermission = await checkPermission('orders:read');
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Access denied. You do not have permission to view orders.' },
        { status: 403 }
      );
    }

    // Convert date strings to Date objects
    const queryParams = {
      storeId: params.storeId,
      page: params.page,
      perPage: params.perPage,
      status: params.status,
      search: params.search,
      dateFrom: params.dateFrom ? new Date(params.dateFrom) : undefined,
      dateTo: params.dateTo ? new Date(params.dateTo) : undefined,
      sortBy: params.sortBy,
      sortOrder: params.sortOrder,
    };

    // Fetch orders
    const orderService = OrderService.getInstance();
    const result = await orderService.listOrders(queryParams);

    // Transform orders to include customer name and email
    const transformedOrders = result.orders.map((order) => ({
      ...order,
      customerName: order.customer
        ? `${order.customer.firstName} ${order.customer.lastName}`.trim()
        : order.customerName || 'Guest',
      customerEmail: order.customer?.email || order.customerEmail || 'N/A',
    }));

    return NextResponse.json({
      orders: transformedOrders,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('GET /api/orders error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to fetch orders' },
      { status: 500 }
    );
  }
}

// POST /api/orders - Create new order
export async function POST(request: NextRequest) {
  try {
    // Check authentication first
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Check permission for creating orders
    const hasPermission = await checkPermission('orders:create');
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Access denied. You do not have permission to create orders.' },
        { status: 403 }
      );
    }

    const storeId = request.headers.get('x-store-id');
    const idempotencyKey = request.headers.get('idempotency-key');

    if (!storeId) {
      return NextResponse.json({ error: 'Store required (x-store-id header)' }, { status: 400 });
    }

    // Verify user has access to this store
    const store = await prisma.store.findFirst({
      where: {
        id: storeId,
        OR: [
          { organization: { memberships: { some: { userId: session.user.id } } } },
          { staff: { some: { userId: session.user.id, isActive: true } } },
        ],
      },
    });

    if (!store) {
      return NextResponse.json(
        { error: 'Access denied. You do not have access to this store.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const data = createOrderSchema.parse(body);

    const service = new OrderProcessingService();
    const order = await service.createOrder(
      data,
      storeId,
      session.user.id,
      idempotencyKey || undefined
    );

    // If payment method is CREDIT_CARD, initiate SSLCommerz payment
    if (data.paymentMethod === 'CREDIT_CARD') {
      console.log('🔍 CREDIT_CARD payment detected, initiating SSLCommerz...');
      console.log('🔍 Order ID:', order.id);
      console.log('🔍 Amount:', order.totalAmount);
      console.log('🔍 Customer:', data.customerEmail, data.customerName);
      console.log('🔍 Store ID:', storeId);
      console.log('🔍 Organization ID:', store.organizationId);
      
      try {
        // Import PaymentOrchestrator dynamically to avoid circular dependencies
        const { PaymentOrchestrator } = await import('@/lib/payments/payment-orchestrator');
        
        console.log('✅ PaymentOrchestrator imported successfully');
        
        // Initiate SSLCommerz payment session
        const paymentResult = await PaymentOrchestrator.createPayment({
          orderId: order.id,
          amount: order.totalAmount,
          currency: 'BDT',
          gateway: 'SSLCOMMERZ',
          method: 'CREDIT_CARD',
          customerEmail: data.customerEmail,
          customerName: data.customerName,
          customerPhone: data.customerPhone,
          organizationId: store.organizationId,
          storeId: storeId,
          metadata: {
            userId: session.user.id,
            orderNumber: order.orderNumber,
          },
        });
        
        console.log('🔍 Payment result:', JSON.stringify(paymentResult, null, 2));

        // Type guard to check if it's an SSLCommerz result
        const isSSLCommerzResult = (result: unknown): result is { gatewayPageURL?: string; sessionKey?: string } => {
          return typeof result === 'object' && result !== null && ('gatewayPageURL' in result || 'sessionKey' in result);
        };

        if (paymentResult.success && isSSLCommerzResult(paymentResult) && paymentResult.gatewayPageURL) {
          console.log('✅ Payment initiated successfully');
          console.log('✅ Gateway URL:', paymentResult.gatewayPageURL);
          
          // Return order with payment URL for redirect
          return NextResponse.json({
            order,
            paymentUrl: paymentResult.gatewayPageURL,
            sessionId: paymentResult.sessionKey || '',
          }, { status: 201 });
        } else {
          // Payment initiation failed - log but still return order
          console.error('❌ SSLCommerz payment initiation failed:', paymentResult.error);
          return NextResponse.json({
            order,
            paymentError: paymentResult.error?.message || 'Payment initiation failed',
          }, { status: 201 });
        }
      } catch (paymentError) {
        console.error('❌ Error initiating SSLCommerz payment:', paymentError);
        // Return order but indicate payment initiation failed
        return NextResponse.json({
          order,
          paymentError: paymentError instanceof Error ? paymentError.message : 'Payment initiation failed',
        }, { status: 201 });
      }
    }

    return NextResponse.json({ order }, { status: 201 });
  } catch (error: unknown) {
    console.error('POST /api/orders error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.issues }, { status: 400 });
    }
    
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    if (errorMessage.includes('Insufficient stock')) {
      return NextResponse.json({ error: errorMessage }, { status: 409 });
    }
    if (errorMessage.includes('Product not found')) {
      return NextResponse.json({ error: errorMessage }, { status: 404 });
    }
    if (errorMessage.includes('does not belong to store')) {
      return NextResponse.json({ error: errorMessage }, { status: 403 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
