/**
 * Facebook Integration Settings API Route
 * 
 * PATCH /api/integrations/facebook/settings
 * Updates Facebook integration settings for the authenticated user's store.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { autoSyncEnabled, inventorySyncEnabled, syncInterval, messengerEnabled, orderImportEnabled } = body;

    // Get user's membership with organization and store
    const membership = await prisma.Membership.findFirst({
      where: {
        userId: session.user.id,
        OR: [
          { role: 'OWNER' },
          { role: 'ADMIN' },
          { role: 'STORE_ADMIN' },
        ],
      },
      include: {
        organization: {
          include: {
            store: {
              include: {
                facebookIntegration: true,
              },
            },
          },
        },
      },
    });

    if (!membership?.Organization?.Store) {
      return NextResponse.json(
        { success: false, error: 'No store found' },
        { status: 404 }
      );
    }

    const integration = membership.Organization.Store.facebookIntegration;
    
    if (!integration) {
      return NextResponse.json(
        { success: false, error: 'Facebook integration not found' },
        { status: 404 }
      );
    }

    // Build update data
    const updateData: Record<string, boolean | number> = {};
    
    if (typeof autoSyncEnabled === 'boolean') {
      updateData.autoSyncEnabled = autoSyncEnabled;
    }
    
    if (typeof inventorySyncEnabled === 'boolean') {
      updateData.inventorySyncEnabled = inventorySyncEnabled;
    }
    
    if (typeof syncInterval === 'number' && syncInterval >= 5 && syncInterval <= 1440) {
      updateData.syncInterval = syncInterval;
    }
    
    if (typeof messengerEnabled === 'boolean') {
      updateData.messengerEnabled = messengerEnabled;
    }
    
    if (typeof orderImportEnabled === 'boolean') {
      updateData.orderImportEnabled = orderImportEnabled;
    }

    // Update the integration
    const updatedIntegration = await prisma.facebookIntegration.update({
      where: { id: integration.id },
      data: updateData,
    });

    return NextResponse.json({
      success: true,
      integration: {
        id: updatedIntegration.id,
        autoSyncEnabled: updatedIntegration.autoSyncEnabled,
        inventorySyncEnabled: updatedIntegration.inventorySyncEnabled,
        syncInterval: updatedIntegration.syncInterval,
        messengerEnabled: updatedIntegration.messengerEnabled,
        orderImportEnabled: updatedIntegration.orderImportEnabled,
      },
    });
  } catch (error) {
    console.error('Error updating Facebook settings:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update settings' },
      { status: 500 }
    );
  }
}

export async function GET(_request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get user's membership with organization and store
    const membership = await prisma.Membership.findFirst({
      where: {
        userId: session.user.id,
      },
      include: {
        organization: {
          include: {
            store: {
              include: {
                facebookIntegration: {
                  select: {
                    id: true,
                    isActive: true,
                    autoSyncEnabled: true,
                    inventorySyncEnabled: true,
                    syncInterval: true,
                    messengerEnabled: true,
                    orderImportEnabled: true,
                    pageId: true,
                    pageName: true,
                    catalogId: true,
                    catalogName: true,
                    lastSyncAt: true,
                    lastError: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!membership?.organization?.store?.facebookIntegration) {
      return NextResponse.json({
        success: true,
        integration: null,
      });
    }

    return NextResponse.json({
      success: true,
      integration: membership.Organization.Store.facebookIntegration,
    });
  } catch (error) {
    console.error('Error fetching Facebook settings:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch settings' },
      { status: 500 }
    );
  }
}

