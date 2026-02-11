/**
 * GET /api/admin/revenue
 * Superadmin: Revenue analytics and business metrics dashboard data.
 */

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getRevenueAnalytics, getSubscriptionsByStatus } from '@/lib/subscription';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { isSuperAdmin: true },
  });

  if (!user?.isSuperAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const [analytics, statusBreakdown] = await Promise.all([
      getRevenueAnalytics(),
      getSubscriptionsByStatus(),
    ]);

    return NextResponse.json({ analytics, statusBreakdown });
  } catch (e) {
    console.error('[admin/revenue]', e);
    return NextResponse.json({ error: 'Failed to fetch analytics' }, { status: 500 });
  }
}
