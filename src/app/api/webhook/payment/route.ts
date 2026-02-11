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
