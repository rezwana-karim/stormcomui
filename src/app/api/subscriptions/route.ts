/**
 * Subscriptions API
 */

import { NextRequest } from 'next/server';
import { apiHandler, createSuccessResponse } from '@/lib/api-middleware';

export const GET = apiHandler(
  { permission: 'subscriptions:read' },
  async (_request: NextRequest) => {
    const { getServerSession } = await import('next-auth');
    const { authOptions } = await import('@/lib/auth');
    const session = await getServerSession(authOptions);

    // Mock subscription data
    const subscription = {
      id: `sub_${session?.user?.id}`,
      userId: session?.user?.id,
      plan: 'pro',
      status: 'active',
      currentPeriodStart: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
      currentPeriodEnd: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
      cancelAtPeriodEnd: false,
      amount: 2999,
      currency: 'BDT',
      interval: 'month',
    };

    return createSuccessResponse({ data: subscription });
  }
);

