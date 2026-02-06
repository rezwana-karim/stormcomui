// src/app/api/orders/track/route.ts
// API endpoint to search orders by order number or phone number

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// Validation schema
const trackOrderSchema = z.object({
  query: z.string().min(1, 'Search query is required'),
});

/**
 * POST /api/orders/track
 * Search for order by order number or phone number
 * 
 * This is a public endpoint (no authentication required)
 * Returns basic order information for tracking purposes
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { query } = trackOrderSchema.parse(body);

    const trimmedQuery = query.trim();

    // Determine if query looks like a phone number (contains digits and phone-like characters)
    const looksLikePhone = /[\d\s\-+()]/.test(trimmedQuery) && !/^ORD-/i.test(trimmedQuery);

    let order;

    if (looksLikePhone) {
      // Search by phone number - normalize phone for comparison
      // Remove spaces, dashes, parentheses for flexible matching
      const normalizedPhone = trimmedQuery.replace(/[\s\-()]/g, '');

      order = await prisma.order.findFirst({
        where: {
          OR: [
            { customerPhone: { contains: normalizedPhone } },
            { customerPhone: { contains: trimmedQuery } },
          ],
          deletedAt: null,
        },
        orderBy: { createdAt: 'desc' }, // Get most recent order
        select: {
          id: true,
          orderNumber: true,
          status: true,
          shippingStatus: true,
          totalAmount: true,
          createdAt: true,
          trackingNumber: true,
          pathaoConsignmentId: true,
          customerName: true,
          customerPhone: true,
          store: {
            select: {
              name: true,
              slug: true,
            },
          },
        },
      });
    } else {
      // Search by order number - case insensitive
      order = await prisma.order.findFirst({
        where: {
          orderNumber: {
            equals: trimmedQuery,
            mode: 'insensitive',
          },
          deletedAt: null,
        },
        select: {
          id: true,
          orderNumber: true,
          status: true,
          shippingStatus: true,
          totalAmount: true,
          createdAt: true,
          trackingNumber: true,
          pathaoConsignmentId: true,
          customerName: true,
          customerPhone: true,
          store: {
            select: {
              name: true,
              slug: true,
            },
          },
        },
      });
    }

    if (!order) {
      return NextResponse.json(
        { 
          error: 'Order not found',
          message: looksLikePhone 
            ? 'No order found with this phone number. Please check and try again.'
            : 'No order found with this order number. Please check and try again.',
        },
        { status: 404 }
      );
    }

    // Return order ID for redirect to tracking page
    return NextResponse.json({
      orderId: order.id,
      orderNumber: order.orderNumber,
      storeName: order.store.name,
      storeSlug: order.store.slug,
    });
  } catch (error) {
    console.error('Order track API error:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to search for order' },
      { status: 500 }
    );
  }
}
