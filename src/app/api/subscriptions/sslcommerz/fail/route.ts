/**
 * POST/GET /api/subscriptions/sslcommerz/fail
 * 
 * Handles SSLCommerz payment failure callback for subscription payments.
 * Marks the payment as failed and redirects to billing page with error.
 * 
 * Note: SSLCommerz redirects users via GET request,
 * while webhooks use POST. Both methods are supported.
 */

import { NextRequest, NextResponse } from 'next/server';
import { handlePaymentWebhook } from '@/lib/subscription';
import { getAppUrl } from '@/lib/utils';

async function handleFailCallback(req: NextRequest) {
  try {
    const data = await parseFormOrJson(req);
    const appUrl = getAppUrl();

    console.log('[sub/sslcommerz/fail] Payment failed:', {
      tran_id: data.tran_id,
      error: data.error,
      status: data.status,
    });

    if (data.tran_id) {
      await handlePaymentWebhook(data.tran_id, 'FAILED', 'sslcommerz');
    }

    return NextResponse.redirect(
      `${appUrl}/settings/billing?error=payment_failed&txn=${data.tran_id || ''}`
    );
  } catch (error) {
    console.error('[sub/sslcommerz/fail] Error:', error);
    const appUrl = getAppUrl();
    return NextResponse.redirect(`${appUrl}/settings/billing?error=payment_failed`);
  }
}

export async function POST(req: NextRequest) {
  return handleFailCallback(req);
}

export async function GET(req: NextRequest) {
  return handleFailCallback(req);
}

async function parseFormOrJson(req: NextRequest): Promise<Record<string, string>> {
  const contentType = req.headers.get('content-type') || '';
  const result: Record<string, string> = {};

  if (contentType.includes('application/x-www-form-urlencoded') || contentType.includes('multipart/form-data')) {
    const formData = await req.formData();
    formData.forEach((value, key) => { result[key] = value.toString(); });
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
