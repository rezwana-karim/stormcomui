/**
 * SSLCommerz IPN (Instant Payment Notification) Handler
 * Handles server-to-server payment notifications from SSLCommerz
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

    console.log('SSLCommerz IPN Notification:', {
      status: data.status,
      tran_id: data.tran_id,
      val_id: data.val_id,
    });

    // Verify hash
    const isValid = sslcommerzService.verifyHash(data);
    
    if (!isValid) {
      console.error('SSLCommerz IPN: Invalid hash signature');
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
    }

    // Validate with SSLCommerz
    const validation = await sslcommerzService.validatePayment(data.val_id);

    if (validation.status === 'VALID' || validation.status === 'VALIDATED') {
      const orderId = data.value_a;

      // Update payment attempt
      const paymentAttempt = await prisma.paymentAttempt.findFirst({
        where: {
          orderId: orderId,
          sslcommerzTransactionId: data.tran_id,
        },
      });

      if (paymentAttempt && paymentAttempt.status !== 'SUCCEEDED') {
        const existingMetadata = (paymentAttempt.metadata as Record<string, any>) || {};

        await prisma.paymentAttempt.update({
          where: { id: paymentAttempt.id },
          data: {
            status: 'SUCCEEDED',
            paidAt: new Date(),
            metadata: {
              ...existingMetadata,
              ipn_data: data,
              validation: validation,
            } as any,
          },
        });

        // Update order
        await prisma.order.update({
          where: { id: orderId },
          data: {
            paymentStatus: 'PAID',
            status: 'PROCESSING',
          },
        });

        console.log('IPN: Payment confirmed', {
          orderId,
          transactionId: data.tran_id,
        });
      }

      return NextResponse.json({ status: 'success' });
    } else {
      console.error('IPN: Validation failed', validation);
      return NextResponse.json({ error: 'Validation failed' }, { status: 400 });
    }

  } catch (error) {
    console.error('SSLCommerz IPN error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
