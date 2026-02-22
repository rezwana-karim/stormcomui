import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get all active, public paid plans (exclude free plan)
    const plans = await prisma.subscriptionPlanModel.findMany({
      where: {
        isActive: true,
        isPublic: true,
        slug: {
          not: 'free', // Exclude free plan from upgrade options
        },
      },
      orderBy: [
        { tier: 'asc' }, // BASIC, PRO, ENTERPRISE
        { monthlyPrice: 'asc' },
      ],
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        monthlyPrice: true,
        yearlyPrice: true,
        tier: true,
        trialDays: true,
        maxProducts: true,
        maxStaff: true,
        maxOrders: true,
        storageLimitMb: true,
        posEnabled: true,
        accountingEnabled: true,
        customDomainEnabled: true,
        apiAccessEnabled: true,
        features: true,
        isActive: true,
        isPublic: true,
      },
    });

    return NextResponse.json({ plans });
  } catch (error) {
    console.error('Plans fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch plans' },
      { status: 500 }
    );
  }
}
