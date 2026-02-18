/**
 * SSLCommerz Cancel Webhook Handler
 * Handles cancelled payment callbacks from SSLCommerz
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

    console.log('SSLCommerz Cancel Callback:', {
      status: data.status,
      tran_id: data.tran_id,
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
          errorMessage: 'Payment cancelled by user',
          metadata: JSON.stringify({
            ...existingMetadata,
            cancelledData: data,
          }),
        },
      });

      // Update order status - keep as PENDING so user can retry
      await prisma.order.update({
        where: { id: orderId },
        data: {
          paymentStatus: 'PENDING',
        },
      });
    }

    // Find store for redirect URL
    let redirectUrl = `${process.env.NEXT_PUBLIC_APP_URL}/store/demo-store/checkout`; // Use demo-store as fallback
    
    if (storeId) {
      const store = await prisma.store.findUnique({
        where: { id: storeId },
        select: { slug: true },
      });
      
      if (store?.slug) {
        redirectUrl = `${process.env.NEXT_PUBLIC_APP_URL}/store/${store.slug}/checkout`;
      }
    }

    // Redirect to store-specific cancel page
    return NextResponse.redirect(
      `${redirectUrl}?orderId=${orderId}`
    );

  } catch (error) {
    console.error('SSLCommerz cancel webhook error:', error);
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL}/store/demo-store/checkout?error=processing_error`
    );
  }
}

export async function GET(req: NextRequest) {
  return POST(req);
}
