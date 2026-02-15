/**
 * Payment Verification API
 * Polls SSLCommerz to verify payment status when callbacks fail (e.g., localhost testing)
 * 
 * This is essential for local development where SSLCommerz callbacks can't reach localhost
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { SSLCommerzService } from '@/lib/payments/providers/sslcommerz.service';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string; orderId: string }> }
) {
  try {
    const { slug, orderId } = await context.params;

    // Get the order with its payment attempts
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        store: { slug },
      },
      include: {
        paymentAttempts: {
          where: {
            gateway: 'SSLCOMMERZ',
          },
          orderBy: {
            createdAt: 'desc',
          },
          take: 1,
        },
        store: {
          select: { slug: true },
        },
      },
    });

    if (!order) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      );
    }

    // If already paid, return success
    if (order.paymentStatus === 'PAID') {
      return NextResponse.json({
        success: true,
        status: 'PAID',
        message: 'Payment already confirmed',
        order: {
          id: order.id,
          orderNumber: order.orderNumber,
          paymentStatus: order.paymentStatus,
          status: order.status,
        },
      });
    }

    const paymentAttempt = order.paymentAttempts[0];
    if (!paymentAttempt) {
      return NextResponse.json(
        { error: 'No payment attempt found for this order' },
        { status: 404 }
      );
    }

    // If payment attempt already succeeded, update order
    if (paymentAttempt.status === 'SUCCEEDED') {
      await prisma.order.update({
        where: { id: orderId },
        data: {
          paymentStatus: 'PAID',
          status: 'PROCESSING',
        },
      });

      return NextResponse.json({
        success: true,
        status: 'PAID',
        message: 'Payment confirmed',
        order: {
          id: order.id,
          orderNumber: order.orderNumber,
          paymentStatus: 'PAID',
          status: 'PROCESSING',
        },
      });
    }

    // Get session key from metadata
    const metadataStr = paymentAttempt.metadata || '{}';
    const metadata = typeof metadataStr === 'string' ? JSON.parse(metadataStr) : metadataStr;
    const sessionKey = metadata.sessionKey;

    if (!sessionKey) {
      console.log('No session key found, cannot verify payment');
      return NextResponse.json({
        success: false,
        status: 'PENDING',
        message: 'Payment session not found. Please wait for confirmation or try again.',
      });
    }

    // Query SSLCommerz for transaction status by session key
    try {
      // Load store-specific SSLCommerz credentials
      const sslService = await SSLCommerzService.createFromOrderId(orderId);
      const queryResult = await sslService.queryTransactionBySessionKey(sessionKey);
      
      console.log('SSLCommerz query result:', queryResult);

      if (queryResult.status === 'VALID' || queryResult.status === 'VALIDATED') {
        // Payment was successful! Update database
        
        // Update payment attempt
        await prisma.paymentAttempt.update({
          where: { id: paymentAttempt.id },
          data: {
            status: 'SUCCEEDED',
            paidAt: new Date(),
            metadata: JSON.stringify({
              ...metadata,
              verifiedByPolling: true,
              queryResult,
            }),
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

        return NextResponse.json({
          success: true,
          status: 'PAID',
          message: 'Payment verified and confirmed',
          order: {
            id: order.id,
            orderNumber: order.orderNumber,
            paymentStatus: 'PAID',
            status: 'PROCESSING',
          },
          transactionDetails: {
            transactionId: queryResult.tran_id,
            bankTransactionId: queryResult.bank_tran_id,
            cardType: queryResult.card_type,
            cardNo: queryResult.card_no,
            amount: queryResult.amount,
          },
        });
      } else if (queryResult.status === 'FAILED') {
        // Payment failed
        await prisma.paymentAttempt.update({
          where: { id: paymentAttempt.id },
          data: {
            status: 'FAILED',
            errorMessage: queryResult.error || 'Payment failed',
          },
        });

        await prisma.order.update({
          where: { id: orderId },
          data: {
            paymentStatus: 'FAILED',
          },
        });

        return NextResponse.json({
          success: false,
          status: 'FAILED',
          message: queryResult.error || 'Payment failed',
        });
      } else {
        // Still pending
        return NextResponse.json({
          success: false,
          status: 'PENDING',
          message: 'Payment is still being processed. Please wait.',
        });
      }
    } catch (queryError) {
      console.error('Error querying SSLCommerz:', queryError);
      
      // Return pending status if query fails
      return NextResponse.json({
        success: false,
        status: 'PENDING',
        message: 'Unable to verify payment status. Please wait for confirmation.',
      });
    }
  } catch (error) {
    console.error('Payment verification error:', error);
    return NextResponse.json(
      { error: 'Failed to verify payment' },
      { status: 500 }
    );
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string; orderId: string }> }
) {
  // Redirect GET to POST for convenience
  return POST(req, context);
}
