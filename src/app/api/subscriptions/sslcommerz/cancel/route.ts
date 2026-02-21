/**
 * POST /api/subscriptions/sslcommerz/cancel
 * 
 * Handles SSLCommerz payment cancellation callback.
 * Redirects back to billing page without modifying subscription state.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getAppUrl } from '@/lib/utils';

export async function POST(req: NextRequest) {
  const appUrl = getAppUrl();

  try {
    const contentType = req.headers.get('content-type') || '';
    let tranId = '';

    if (contentType.includes('application/x-www-form-urlencoded') || contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      tranId = formData.get('tran_id')?.toString() || '';
    }

    console.log('[sub/sslcommerz/cancel] Payment cancelled:', { tran_id: tranId });
  } catch (error) {
    console.error('[sub/sslcommerz/cancel] Error:', error);
  }

  return NextResponse.redirect(`${appUrl}/settings/billing?cancelled=true`);
}
