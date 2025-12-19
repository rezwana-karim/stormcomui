/**
 * SSLCommerz Cancel Webhook Handler
 * Handles cancelled payment callbacks from SSLCommerz
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const data: any = {};
    
    formData.forEach((value, key) => {
      data[key] = value;
    });

    console.log('SSLCommerz Cancel Callback:', {
      status: data.status,
      tran_id: data.tran_id,
    });

    const orderId = data.value_a;

    // Update payment attempt
    const paymentAttempt = await prisma.paymentAttempt.findFirst({
      where: {
        orderId: orderId,
        sslcommerzTransactionId: data.tran_id,
      },
    });

    if (paymentAttempt) {
      const existingMetadata = (paymentAttempt.metadata as Record<string, any>) || {};

      await prisma.paymentAttempt.update({
        where: { id: paymentAttempt.id },
        data: {
          status: 'FAILED',
          errorMessage: 'Payment cancelled by user',
          metadata: {
            ...existingMetadata,
            cancelledData: data,
          } as any,
        },
      });

      // Update order status
      await prisma.order.update({
        where: { id: orderId },
        data: {
          paymentStatus: 'PENDING',
        },
      });
    }

    // Redirect to checkout page with cancellation message
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL}/checkout?orderId=${orderId}&message=payment_cancelled`
    );

  } catch (error) {
    console.error('SSLCommerz cancel webhook error:', error);
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL}/checkout?error=processing_error`
    );
  }
}

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const data: any = {};
  
  searchParams.forEach((value, key) => {
    data[key] = value;
  });

  return POST(req);
}
