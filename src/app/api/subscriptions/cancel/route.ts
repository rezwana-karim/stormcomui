/**
 * PATCH /api/subscriptions/cancel
 * Cancel the store's active subscription (immediately or at period end).
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { z } from 'zod';
import { getCurrentStoreId } from '@/lib/get-current-user';
import { cancelSubscription } from '@/lib/subscription';

const cancelSchema = z.object({
  immediately: z.boolean().default(false),
  reason: z.string().min(1, 'Please provide a cancellation reason'),
});

export async function PATCH(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const storeId = await getCurrentStoreId();
  if (!storeId) {
    return NextResponse.json({ error: 'No store found' }, { status: 404 });
  }

  const parsed = cancelSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request', details: parsed.error.issues }, { status: 400 });
  }

  try {
    const subscription = await cancelSubscription(
      storeId,
      parsed.data.immediately,
      parsed.data.reason,
      session.user.id
    );

    const message = parsed.data.immediately
      ? 'Subscription cancelled immediately'
      : 'Subscription will be cancelled at the end of the billing period';

    return NextResponse.json({ subscription, message });
  } catch (e) {
    console.error('[subscription/cancel]', e);
    return NextResponse.json({ error: 'Failed to cancel subscription' }, { status: 500 });
  }
}

