/**
 * Customer Order Tracking API
 * GET /api/store/:slug/orders/track?orderNumber=XXX&email=xxx
 * 
 * @description Allows customers to track their order by order number and email
 * @access Public (no auth required, validated by order number + email)
 */

import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';

type RouteContext = {
  params: Promise<{ slug: string }>;
};

const querySchema = z.object({
  orderNumber: z.string().min(1, 'Order number is required'),
  email: z.string().email('Valid email is required'),
});

export async function GET(
  request: Request,
  context: RouteContext
) {
  try {
    const params = await context.params;
    const { slug } = params;
    const { searchParams } = new URL(request.url);

    // Validate query parameters
    const { orderNumber, email } = querySchema.parse({
      orderNumber: searchParams.get('orderNumber'),
      email: searchParams.get('email'),
    });

    // Find the store
    const store = await prisma.Store.findFirst({
      where: { slug },
      select: { id: true, name: true },
    });

    if (!store) {
      return NextResponse.json(
        { error: 'Store not found' },
        { status: 404 }
      );
    }

    // Find the order by order number, store, and customer email
    const order = await prisma.Order.findFirst({
      where: {
        orderNumber,
        storeId: store.id,
        Customer: {
          email: email.toLowerCase(),
        },
        deletedAt: null,
      },
      include: {
        Customer: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
        OrderItem: {
          include: {
            Product: {
              select: {
                id: true,
                name: true,
                thumbnailUrl: true,
              },
            },
            ProductVariant: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json(
        { error: 'Order not found. Please check your order number and email address.' },
        { status: 404 }
      );
    }

    // Return order details (safe subset for customers)
    return NextResponse.json({
      success: true,
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        total: order.totalAmount,
        subtotal: order.subtotal,
        taxAmount: order.taxAmount,
        shippingAmount: order.shippingAmount,
        discountAmount: order.discountAmount,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        shippingMethod: order.shippingMethod,
        trackingNumber: order.trackingNumber,
        shippingAddress: order.shippingAddress,
        billingAddress: order.billingAddress,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
        customer: order.Customer,
        items: order.OrderItem.map((item) => ({
          id: item.id,
          productName: item.productName,
          variantName: item.variantName,
          quantity: item.quantity,
          price: item.price,
          total: item.totalAmount,
          product: item.Product,
          variant: item.ProductVariant,
        })),
      },
    });
  } catch (error) {
    console.error('Order tracking error:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.errors[0].message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to fetch order details' },
      { status: 500 }
    );
  }
}
