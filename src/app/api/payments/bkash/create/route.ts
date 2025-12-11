/**
 * POST /api/payments/bkash/create
 * 
 * Create bKash payment for an order
 * 
 * Requires authentication and validates:
 * - Order exists and belongs to accessible store
 * - Order is in PENDING status
 * - User has permission to process payment
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getBkashService } from '@/lib/services/bkash.service';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const createPaymentSchema = z.object({
  orderId: z.string().cuid(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { orderId } = createPaymentSchema.parse(body);

    // Fetch order with store information
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { 
        store: {
          select: {
            id: true,
            name: true,
          }
        }
      },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Verify order status
    if (order.status !== 'PENDING') {
      return NextResponse.json({ error: 'Order already processed' }, { status: 400 });
    }

    // Verify user has access to the store (multi-tenant check)
    const hasAccess = await prisma.membership.findFirst({
      where: {
        userId: session.user.id,
        organization: {
          store: {
            id: order.storeId
          }
        }
      }
    });

    const isStaff = await prisma.storeStaff.findFirst({
      where: {
        userId: session.user.id,
        storeId: order.storeId,
      }
    });

    if (!hasAccess && !isStaff) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    // Check if bKash is configured
    const bkashService = getBkashService();
    if (!bkashService.isConfigured()) {
      return NextResponse.json(
        { error: 'bKash payment gateway is not configured. Please contact support.' },
        { status: 503 }
      );
    }

    // Create bKash payment
    const amount = order.totalAmount; // Already in BDT
    const callbackUrl = `${process.env.NEXTAUTH_URL}/api/payments/bkash/callback`;
    
    const payment = await bkashService.createPayment({
      orderId: order.id,
      amount,
      storeId: order.storeId,
      callbackUrl,
    });

    // Update order with payment gateway information
    await prisma.order.update({
      where: { id: orderId },
      data: {
        paymentGateway: 'BKASH',
        paymentMethod: 'MOBILE_BANKING',
        paymentStatus: 'PENDING',
      },
    });

    return NextResponse.json({
      success: true,
      paymentID: payment.paymentID,
      bkashURL: payment.bkashURL,
      amount: payment.amount,
      currency: payment.currency,
    });
  } catch (error: unknown) {
    console.error('Create bKash payment error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.issues },
        { status: 400 }
      );
    }

    const errorMessage = error instanceof Error ? error.message : 'Failed to create payment';
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
