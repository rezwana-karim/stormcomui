/**
 * Cancel Subscription API
 * 
 * Cancel an active subscription.
 */

import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { z } from 'zod';
import { apiHandler, createSuccessResponse } from '@/lib/api-middleware';

const cancelSchema = z.object({
  subscriptionId: z.string().min(1),
  immediately: z.boolean().optional(),
  reason: z.string().optional(),
  feedback: z.string().optional(),
});

export const POST = apiHandler(
  { permission: 'subscriptions:cancel' },
  async (request: NextRequest) => {
    const session = await getServerSession(authOptions);
    const body = await request.json();
    const data = cancelSchema.parse(body);

    const canceledSubscription = {
      id: data.subscriptionId,
      status: 'canceled',
      canceledAt: new Date().toISOString(),
      cancelAtPeriodEnd: !data.immediately,
      cancellationDetails: {
        reason: data.reason || 'Customer requested',
        feedback: data.feedback,
        canceledBy: session!.user!.id,
      },
      endDate: data.immediately ? new Date().toISOString() : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    };

    console.log('Subscription canceled (mock):', canceledSubscription);

    return createSuccessResponse({ 
      subscription: canceledSubscription, 
      message: data.immediately ? 'Subscription canceled immediately' : 'Subscription will be canceled at period end' 
    });
  }
);

