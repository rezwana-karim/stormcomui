/**
 * Subscription Status API
 * 
 * Get subscription status and details.
 */

import { NextRequest, NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-middleware';

/**
 * GET /api/subscriptions/status?customerId=xxx
 * Get subscription status for a customer
 */
export const GET = apiHandler({}, async (request: NextRequest) => {
  const { searchParams } = new URL(request.url);
  const customerId = searchParams.get('customerId');

  if (!customerId) {
    return NextResponse.json(
      { error: 'Customer ID is required' },
      { status: 400 }
    );
  }

  // Mock subscription status - In production, fetch from Stripe/payment processor
  const subscription = {
    id: `sub_${customerId}_123`,
    customerId,
    plan: 'pro',
    interval: 'monthly',
    status: 'active',
    currentPeriodStart: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
    currentPeriodEnd: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
    amount: 29.99,
    currency: 'USD',
    cancelAtPeriodEnd: false,
    trialEnd: null,
    features: [
      'Unlimited products',
      'Advanced analytics',
      'Priority support',
      'Custom domain',
      'API access',
    ],
    usage: {
      productsUsed: 45,
      productsLimit: null,
      storageUsed: '2.3 GB',
      storageLimit: '10 GB',
      apiCallsUsed: 12500,
      apiCallsLimit: 50000,
    },
    nextBillingDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
    nextBillingAmount: 29.99,
    createdAt: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString(),
  };

  return NextResponse.json({ subscription }, { status: 200 });
});
