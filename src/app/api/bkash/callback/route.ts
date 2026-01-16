// src/app/api/bkash/callback/route.ts
// bKash Callback Handler - Receives callback after customer payment
// GET /api/bkash/callback

import { NextRequest, NextResponse } from 'next/server';
import { bkashService } from '@/lib/services/bkash.service';

/**
 * Handle bKash callback after payment
 * bKash redirects customer here with paymentID and status
 * 
 * Query params:
 * - paymentID: bKash payment ID
 * - status: 'success' | 'failure' | 'cancel'
 * - signature: Optional verification signature
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  
  const paymentID = searchParams.get('paymentID');
  const status = searchParams.get('status') as 'success' | 'failure' | 'cancel';
  const signature = searchParams.get('signature');

  console.log('[bKash Callback] Received:', { paymentID, status, signature });

  // Validate required params
  if (!paymentID || !status) {
    return NextResponse.redirect(
      new URL(`/checkout/result?error=missing_params`, request.url)
    );
  }

  // Validate status value
  if (!['success', 'failure', 'cancel'].includes(status)) {
    return NextResponse.redirect(
      new URL(`/checkout/result?error=invalid_status`, request.url)
    );
  }

  try {
    const result = await bkashService.handleCallback({
      paymentID,
      status,
      signature: signature || undefined,
    });

    if (result.success) {
      // Payment successful - redirect to success page
      const successUrl = new URL('/checkout/result', request.url);
      successUrl.searchParams.set('status', 'success');
      successUrl.searchParams.set('paymentID', paymentID);
      if (result.orderId) {
        successUrl.searchParams.set('orderId', result.orderId);
      }
      if (result.paymentData && 'trxID' in result.paymentData && result.paymentData.trxID) {
        successUrl.searchParams.set('trxID', result.paymentData.trxID);
      }
      
      return NextResponse.redirect(successUrl);
    } else {
      // Payment failed or cancelled
      const failureUrl = new URL('/checkout/result', request.url);
      failureUrl.searchParams.set('status', status === 'cancel' ? 'cancelled' : 'failed');
      failureUrl.searchParams.set('paymentID', paymentID);
      if (result.orderId) {
        failureUrl.searchParams.set('orderId', result.orderId);
      }
      if (result.error) {
        failureUrl.searchParams.set('error', result.error);
      }
      
      return NextResponse.redirect(failureUrl);
    }
  } catch (error) {
    console.error('[bKash Callback] Error:', error);
    
    const errorUrl = new URL('/checkout/result', request.url);
    errorUrl.searchParams.set('status', 'error');
    errorUrl.searchParams.set('paymentID', paymentID);
    errorUrl.searchParams.set('error', error instanceof Error ? error.message : 'Unknown error');
    
    return NextResponse.redirect(errorUrl);
  }
}

/**
 * POST handler for webhook notifications from bKash (IPN)
 * bKash sends real-time payment notifications here
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    console.log('[bKash Webhook] Received:', JSON.stringify(body, null, 2));

    // Handle SNS subscription confirmation
    if (body.Type === 'SubscriptionConfirmation') {
      // Confirm subscription by calling the SubscribeURL
      if (body.SubscribeURL) {
        await fetch(body.SubscribeURL);
        console.log('[bKash Webhook] Subscription confirmed');
      }
      return NextResponse.json({ success: true, message: 'Subscription confirmed' });
    }

    // Handle payment notification
    if (body.Type === 'Notification' && body.Message) {
      let message;
      try {
        message = typeof body.Message === 'string' ? JSON.parse(body.Message) : body.Message;
      } catch {
        message = body.Message;
      }

      console.log('[bKash Webhook] Payment notification:', message);

      // Process the payment notification
      // The webhook contains: trxID, transactionStatus, amount, currency, merchantInvoiceNumber
      if (message.trxID && message.transactionStatus === 'Completed') {
        // Find and update the order based on trxID or merchantInvoiceNumber
        // This is a backup verification mechanism
        console.log('[bKash Webhook] Payment confirmed:', message.trxID);
      }

      return NextResponse.json({ success: true, message: 'Notification processed' });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[bKash Webhook] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Webhook processing failed' },
      { status: 500 }
    );
  }
}
