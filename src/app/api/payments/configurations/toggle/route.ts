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

    if (!gateway) {
      return NextResponse.json({ error: 'Gateway is required' }, { status: 400 });
    }

    // Get user's organization (store owner)
    const membership = await prisma.membership.findFirst({
      where: { userId: session.user.id, role: { in: ['OWNER', 'ADMIN'] } },
      include: { organization: { include: { store: true } } },
    });

    if (!membership?.organization?.store) {
      return NextResponse.json({ error: 'No store found for this account' }, { status: 404 });
    }

    // Check if configuration exists first
    const existingConfig = await prisma.paymentConfiguration.findUnique({
      where: {
        organizationId_gateway: {
          organizationId: membership.organizationId,
          gateway: gateway,
        },
      },
    });

    if (!existingConfig) {
      return NextResponse.json(
        { 
          error: 'Payment gateway not configured',
          details: `No ${gateway} configuration found for this store. Please set up the gateway first.`
        },
        { status: 404 }
      );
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
    const errorMsg = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { 
        error: 'Failed to toggle payment gateway',
        details: errorMsg
      },
      { status: 500 }
    );
  }
}
