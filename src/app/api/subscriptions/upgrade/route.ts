/**
 * POST /api/subscriptions/upgrade
 * Initiate a subscription upgrade via SSLCommerz payment.
 * 
 * Payment is MANDATORY for all paid plan upgrades.
 * Free plan upgrades happen immediately without payment.
 * After successful SSLCommerz payment, the webhook auto-upgrades the plan.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { z } from 'zod';
import { getCurrentStoreId } from '@/lib/get-current-user';
import { getSubscription, processPaymentCheckout, upgradePlan, getAvailablePlans } from '@/lib/subscription';

const upgradeSchema = z.object({
  planId: z.string().min(1),
  billingCycle: z.enum(['MONTHLY', 'YEARLY']),
  gateway: z.string().min(1).default('sslcommerz'),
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
    const currentSub = await getSubscription(storeId);
    if (!currentSub) {
      return NextResponse.json({ error: 'No active subscription found' }, { status: 404 });
    }

    // Prevent upgrading to the same plan
    if (currentSub.planId === parsed.data.planId && currentSub.status === 'ACTIVE') {
      return NextResponse.json({ error: 'Already on this plan' }, { status: 400 });
    }

    // Check target plan exists and is public
    const plans = await getAvailablePlans();
    const targetPlan = plans.find(p => p.id === parsed.data.planId);
    if (!targetPlan) {
      return NextResponse.json({ error: 'Plan not found or unavailable' }, { status: 404 });
    }

    const price = parsed.data.billingCycle === 'MONTHLY'
      ? targetPlan.monthlyPrice
      : targetPlan.yearlyPrice;

    // Free plan: upgrade immediately without payment
    if (price === 0) {
      const subscription = await upgradePlan(
        storeId,
        parsed.data.planId,
        parsed.data.billingCycle,
        session.user.id
      );
      return NextResponse.json({
        success: true,
        subscription,
        message: `Upgraded to ${targetPlan.name} (free)`,
      });
    }

    // Paid plan: MANDATORY payment via SSLCommerz
    const paymentResult = await processPaymentCheckout(storeId, {
      planId: parsed.data.planId,
      billingCycle: parsed.data.billingCycle,
      gateway: parsed.data.gateway,
    });

    if (!paymentResult.success) {
      return NextResponse.json(
        { error: paymentResult.error ?? 'Payment initialization failed' },
        { status: 402 }
      );
    }

    // STRICT: Always require redirect for paid upgrades — plan upgrades happen ONLY after payment
    if (paymentResult.checkoutUrl) {
      return NextResponse.json({
        requiresRedirect: true,
        checkoutUrl: paymentResult.checkoutUrl,
        transactionId: paymentResult.transactionId,
        message: `Complete payment of ৳${price} to upgrade to ${targetPlan.name}`,
      });
    }

    // If no checkoutUrl returned, payment gateway failed to initialize
    return NextResponse.json({ error: 'Payment gateway failed to initialize checkout session' }, { status: 500 });
  } catch (e) {
    console.error('[subscription/upgrade]', e);
    return NextResponse.json({ error: 'Failed to initiate upgrade' }, { status: 500 });
  }
}
