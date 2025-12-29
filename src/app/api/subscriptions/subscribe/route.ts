/**
 * Subscribe API
 * 
 * Create a new subscription for a customer.
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { apiHandler } from '@/lib/api-middleware';

const subscribeSchema = z.object({
  customerId: z.string().min(1),
  plan: z.enum(['basic', 'pro', 'enterprise']),
  interval: z.enum(['monthly', 'yearly']),
  paymentMethodId: z.string().optional(),
  trialDays: z.number().int().min(0).max(90).optional(),
});

/**
 * POST /api/subscriptions/subscribe
 * Create a new subscription
 */
export const POST = apiHandler({}, async (request: NextRequest) => {
  const body = await request.json();
  const { customerId, plan, interval, paymentMethodId: _paymentMethodId, trialDays } = subscribeSchema.parse(body);

  // Mock subscription creation - In production, integrate with Stripe/payment processor
  const subscription = {
    id: `sub_${Date.now()}`,
    customerId,
    plan,
    interval,
    status: trialDays ? 'trialing' : 'active',
    currentPeriodStart: new Date().toISOString(),
    currentPeriodEnd: new Date(Date.now() + (interval === 'monthly' ? 30 : 365) * 24 * 60 * 60 * 1000).toISOString(),
    trialEnd: trialDays ? new Date(Date.now() + trialDays * 24 * 60 * 60 * 1000).toISOString() : null,
    amount: plan === 'basic' ? (interval === 'monthly' ? 9.99 : 99.99) :
            plan === 'pro' ? (interval === 'monthly' ? 29.99 : 299.99) :
            (interval === 'monthly' ? 99.99 : 999.99),
    currency: 'USD',
    createdAt: new Date().toISOString(),
  };

  console.log('Subscription created (mock):', subscription);

  return NextResponse.json({ subscription, message: 'Subscription created successfully' }, { status: 201 });
});
