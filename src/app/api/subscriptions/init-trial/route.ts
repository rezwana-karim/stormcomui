/**
 * TEMPORARY ENDPOINT FOR TESTING ONLY
 * Initialize a trial subscription for the current store
 * 
 * SECURITY: This endpoint is disabled in production to prevent abuse
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getCurrentStoreId } from '@/lib/get-current-user';
import { createTrialSubscription, getAvailablePlans } from '@/lib/subscription';

export async function POST(_request: NextRequest) {
  // Disable in production to prevent subscription abuse
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json(
      { error: 'Test endpoint not available in production' },
      { status: 403 }
    );
  }

  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const storeId = await getCurrentStoreId();
    if (!storeId) {
      return NextResponse.json({ error: 'No store found' }, { status: 404 });
    }

    // Get the first available plan (usually STARTER)
    const plans = await getAvailablePlans();
    if (!plans.length) {
      return NextResponse.json({ error: 'No plans available' }, { status: 500 });
    }

    const starterPlan = plans.find(p => p.slug === 'starter') || plans[0];

    // Create trial subscription
    const subscription = await createTrialSubscription(storeId, starterPlan.id);

    return NextResponse.json({
      success: true,
      subscription,
      message: 'Trial subscription created',
    });
  } catch (e) {
    console.error('[subscriptions/init-trial]', e);
    return NextResponse.json({ error: 'Failed to initialize subscription' }, { status: 500 });
  }
}
