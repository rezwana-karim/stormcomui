/**
 * POST /api/subscriptions/upgrade
 * Upgrade the store's subscription plan with payment processing.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { z } from 'zod';
import { getCurrentStoreId } from '@/lib/get-current-user';
import { upgradePlan, processPaymentCheckout } from '@/lib/subscription';

const upgradeSchema = z.object({
  planId: z.string().min(1),
  billingCycle: z.enum(['MONTHLY', 'YEARLY']),
  gateway: z.string().min(1),
  returnUrl: z.string().url().optional(),
});

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const storeId = await getCurrentStoreId();
  if (!storeId) {
    return NextResponse.json({ error: 'No store found' }, { status: 404 });
  }

  const parsed = upgradeSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request', details: parsed.error.issues }, { status: 400 });
  }

  try {
    const paymentResult = await processPaymentCheckout(storeId, {
      planId: parsed.data.planId,
      billingCycle: parsed.data.billingCycle,
      gateway: parsed.data.gateway,
      returnUrl: parsed.data.returnUrl ?? `${request.nextUrl.origin}/dashboard/subscriptions/success`,
    });

    if (!paymentResult.success) {
      return NextResponse.json({ error: paymentResult.error ?? 'Payment failed' }, { status: 402 });
    }

    // If payment requires redirect (Stripe, SSLCommerz, etc.), return checkout URL
    if (paymentResult.checkoutUrl) {
      return NextResponse.json({
        requiresRedirect: true,
        checkoutUrl: paymentResult.checkoutUrl,
        transactionId: paymentResult.transactionId,
      });
    }

    // If payment is instant (manual gateway or already processed)
    // Upgrade the subscription immediately
    const subscription = await upgradePlan(
      storeId,
      parsed.data.planId,
      parsed.data.billingCycle,
      session.user.id
    );

    return NextResponse.json({ 
      subscription, 
      message: 'Plan upgraded successfully',
      success: true 
    });
  } catch (e) {
    console.error('[subscription/upgrade]', e);
    return NextResponse.json({ error: 'Failed to upgrade plan' }, { status: 500 });
  }
}
