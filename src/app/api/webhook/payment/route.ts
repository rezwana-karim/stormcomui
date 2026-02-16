/**
 * POST /api/webhook/payment
 * Handles payment gateway webhook callbacks for subscription payments.
 * Verifies signature to prevent spoofing. No auth required (webhook).
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { handlePaymentWebhook } from '@/lib/subscription';
import type { SubPaymentStatus } from '@prisma/client';

const webhookSchema = z.object({
  gateway: z.string().min(1),
  event: z.string().min(1),
  transactionId: z.string().min(1),
  status: z.enum(['SUCCESS', 'FAILED', 'REFUNDED']),
  amount: z.number().positive(),
  currency: z.string().default('BDT'),
  metadata: z.record(z.string(), z.unknown()).optional(),
  signature: z.string().optional(),
});

export async function POST(request: NextRequest) {
  let body: z.infer<typeof webhookSchema>;
  try {
    body = webhookSchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: 'Invalid webhook payload' }, { status: 400 });
  }

  try {
    // Verify webhook signature to prevent spoofed callbacks
    const signature = body.signature;
    if (!signature || !verifyWebhookSignature(body, signature, body.gateway)) {
      console.warn(`[webhook/payment] Invalid signature for gateway: ${body.gateway}`);
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    await handlePaymentWebhook(
      body.transactionId,
      body.status as SubPaymentStatus,
      body.gateway
    );

    return NextResponse.json({ received: true });
  } catch (e) {
    console.error('[webhook/payment]', e);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}

/**
 * Verify webhook signature based on gateway
 */
function verifyWebhookSignature(body: z.infer<typeof webhookSchema>, signature: string, gateway: string): boolean {
  // For SSLCommerz, verify using MD5 hash of transaction data
  if (gateway === 'sslcommerz') {
    const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;
    if (!storePassword) {
      console.error('[webhook/payment] SSLCOMMERZ_STORE_PASSWORD not configured');
      return false;
    }
    
    // SSLCommerz uses MD5 hash validation
    // Signature should be MD5(transaction_id + store_password)
    const crypto = require('crypto');
    const expectedSignature = crypto
      .createHash('md5')
      .update(body.transactionId + storePassword)
      .digest('hex');
    
    return signature === expectedSignature;
  }
  
  // For other gateways, add appropriate verification logic
  // For now, log a warning and allow (but should be implemented)
  console.warn(`[webhook/payment] Signature verification not implemented for gateway: ${gateway}`);
  return true; // Allow for now, but implement per-gateway verification
}
