/**
 * PATCH /api/subscriptions/[id]
 * 
 * Update subscription status for a store
 * 
 * @requires Authentication (Admin only)
 * @returns Updated store subscription
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiHandler, RouteContext, extractParams } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';
import { SubscriptionPlanTier, SubscriptionStatus } from '@prisma/client';

const UpdateSubscriptionSchema = z.object({
  plan: z.nativeEnum(SubscriptionPlanTier).optional(),
  status: z.nativeEnum(SubscriptionStatus).optional(),
  trialEndsAt: z.string().datetime().optional(),
  subscriptionEndsAt: z.string().datetime().optional(),
});

export const PATCH = apiHandler({}, async (
  request: NextRequest,
  context
) => {
  // Extract params
  const params = await extractParams<{ id: string }>(context as RouteContext<{ id: string }>);
  const storeId = params?.id || '';
  const validId = cuidSchema.parse(storeId);

  // Parse and validate request body
  const body = await request.json();
  const { plan, status, trialEndsAt, subscriptionEndsAt } = UpdateSubscriptionSchema.parse(body);

  // Check if store exists
  const store = await prisma.store.findFirst({
    where: {
      id: validId,
      deletedAt: null,
    },
  });

  if (!store) {
    return NextResponse.json(
      { error: 'Store not found' },
      { status: 404 }
    );
  }

  // Update subscription
  const updatedStore = await prisma.store.update({
    where: { id: validId },
    data: {
      ...(plan && { subscriptionPlan: plan }),
      ...(status && { subscriptionStatus: status }),
      ...(trialEndsAt && { 
        trialEndsAt: new Date(trialEndsAt) 
      }),
      ...(subscriptionEndsAt && { 
        subscriptionEndsAt: new Date(subscriptionEndsAt) 
      }),
      // Update limits based on plan
      ...(plan && {
        productLimit: plan === SubscriptionPlanTier.FREE ? 10 :
                     plan === SubscriptionPlanTier.BASIC ? 100 :
                     plan === SubscriptionPlanTier.PRO ? 1000 :
                     10000,
        orderLimit: plan === SubscriptionPlanTier.FREE ? 100 :
                   plan === SubscriptionPlanTier.BASIC ? 1000 :
                   plan === SubscriptionPlanTier.PRO ? 10000 :
                   100000,
      }),
    },
    select: {
      id: true,
      name: true,
      slug: true,
      subscriptionPlan: true,
      subscriptionStatus: true,
      trialEndsAt: true,
      subscriptionEndsAt: true,
      productLimit: true,
      orderLimit: true,
      updatedAt: true,
    },
  });

  return NextResponse.json({
    success: true,
    data: updatedStore,
    message: 'Subscription updated successfully',
  });
});
