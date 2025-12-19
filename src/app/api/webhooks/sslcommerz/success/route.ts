/**
 * SSLCommerz Success Webhook Handler
 * Handles successful payment callbacks from SSLCommerz
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sslcommerzService } from '@/lib/payments/providers/sslcommerz.service';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const data: any = {};
    
    formData.forEach((value, key) => {
      data[key] = value;
    });

    console.log('SSLCommerz Success Callback:', {
      status: data.status,
      tran_id: data.tran_id,
      val_id: data.val_id,
      amount: data.amount,
    });

    // Validate payment with SSLCommerz
    const validation = await sslcommerzService.validatePayment(data.val_id);

    if (validation.status === 'VALID' || validation.status === 'VALIDATED') {
      // Extract order details from value_a, value_b, value_c
      const orderId = data.value_a;
      const organizationId = data.value_b;
      const storeId = data.value_c;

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
            status: 'SUCCEEDED',
            paidAt: new Date(),
            metadata: {
              ...existingMetadata,
              val_id: data.val_id,
              bank_tran_id: data.bank_tran_id,
              card_type: data.card_type,
              card_no: data.card_no,
              card_issuer: data.card_issuer,
              card_brand: data.card_brand,
              validation: validation,
            } as any,
          },
        });

        // Update order status
        await prisma.order.update({
          where: { id: orderId },
          data: {
            paymentStatus: 'PAID',
            status: 'PROCESSING',
          },
        });

        // Calculate platform fee
        const amount = parseFloat(data.amount) * 100; // Convert to cents
        const platformFeePercent = 0.03; // 3%
        const platformFee = Math.round(amount * platformFeePercent);
        const vendorPayout = amount - platformFee;

        // Create platform revenue record
        await prisma.platformRevenue.create({
          data: {
            orderId: orderId,
            organizationId: organizationId,
            amount: platformFee,
            feeType: 'TRANSACTION',
            currency: data.currency,
            status: 'COLLECTED',
            metadata: {
              gateway: 'SSLCOMMERZ',
              transactionId: data.tran_id,
            },
          },
        });

        console.log('Payment processed successfully:', {
          orderId,
          transactionId: data.tran_id,
          amount: data.amount,
          platformFee,
          vendorPayout,
        });

        // Redirect to success page
        return NextResponse.redirect(
          `${process.env.NEXT_PUBLIC_APP_URL}/checkout/success?orderId=${orderId}&tranId=${data.tran_id}`
        );
      }
    }

    // If validation failed, redirect to failure page
    console.error('Payment validation failed:', validation);
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL}/checkout/failure?reason=validation_failed`
    );

  } catch (error) {
    console.error('SSLCommerz success webhook error:', error);
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL}/checkout/failure?reason=processing_error`
    );
  }
}

// Handle GET request (redirect from SSLCommerz)
export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const data: any = {};
  
  searchParams.forEach((value, key) => {
    data[key] = value;
  });

  // Forward to POST handler logic
  return POST(req);
}
