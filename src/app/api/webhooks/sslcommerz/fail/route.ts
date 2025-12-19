/**
 * SSLCommerz Fail Webhook Handler
 * Handles failed payment callbacks from SSLCommerz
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

    console.log('SSLCommerz Fail Callback:', {
      status: data.status,
      tran_id: data.tran_id,
      error: data.error,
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
          errorMessage: data.error || data.failedreason || 'Payment failed',
          metadata: {
            ...existingMetadata,
            failureData: data,
          } as any,
        },
      });

      // Update order status
      await prisma.order.update({
        where: { id: orderId },
        data: {
          paymentStatus: 'FAILED',
        },
      });
    }

    // Redirect to failure page
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL}/checkout/failure?orderId=${orderId}&reason=payment_failed&message=${encodeURIComponent(data.error || 'Payment failed')}`
    );

  } catch (error) {
    console.error('SSLCommerz fail webhook error:', error);
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL}/checkout/failure?reason=processing_error`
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
