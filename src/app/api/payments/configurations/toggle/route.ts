/**
 * Toggle Payment Gateway API
 * Enable/disable payment gateways
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { gateway, isActive } = body;

    // Get user's organization
    const membership = await prisma.membership.findFirst({
      where: { userId: session.user.id },
      include: { organization: true },
    });

    if (!membership) {
      return NextResponse.json({ error: 'No organization found' }, { status: 404 });
    }

    // Update configuration
    const configuration = await prisma.paymentConfiguration.update({
      where: {
        organizationId_gateway: {
          organizationId: membership.organizationId,
          gateway: gateway,
        },
      },
      data: {
        isActive: isActive,
      },
    });

    return NextResponse.json({ configuration });
  } catch (error) {
    console.error('Payment gateway toggle error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
