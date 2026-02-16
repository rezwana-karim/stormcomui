/**
 * GET /api/billing/history
 * Returns paginated billing/invoice history for the current store.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getCurrentStoreId } from '@/lib/get-current-user';
import { getSubscription, getBillingHistory } from '@/lib/subscription';

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const storeId = await getCurrentStoreId();
  if (!storeId) {
    return NextResponse.json({ error: 'No store found' }, { status: 404 });
  }

  const subscription = await getSubscription(storeId);
  if (!subscription) {
    return NextResponse.json({ invoices: [], total: 0, page: 1, limit: 20, totalPages: 0 });
  }

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1'));
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') ?? '20')));

  try {
    const history = await getBillingHistory(subscription.id, page, limit);
    return NextResponse.json(history);
  } catch (e) {
    console.error('[billing/history]', e);
    return NextResponse.json({ error: 'Failed to fetch billing history' }, { status: 500 });
  }
}
