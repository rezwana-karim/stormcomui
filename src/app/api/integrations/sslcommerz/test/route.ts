/**
 * SSLCommerz Credential Test API
 * Validates SSLCommerz credentials by making a test API call
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const membership = await prisma.membership.findFirst({
      where: { userId: session.user.id, role: { in: ['OWNER', 'ADMIN'] } },
    });

    if (!membership) {
      return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
    }

    const body = await req.json();
    const { storeId, storePassword, isTestMode } = body;

    if (!storeId || !storePassword) {
      return NextResponse.json(
        { error: 'Store ID and Store Password are required' },
        { status: 400 }
      );
    }

    const isSandbox = isTestMode !== false;
    const baseUrl = isSandbox
      ? 'https://sandbox.sslcommerz.com'
      : 'https://securepay.sslcommerz.com';

    // SSLCommerz transaction search API to validate credentials
    const testUrl = `${baseUrl}/validator/api/merchantTransIDvalidationAPI.php`;

    const params = new URLSearchParams({
      store_id: storeId.trim(),
      store_passwd: storePassword.trim(),
      // Use a dummy tran_id - we just need to verify credentials work
      tran_id: 'TEST_VALIDATION_' + Date.now(),
      format: 'json',
    });

    const response = await fetch(`${testUrl}?${params.toString()}`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      return NextResponse.json(
        {
          success: false,
          message: `SSLCommerz endpoint returned an error (HTTP ${response.status}). Please verify your credentials and try again.`,
        },
        { status: 502 }
      );
    }

    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      return NextResponse.json(
        {
          success: false,
          message: 'Unexpected response from SSLCommerz. Please check your credentials and network connectivity.',
        },
        { status: 502 }
      );
    }

    const result = await response.json();

    // SSLCommerz returns specific error codes for invalid credentials
    // "INVALID_STORE" or status containing "FAILED" with store-related errors
    if (
      result?.status === 'INVALID_STORE' ||
      result?.element?.[0]?.error === 'Store Credential Error'
    ) {
      return NextResponse.json({
        success: false,
        message: 'Invalid credentials. Please check your Store ID and Store Password.',
      });
    }

    // If we get any other response (even "no transaction"), credentials are valid
    return NextResponse.json({
      success: true,
      message: `SSLCommerz credentials are valid (${isSandbox ? 'Sandbox' : 'Production'} mode)`,
      mode: isSandbox ? 'sandbox' : 'production',
    });
  } catch (error) {
    console.error('[SSLCommerz Test]', error);

    // Network-level errors suggest wrong endpoint or connectivity issues
    if (error instanceof TypeError && 'cause' in error) {
      return NextResponse.json({
        success: false,
        message: 'Could not connect to SSLCommerz. Please check your network and try again.',
      });
    }

    return NextResponse.json(
      { error: 'Failed to test credentials' },
      { status: 500 }
    );
  }
}
