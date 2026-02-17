/**
 * GET /api/subscription-plans
 * Fetch all available subscription plans for plan selection
 */

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const plans = await prisma.subscriptionPlanModel.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        tier: true,
        monthlyPrice: true,
        yearlyPrice: true,
        description: true,
        maxProducts: true,
        maxStaff: true,
        isActive: true,
      },
      where: {
        isActive: true,
      },
      orderBy: [
        { tier: 'asc' },
        { monthlyPrice: 'asc' },
      ],
    });

    return NextResponse.json({ plans });
  } catch (e) {
    console.error('[subscription-plans] GET error:', e);
    return NextResponse.json({ error: 'Failed to fetch plans' }, { status: 500 });
  }
}
