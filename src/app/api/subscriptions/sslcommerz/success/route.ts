/**
 * POST/GET /api/subscriptions/sslcommerz/success
 * 
 * Handles SSLCommerz success callback for subscription payments.
 * Validates the payment, upgrades the subscription, and redirects to billing page.
 * 
 * Note: SSLCommerz redirects users via GET request after payment,
 * while webhooks use POST. Both methods are supported.
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSSLCommerzGateway } from '@/lib/subscription/payment-gateway';
import { handlePaymentWebhook } from '@/lib/subscription';
import { getAppUrl } from '@/lib/utils';

const AMOUNT_TOLERANCE = 0.01;

async function handleSuccessCallback(req: NextRequest) {
  try {
    const data = await parseFormOrJson(req);
    const appUrl = getAppUrl();

    console.log('[sub/sslcommerz/success] Callback received:', {
      status: data.status,
      tran_id: data.tran_id,
      val_id: data.val_id,
      amount: data.amount,
    });

    if (!data.tran_id) {
      return NextResponse.redirect(`${appUrl}/payment/error?reason=missing_transaction`);
    }

    // Find the subscription payment record
    const payment = await prisma.subPayment.findFirst({
      where: { gatewayTransactionId: data.tran_id },
      include: {
        subscription: {
          include: { plan: { select: { name: true } } },
        },
      },
    });

    if (!payment) {
      console.error('[sub/sslcommerz/success] Payment not found for:', data.tran_id);
      return NextResponse.redirect(`${appUrl}/payment/error?reason=payment_not_found&txn=${data.tran_id}`);
    }

    // Idempotency: already processed
    if (payment.status === 'SUCCESS') {
      return NextResponse.redirect(`${appUrl}/payment/success?upgraded=true&txn=${data.tran_id}`);
    }

    // Verify hash signature
    const sslGateway = getSSLCommerzGateway();
    const isSandbox = process.env.SSLCOMMERZ_IS_SANDBOX === 'true';

    if (!isSandbox) {
      const verification = await sslGateway.verifyWebhook(JSON.stringify(data), '');
      if (!verification.isValid) {
        console.error('[sub/sslcommerz/success] Invalid hash signature');
        return NextResponse.redirect(`${appUrl}/payment/error?reason=invalid_signature&txn=${data.tran_id}`);
      }
    }

    // Validate payment with SSLCommerz API
    if (data.val_id) {
      const validation = await sslGateway.validatePayment(data.val_id);

      if (validation.status !== 'VALID' && validation.status !== 'VALIDATED') {
        console.error('[sub/sslcommerz/success] Payment validation failed:', validation.status);
        return NextResponse.redirect(`${appUrl}/payment/error?reason=validation_failed&txn=${data.tran_id}`);
      }

      // Verify amount matches
      const paidAmount = parseFloat(data.currency_amount || data.amount || '0');
      if (Math.abs(payment.amount - paidAmount) > AMOUNT_TOLERANCE) {
        console.error('[sub/sslcommerz/success] Amount mismatch:', {
          expected: payment.amount,
          received: paidAmount,
        });
        return NextResponse.redirect(`${appUrl}/payment/error?reason=amount_mismatch&txn=${data.tran_id}`);
      }
    }

    // Process the payment — this handles plan upgrade + status change
    await handlePaymentWebhook(data.tran_id, 'SUCCESS', 'sslcommerz');

    // Update payment record with SSLCommerz response metadata
    await prisma.subPayment.update({
      where: { id: payment.id },
      data: {
        gatewayResponse: JSON.stringify({
          ...(typeof payment.gatewayResponse === 'string' ? JSON.parse(payment.gatewayResponse) : {}),
          val_id: data.val_id,
          bank_tran_id: data.bank_tran_id,
          card_type: data.card_type,
          card_brand: data.card_brand,
          store_amount: data.store_amount,
          risk_level: data.risk_level,
        }),
      },
    });

    console.log('[sub/sslcommerz/success] Payment processed, redirecting to success page');
    return NextResponse.redirect(`${appUrl}/payment/success?upgraded=true&txn=${data.tran_id}`);
  } catch (error) {
    console.error('[sub/sslcommerz/success] Error:', error);
    const appUrl = getAppUrl();
    return NextResponse.redirect(`${appUrl}/payment/error?reason=processing_failed`);
  }
}

export async function POST(req: NextRequest) {
  return handleSuccessCallback(req);
}

export async function GET(req: NextRequest) {
  return handleSuccessCallback(req);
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
