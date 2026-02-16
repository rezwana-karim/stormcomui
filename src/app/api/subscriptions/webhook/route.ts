/**
 * POST /api/subscriptions/webhook
 * Handle payment gateway webhooks for subscription payments.
 * 
 * SSLCommerz subscription-specific callbacks are at:
 * - /api/subscriptions/sslcommerz/success (success redirect)
 * - /api/subscriptions/sslcommerz/fail (failure redirect)
 * - /api/subscriptions/sslcommerz/cancel (cancel redirect)
 * - /api/subscriptions/sslcommerz/ipn (server-to-server IPN)
 * 
 * This generic webhook route handles other gateways or direct API calls.
 */

import { NextRequest, NextResponse } from 'next/server';
import { handlePaymentWebhook } from '@/lib/subscription';
import { getPaymentGateway } from '@/lib/subscription/payment-gateway';
import type { SubPaymentStatus } from '@prisma/client';

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    // Default to sslcommerz since it's the only registered gateway
    const gateway = request.nextUrl.searchParams.get('gateway') ?? 'sslcommerz';
    const signature = request.headers.get('stripe-signature') 
      ?? request.headers.get('x-sslcommerz-signature')
      ?? request.headers.get('x-bkash-signature')
      ?? '';

    // Verify webhook authenticity
    const paymentGateway = getPaymentGateway(gateway);
    const verification = await paymentGateway.verifyWebhook(body, signature);

    if (!verification.isValid) {
      console.warn(`[webhook] Invalid signature for gateway: ${gateway}`);
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    // Extract transaction details from webhook data
    const data = verification.data ?? {};
    const transactionId = extractTransactionId(data, gateway);
    const status = extractPaymentStatus(data, gateway);

    if (!transactionId) {
      console.warn('[webhook] No transaction ID found in webhook data');
      return NextResponse.json({ error: 'Missing transaction ID' }, { status: 400 });
    }

    // Process the payment webhook
    await handlePaymentWebhook(transactionId, status, gateway);

    return NextResponse.json({ received: true, transactionId, status });
  } catch (e) {
    console.error('[webhook] Error processing webhook:', e);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}

// Helper to extract transaction ID based on gateway
function extractTransactionId(data: Record<string, unknown>, gateway: string): string | null {
  switch (gateway) {
    case 'stripe':
      return ((data.data as Record<string, unknown>)?.object as Record<string, unknown>)?.id as string ?? null;
    case 'sslcommerz':
      return data.tran_id as string ?? null;
    case 'bkash':
      return data.paymentID as string ?? null;
    case 'manual':
      return data.transactionId as string ?? null;
    default:
      return data.transactionId as string ?? data.id as string ?? null;
  }
}

// Helper to extract payment status based on gateway
function extractPaymentStatus(data: Record<string, unknown>, gateway: string): SubPaymentStatus {
  switch (gateway) {
    case 'stripe': {
      const status = ((data.data as Record<string, unknown>)?.object as Record<string, unknown>)?.status as string;
      if (status === 'succeeded') return 'SUCCESS';
      if (status === 'failed' || status === 'canceled') return 'FAILED';
      return 'PENDING';
    }
    case 'sslcommerz': {
      const status = data.status as string;
      if (status === 'VALID' || status === 'VALIDATED') return 'SUCCESS';
      if (status === 'FAILED' || status === 'CANCELLED') return 'FAILED';
      return 'PENDING';
    }
    case 'bkash': {
      const status = data.transactionStatus as string;
      if (status === 'Completed') return 'SUCCESS';
      if (status === 'Failed' || status === 'Cancelled') return 'FAILED';
      return 'PENDING';
    }
    default:
      return 'PENDING';
  }
}
