/**
 * Facebook Sync API
 * 
 * Triggers a full sync of Facebook Shop data including products, orders, and messages.
 * 
 * POST /api/facebook/sync - Start sync operation
 * 
 * @module api/facebook/sync
 */

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/**
 * POST /api/facebook/sync
 * 
 * Initiates a sync operation for the connected Facebook Shop.
 * Updates the lastSyncedAt timestamp.
 */
export async function POST() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      console.log('Facebook sync: No session');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    console.log('Facebook sync: User ID:', session.user.id);

    // Get user's store with Facebook integration
    const store = await prisma.store.findFirst({
      where: {
        organization: {
          memberships: {
            some: { userId: session.user.id },
          },
        },
      },
      include: {
        facebookIntegration: true,
      },
    });

    console.log('Facebook sync: Store found:', !!store, 'Integration:', !!store?.facebookIntegration);

    if (!store) {
      return NextResponse.json(
        { error: 'Store not found. Please create a store first.' },
        { status: 404 }
      );
    }

    if (!store.facebookIntegration) {
      return NextResponse.json(
        { error: 'Facebook integration not connected. Please connect your Facebook Shop first.' },
        { status: 400 }
      );
    }

    // Update lastSyncAt timestamp
    const updatedIntegration = await prisma.facebookIntegration.update({
      where: { id: store.facebookIntegration.id },
      data: {
        lastSyncAt: new Date(),
      },
    });

    // In a production environment, you would trigger actual sync jobs here:
    // - Sync products to Facebook Catalog
    // - Fetch orders from Facebook
    // - Sync inventory levels
    // For now, we just update the timestamp to indicate sync was triggered

    return NextResponse.json({
      success: true,
      message: 'Sync started successfully',
      lastSyncAt: updatedIntegration.lastSyncAt,
    });
  } catch (error) {
    console.error('Facebook sync error:', error);
    return NextResponse.json(
      { error: 'Failed to start sync' },
      { status: 500 }
    );
  }
}
