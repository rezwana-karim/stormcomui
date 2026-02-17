/**
 * POST /api/subscriptions/sslcommerz/success
 * 
 * Handles SSLCommerz success callback for subscription payments.
 * Validates the payment, upgrades the subscription, and redirects to billing page.
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSSLCommerzGateway } from '@/lib/subscription/payment-gateway';
import { handlePaymentWebhook } from '@/lib/subscription';

const AMOUNT_TOLERANCE = 0.01;

/**
 * Ensures app URL has proper protocol
 */
function getAppUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!envUrl) return 'http://localhost:3000';
  if (envUrl.startsWith('http://') || envUrl.startsWith('https://')) return envUrl;
  const protocol = envUrl.includes('localhost') ? 'http://' : 'https://';
  return `${protocol}${envUrl}`;
}

export async function POST(req: NextRequest) {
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
      return NextResponse.redirect(`${appUrl}/settings/billing?error=missing_transaction`);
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
      return NextResponse.redirect(`${appUrl}/settings/billing?error=payment_not_found`);
    }

    // Idempotency: already processed
    if (payment.status === 'SUCCESS') {
      return NextResponse.redirect(`${appUrl}/settings/billing?upgraded=true`);
    }

    // Verify hash signature
    const sslGateway = getSSLCommerzGateway();
    const isSandbox = process.env.SSLCOMMERZ_IS_SANDBOX === 'true';

    if (!isSandbox) {
      const verification = await sslGateway.verifyWebhook(JSON.stringify(data), '');
      if (!verification.isValid) {
        console.error('[sub/sslcommerz/success] Invalid hash signature');
        return NextResponse.redirect(`${appUrl}/settings/billing?error=invalid_signature`);
      }
    }

    // Validate payment with SSLCommerz API
    if (data.val_id) {
      const validation = await sslGateway.validatePayment(data.val_id);

      if (validation.status !== 'VALID' && validation.status !== 'VALIDATED') {
        console.error('[sub/sslcommerz/success] Payment validation failed:', validation.status);
        return NextResponse.redirect(`${appUrl}/settings/billing?error=validation_failed`);
      }

      // Verify amount matches
      const paidAmount = parseFloat(data.currency_amount || data.amount || '0');
      if (Math.abs(payment.amount - paidAmount) > AMOUNT_TOLERANCE) {
        console.error('[sub/sslcommerz/success] Amount mismatch:', {
          expected: payment.amount,
          received: paidAmount,
        });
        return NextResponse.redirect(`${appUrl}/settings/billing?error=amount_mismatch`);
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

    console.log('[sub/sslcommerz/success] Payment processed, redirecting to billing');
    return NextResponse.redirect(`${appUrl}/settings/billing?upgraded=true&txn=${data.tran_id}`);
  } catch (error) {
    console.error('[sub/sslcommerz/success] Error:', error);
    const appUrl = getAppUrl();
    return NextResponse.redirect(`${appUrl}/settings/billing?error=processing_failed`);
  }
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
