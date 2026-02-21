/**
 * POST/GET /api/subscriptions/sslcommerz/cancel
 * 
 * Handles SSLCommerz payment cancellation callback.
 * Redirects back to billing page without modifying subscription state.
 * 
 * Note: SSLCommerz redirects users via GET request,
 * while webhooks use POST. Both methods are supported.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getAppUrl } from '@/lib/utils';

async function handleCancelCallback(req: NextRequest) {
  const appUrl = getAppUrl();

  try {
    const contentType = req.headers.get('content-type') || '';
    let tranId = '';

    if (contentType.includes('application/x-www-form-urlencoded') || contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      tranId = formData.get('tran_id')?.toString() || '';
    } else {
      const url = new URL(req.url);
      tranId = url.searchParams.get('tran_id') || '';
    }

    console.log('[sub/sslcommerz/cancel] Payment cancelled:', { tran_id: tranId });
  } catch (error) {
    console.error('[sub/sslcommerz/cancel] Error:', error);
  }

  return NextResponse.redirect(`${appUrl}/settings/billing?cancelled=true`);
}

export async function POST(req: NextRequest) {
  return handleCancelCallback(req);
}

export async function GET(req: NextRequest) {
  return handleCancelCallback(req);
}
