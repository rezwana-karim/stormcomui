/**
 * Toggle Payment Gateway API
 * Enable/disable payment gateways
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const ALLOWED_GATEWAYS = ['SSLCOMMERZ', 'STRIPE', 'BKASH', 'NAGAD', 'MANUAL'] as const;
type AllowedGateway = (typeof ALLOWED_GATEWAYS)[number];

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { gateway, isActive } = body;

    if (!gateway || !(ALLOWED_GATEWAYS as readonly string[]).includes(gateway)) {
      return NextResponse.json(
        { error: `Invalid gateway. Must be one of: ${ALLOWED_GATEWAYS.join(', ')}` },
        { status: 400 }
      );
    }

    if (typeof isActive !== 'boolean') {
      return NextResponse.json(
        { error: 'isActive must be a boolean' },
        { status: 400 }
      );
    }

    const validatedGateway = gateway as AllowedGateway;

    // Get user's organization (store owner/admin) for the current organization context
    const membership = await prisma.membership.findFirst({
      where: {
        userId: session.user.id,
        organizationId: session.user.organizationId,
        role: { in: ['OWNER', 'ADMIN'] },
      },
    });

    if (!membership) {
      return NextResponse.json({ error: 'Not authorized to manage payment gateways' }, { status: 403 });
    }

    // Check if configuration exists first
    const existingConfig = await prisma.paymentConfiguration.findUnique({
      where: {
        organizationId_gateway: {
          organizationId: membership.organizationId,
          gateway: validatedGateway,
        },
      },
    });

    if (!existingConfig) {
      return NextResponse.json(
        { 
          error: 'Payment gateway not configured',
          details: `No ${validatedGateway} configuration found for this store. Please set up the gateway first.`
        },
        { status: 404 }
      );
    }

    // Update configuration
    const configuration = await prisma.paymentConfiguration.update({
      where: {
        organizationId_gateway: {
          organizationId: membership.organizationId,
          gateway: validatedGateway,
        },
      },
      data: {
        isActive,
      },
    });

    return NextResponse.json({ configuration });
  } catch (error) {
    console.error('Payment gateway toggle error:', error);
    return NextResponse.json(
      { error: 'Failed to toggle payment gateway' },
      { status: 500 }
    );
  }
}
