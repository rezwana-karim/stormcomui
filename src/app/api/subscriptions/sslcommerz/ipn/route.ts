/**
 * POST /api/subscriptions/sslcommerz/ipn
 * 
 * SSLCommerz Instant Payment Notification (IPN) handler.
 * Server-to-server callback - processes payment asynchronously.
 * This is the most reliable callback — SSLCommerz retries IPN if it fails.
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSSLCommerzGateway } from '@/lib/subscription/payment-gateway';
import { handlePaymentWebhook } from '@/lib/subscription';
import type { SubPaymentStatus } from '@prisma/client';

export async function POST(req: NextRequest) {
  try {
    const data = await parseFormOrJson(req);

    console.log('[sub/sslcommerz/ipn] IPN received:', {
      status: data.status,
      tran_id: data.tran_id,
      val_id: data.val_id,
      amount: data.amount,
    });

    if (!data.tran_id) {
      return NextResponse.json({ error: 'Missing tran_id' }, { status: 400 });
    }

    // Verify this is a subscription payment (not an order payment)
    const payment = await prisma.subPayment.findFirst({
      where: { gatewayTransactionId: data.tran_id },
    });

    if (!payment) {
      console.log('[sub/sslcommerz/ipn] Not a subscription payment, ignoring:', data.tran_id);
      return NextResponse.json({ received: true, ignored: true });
    }

    // Idempotency: skip if already processed
    if (payment.status === 'SUCCESS') {
      return NextResponse.json({ received: true, alreadyProcessed: true });
    }

    // Verify hash in production
    const isSandbox = process.env.SSLCOMMERZ_IS_SANDBOX === 'true';
    if (!isSandbox) {
      const sslGateway = getSSLCommerzGateway();
      const verification = await sslGateway.verifyWebhook(JSON.stringify(data), '');
      if (!verification.isValid) {
        console.error('[sub/sslcommerz/ipn] Invalid hash, rejecting');
        return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
      }
    }

    // Validate payment with SSLCommerz
    if (data.val_id) {
      const sslGateway = getSSLCommerzGateway();
      const validation = await sslGateway.validatePayment(data.val_id);

      if (validation.status !== 'VALID' && validation.status !== 'VALIDATED') {
        console.error('[sub/sslcommerz/ipn] Validation failed:', validation.status);
        return NextResponse.json({ error: 'Validation failed' }, { status: 400 });
      }
    }

    // Map SSLCommerz status to our payment status
    const status = mapSSLStatus(data.status);

    // Process the payment
    await handlePaymentWebhook(data.tran_id, status, 'sslcommerz');

    return NextResponse.json({ received: true, status, tran_id: data.tran_id });
  } catch (error) {
    console.error('[sub/sslcommerz/ipn] Error:', error);
    return NextResponse.json({ error: 'IPN processing failed' }, { status: 500 });
  }
}

function mapSSLStatus(status: string): SubPaymentStatus {
  if (status === 'VALID' || status === 'VALIDATED') return 'SUCCESS';
  if (status === 'FAILED' || status === 'CANCELLED') return 'FAILED';
  return 'PENDING';
}

async function parseFormOrJson(req: NextRequest): Promise<Record<string, string>> {
  const contentType = req.headers.get('content-type') || '';
  const result: Record<string, string> = {};

  if (contentType.includes('application/x-www-form-urlencoded') || contentType.includes('multipart/form-data')) {
    const formData = await req.formData();
    formData.forEach((value, key) => { result[key] = value.toString(); });
  } else if (contentType.includes('application/json')) {
    const json = await req.json();
    for (const [key, value] of Object.entries(json)) {
      result[key] = String(value);
    }
  } else {
    try {
      const formData = await req.formData();
      formData.forEach((value, key) => { result[key] = value.toString(); });
    } catch {
      const url = new URL(req.url);
      url.searchParams.forEach((value, key) => { result[key] = value; });
    }
  }

  return result;
}
