/**
 * Facebook Integration Disconnect API
 * 
 * DELETE /api/facebook/disconnect
 * Disconnects the Facebook integration for the authenticated user's store
 */

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getCurrentOrganizationId } from '@/lib/get-current-user';

export async function DELETE() {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get current organization context
    const organizationId = await getCurrentOrganizationId();
    
    if (!organizationId) {
      return NextResponse.json(
        { error: 'No organization context found' },
        { status: 400 }
      );
    }

    // Find the store with Facebook integration
    const store = await prisma.store.findFirst({
      where: {
        organizationId,
      },
      include: {
        facebookIntegration: true,
      },
    });

    if (!store) {
      return NextResponse.json(
        { error: 'No store found for this organization' },
        { status: 404 }
      );
    }

    if (!store.facebookIntegration) {
      return NextResponse.json(
        { error: 'No Facebook integration found' },
        { status: 404 }
      );
    }

    // Delete related records first (foreign key constraints)
    const integrationId = store.facebookIntegration.id;

    // Delete in order of dependencies
    await prisma.$transaction([
      // Delete sync logs
      prisma.facebookSyncLog.deleteMany({
        where: { integrationId },
      }),
      // Delete messages
      prisma.facebookMessage.deleteMany({
        where: { integrationId },
      }),
      // Delete orders
      prisma.facebookOrder.deleteMany({
        where: { integrationId },
      }),
      // Delete products
      prisma.facebookProduct.deleteMany({
        where: { integrationId },
      }),
      // Delete the integration itself
      prisma.facebookIntegration.delete({
        where: { id: integrationId },
      }),
    ]);

    return NextResponse.json({
      success: true,
      message: 'Facebook integration disconnected successfully',
    });

  } catch (error) {
    console.error('Error disconnecting Facebook integration:', error);
    return NextResponse.json(
      { error: 'Failed to disconnect Facebook integration' },
      { status: 500 }
    );
  }
}
