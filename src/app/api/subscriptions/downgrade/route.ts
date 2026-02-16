/**
 * POST /api/subscriptions/downgrade
 * Schedule a downgrade to take effect at the end of the current billing period.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { z } from 'zod';
import { getCurrentStoreId } from '@/lib/get-current-user';
import { scheduleDowngrade } from '@/lib/subscription';

const downgradeSchema = z.object({
  planId: z.string().min(1),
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

  const parsed = downgradeSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request', details: parsed.error.issues }, { status: 400 });
  }

  try {
    const subscription = await scheduleDowngrade(storeId, parsed.data.planId, session.user.id);

    return NextResponse.json({
      subscription,
      message: `Downgrade scheduled for ${subscription.currentPeriodEnd?.toISOString()}`,
    });
  } catch (e) {
    console.error('[subscription/downgrade]', e);
    return NextResponse.json({ error: 'Failed to schedule downgrade' }, { status: 500 });
  }
}
