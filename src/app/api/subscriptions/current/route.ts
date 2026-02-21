/**
 * GET /api/subscriptions/current
 * Returns the current subscription dashboard data for the authenticated store.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getDashboardData } from '@/lib/subscription';

// Disable caching for this endpoint to ensure fresh subscription data
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(_request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const membership = await prisma.membership.findFirst({
    where: { userId: session.user.id, role: { in: ['OWNER', 'ADMIN'] } },
    include: { organization: { include: { store: { select: { id: true } } } } },
  });

  if (!membership?.organization?.store) {
    return NextResponse.json({ error: 'No store found' }, { status: 404 });
  }

  const storeId = membership.organization.store.id;
  const data = await getDashboardData(storeId);

  // Add cache-control headers to prevent browser caching
  return NextResponse.json({ data }, {
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      'Pragma': 'no-cache',
      'Expires': '0',
    },
  });
}
