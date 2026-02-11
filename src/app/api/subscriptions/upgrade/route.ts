/**
 * POST /api/subscriptions/upgrade
 * Upgrade the store's subscription plan.
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuthentication, createErrorResponse, createSuccessResponse } from '@/lib/api-middleware';
import { getCurrentStoreId } from '@/lib/get-current-user';
import { upgradePlan, processPaymentCheckout } from '@/lib/subscription';

const upgradeSchema = z.object({
  planId: z.string().min(1),
  billingCycle: z.enum(['MONTHLY', 'YEARLY']),
  gateway: z.string().min(1),
  returnUrl: z.string().url().optional(),
});

export async function POST(request: NextRequest) {
  const { session, error } = await requireAuthentication();
  if (error) return error;

  const storeId = await getCurrentStoreId();
  if (!storeId) {
    return createErrorResponse('No store found for current user', 404);
  }

  let body: z.infer<typeof upgradeSchema>;
  try {
    body = upgradeSchema.parse(await request.json());
  } catch (e) {
    const zodError = e instanceof z.ZodError ? e.issues : 'Invalid request body';
    return createErrorResponse(JSON.stringify(zodError), 400);
  }

  try {
    // Process payment first
    const paymentResult = await processPaymentCheckout(storeId, {
      planId: body.planId,
      billingCycle: body.billingCycle as 'MONTHLY' | 'YEARLY',
      gateway: body.gateway,
      returnUrl: body.returnUrl,
    });

    if (!paymentResult.success) {
      return createErrorResponse(paymentResult.error ?? 'Payment initiation failed', 402);
    }

    // If payment gateway returns a checkout URL, send it to the client
    if (paymentResult.checkoutUrl) {
      return createSuccessResponse({
        requiresRedirect: true,
        checkoutUrl: paymentResult.checkoutUrl,
        transactionId: paymentResult.transactionId,
      });
    }

    // For gateways with instant success (manual, etc.)
    const subscription = await upgradePlan(
      storeId,
      body.planId,
      body.billingCycle as 'MONTHLY' | 'YEARLY',
      (session as { user: { id: string } }).user.id
    );

    return createSuccessResponse({ subscription, message: 'Plan upgraded successfully' });
  } catch (e) {
    console.error('[subscription/upgrade] Error:', e);
    return createErrorResponse('Failed to upgrade plan', 500);
  }
}
