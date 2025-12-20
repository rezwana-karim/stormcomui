/**
 * SSLCommerz Fail Webhook Handler
 * Handles failed payment callbacks from SSLCommerz
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const data: Record<string, string> = {};
    
    formData.forEach((value, key) => {
      data[key] = String(value);
    });

    console.log('SSLCommerz Fail Callback:', {
      status: data.status,
      tran_id: data.tran_id,
      error: data.error,
    });

    const orderId = data.value_a;
    const storeId = data.value_c;

    // Update payment attempt
    const paymentAttempt = await prisma.paymentAttempt.findFirst({
      where: {
        orderId: orderId,
        sslcommerzTransactionId: data.tran_id,
      },
    });

    if (paymentAttempt) {
      const metadataStr = paymentAttempt.metadata || '{}';
      const existingMetadata = typeof metadataStr === 'string' ? JSON.parse(metadataStr) : {};

      await prisma.paymentAttempt.update({
        where: { id: paymentAttempt.id },
        data: {
          status: 'FAILED',
          errorMessage: data.error || data.failedreason || 'Payment failed',
          metadata: JSON.stringify({
            ...existingMetadata,
            failureData: data,
          }),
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

    // Find store for redirect URL
    let redirectUrl = `${process.env.NEXT_PUBLIC_APP_URL}/checkout/failure`;
    
    if (storeId) {
      const store = await prisma.store.findUnique({
        where: { id: storeId },
        select: { slug: true },
      });
      
      if (store) {
        redirectUrl = `${process.env.NEXT_PUBLIC_APP_URL}/store/${store.slug}/checkout/failure`;
      }
    }

    // Redirect to store-specific failure page
    const errorMessage = data.error || data.failedreason || 'Payment failed';
    return NextResponse.redirect(
      `${redirectUrl}?orderId=${orderId}&tran_id=${data.tran_id || ''}&error=${encodeURIComponent(errorMessage)}`
    );

  } catch (error) {
    console.error('SSLCommerz fail webhook error:', error);
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL}/checkout/failure?error=processing_error`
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
