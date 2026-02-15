/**
 * Payment Configurations API
 * Manage payment gateway configurations
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(_req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user's organization (assuming first membership for now)
    const membership = await prisma.membership.findFirst({
      where: { userId: session.user.id },
      include: { organization: true },
    });

    if (!membership) {
      return NextResponse.json({ error: 'No organization found' }, { status: 404 });
    }

    // Fetch payment configurations
    const configurations = await prisma.paymentConfiguration.findMany({
      where: { organizationId: membership.organizationId },
      select: {
        id: true,
        gateway: true,
        isActive: true,
        isTestMode: true,
        // Don't send sensitive config data to client
        config: false,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({ configurations });
  } catch (_error) {
    console.error('Payment configurations GET error:', _error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { gateway, isActive, isTestMode, config } = body;

    // Get user's organization
    const membership = await prisma.membership.findFirst({
      where: { userId: session.user.id },
      include: { organization: true },
    });

    if (!membership) {
      return NextResponse.json({ error: 'No organization found' }, { status: 404 });
    }

    // Validate gateway
    const validGateways = ['STRIPE', 'SSLCOMMERZ', 'BKASH', 'NAGAD', 'MANUAL'];
    if (!validGateways.includes(gateway)) {
      return NextResponse.json({ error: 'Invalid gateway' }, { status: 400 });
    }

    // Create or update configuration
    const configuration = await prisma.paymentConfiguration.upsert({
      where: {
        organizationId_gateway: {
          organizationId: membership.organizationId,
          gateway: gateway,
        },
      },
      create: {
        organizationId: membership.organizationId,
        gateway: gateway,
        isActive: isActive ?? true,
        isTestMode: isTestMode ?? true,
        config: config || {},
      },
      update: {
        isActive: isActive ?? true,
        isTestMode: isTestMode ?? true,
        config: config || {},
      },
    });

    return NextResponse.json({ configuration });
  } catch (_error) {
    console.error('Payment configurations POST error:', _error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
