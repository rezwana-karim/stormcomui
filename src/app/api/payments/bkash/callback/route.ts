/**
 * GET /api/payments/bkash/callback
 * 
 * Handle bKash payment callback after customer completes/cancels payment
 * 
 * Query parameters:
 * - paymentID: bKash payment ID
 * - status: success | failure | cancel
 */

import { NextRequest, NextResponse } from 'next/server';
import { getBkashService } from '@/lib/services/bkash.service';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const paymentID = searchParams.get('paymentID');
  const status = searchParams.get('status');

  if (!paymentID) {
    return NextResponse.redirect(`${process.env.NEXTAUTH_URL}/checkout?error=missing_payment_id`);
  }

  try {
    const bkashService = getBkashService();

    if (status === 'success') {
      // Execute payment to complete transaction
      const result = await bkashService.executePayment(paymentID);

      if (result.transactionStatus === 'Completed') {
        // Fetch existing order to preserve adminNote
        const existingOrder = await prisma.order.findUnique({
          where: { id: result.merchantInvoiceNumber },
          select: { adminNote: true }
        });

        // Update order status to PROCESSING (payment confirmed)
        await prisma.order.update({
          where: { id: result.merchantInvoiceNumber },
          data: { 
            status: 'PROCESSING',
            paymentStatus: 'PAID',
            // Store bKash transaction ID for reconciliation
            adminNote: existingOrder?.adminNote 
              ? `${existingOrder.adminNote}\nbKash TrxID: ${result.trxID}`
              : `bKash TrxID: ${result.trxID}`,
          },
        });

        return NextResponse.redirect(
          `${process.env.NEXTAUTH_URL}/orders/${result.merchantInvoiceNumber}?payment=success&provider=bkash&trxID=${result.trxID}`
        );
      } else {
        // Payment failed during execution
        await prisma.order.update({
          where: { id: result.merchantInvoiceNumber },
          data: { 
            paymentStatus: 'FAILED',
            adminNote: `bKash payment failed: ${result.statusMessage}`,
          },
        });

        return NextResponse.redirect(
          `${process.env.NEXTAUTH_URL}/checkout?error=payment_failed&message=${encodeURIComponent(result.statusMessage)}`
        );
      }
    } else if (status === 'failure') {
      // Payment failed before execution
      // Try to get order ID from paymentID
      const queryResult = await bkashService.queryPayment(paymentID);
      
      if (queryResult.merchantInvoiceNumber) {
        await prisma.order.update({
          where: { id: queryResult.merchantInvoiceNumber },
          data: { 
            paymentStatus: 'FAILED',
            adminNote: `bKash payment failed: ${queryResult.statusMessage}`,
          },
        });
      }

      return NextResponse.redirect(
        `${process.env.NEXTAUTH_URL}/checkout?error=payment_failed&message=${encodeURIComponent(queryResult.statusMessage || 'Payment failed')}`
      );
    } else if (status === 'cancel') {
      // User cancelled payment
      const queryResult = await bkashService.queryPayment(paymentID);
      
      if (queryResult.merchantInvoiceNumber) {
        await prisma.order.update({
          where: { id: queryResult.merchantInvoiceNumber },
          data: { 
            paymentStatus: 'FAILED',
            adminNote: 'bKash payment cancelled by user',
          },
        });
      }

      return NextResponse.redirect(`${process.env.NEXTAUTH_URL}/checkout?error=payment_cancelled`);
    }

    return NextResponse.redirect(`${process.env.NEXTAUTH_URL}/checkout?error=unknown_status`);
  } catch (error: unknown) {
    console.error('bKash callback error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Callback processing failed';
    
    return NextResponse.redirect(
      `${process.env.NEXTAUTH_URL}/checkout?error=callback_failed&message=${encodeURIComponent(errorMessage)}`
    );
  }
}
