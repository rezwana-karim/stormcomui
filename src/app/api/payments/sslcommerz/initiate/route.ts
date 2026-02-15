/**
 * SSLCommerz Initiate Payment API Route
 * Creates payment session with SSLCommerz
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { PaymentOrchestrator } from '@/lib/payments/payment-orchestrator';

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } },
        { status: 401 }
      );
    }

    const body = await req.json();
    const {
      orderId,
      amount,
      currency = 'BDT',
      customerEmail,
      customerName,
      customerPhone,
      organizationId,
      storeId,
    } = body;

    // Validate required fields
    if (!orderId || !amount || !customerEmail || !customerName || !organizationId || !storeId) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required fields',
          },
        },
        { status: 400 }
      );
    }

    // Create payment using orchestrator
    const result = await PaymentOrchestrator.createPayment({
      orderId,
      amount,
      currency,
      gateway: 'SSLCOMMERZ',
      method: 'CREDIT_CARD', // SSLCommerz supports multiple methods
      customerEmail,
      customerName,
      customerPhone,
      organizationId,
      storeId,
      metadata: {
        userId: session.user.id,
      },
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('SSLCommerz initiate API error:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: error instanceof Error ? error.message : 'Payment initiation failed',
        },
      },
      { status: 500 }
    );
  }
}
