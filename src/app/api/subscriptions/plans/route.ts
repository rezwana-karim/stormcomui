/**
 * GET /api/subscriptions/plans
 * Returns all publicly available subscription plans.
 */

import { NextResponse } from 'next/server';
import { getAvailablePlans } from '@/lib/subscription';

export async function GET() {
  try {
    const plans = await getAvailablePlans();
    return NextResponse.json({ plans });
  } catch (e) {
    console.error('[subscription/plans]', e);
    return NextResponse.json({ error: 'Failed to fetch plans' }, { status: 500 });
  }
}
