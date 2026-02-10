/**
 * Integration Health Status API
 * 
 * Returns comprehensive health status and statistics for Facebook integration.
 * Includes regional availability information.
 * 
 * @route GET /api/integrations/facebook/status
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { IntegrationHealthMonitor } from '@/lib/integrations/facebook/health-monitor';
import { 
  getRegionConfig, 
  getAvailableFeatures, 
  getUnavailableFeatures, 
  isCommerceEnabled,
  getCommerceStatusMessage 
} from '@/lib/integrations/facebook/region-config';

export async function GET(_request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get user's store and Facebook integration
    const membership = await prisma.membership.findFirst({
      where: {
        userId: session.user.id,
        role: { in: ['OWNER', 'ADMIN'] },
      },
      include: {
        organization: {
          include: {
            store: {
              select: {
                id: true,
                country: true, // Include country for regional checks
                facebookIntegration: true,
              },
            },
          },
        },
      },
    });

    if (!membership?.organization?.store) {
      return NextResponse.json(
        { error: 'Store not found' },
        { status: 404 }
      );
    }

    const store = membership.organization.store;
    const integration = store.facebookIntegration;
    const countryCode = store.country || 'BD'; // Default to BD for this deployment

    // Get regional configuration
    const regionConfig = getRegionConfig(countryCode);
    const commerceEnabled = isCommerceEnabled(countryCode);
    const statusMessage = getCommerceStatusMessage(countryCode);

    if (!integration) {
      return NextResponse.json(
        {
          connected: false,
          message: 'No Facebook integration found',
          regional: {
            countryCode,
            countryName: regionConfig.countryName,
            commerceEnabled,
            statusMessage,
            availableFeatures: getAvailableFeatures(countryCode),
            unavailableFeatures: getUnavailableFeatures(countryCode),
            recommendedStrategy: regionConfig.recommendedStrategy,
          },
        },
        { status: 200 }
      );
    }

    // Run health check
    const monitor = new IntegrationHealthMonitor(integration.id);
    const health = await monitor.checkHealth();
    const statistics = await monitor.getStatistics();

    return NextResponse.json({
      connected: true,
      isActive: integration.isActive,
      health,
      statistics,
      integration: {
        id: integration.id,
        pageId: integration.pageId,
        pageName: integration.pageName,
        catalogId: integration.catalogId,
        catalogName: integration.catalogName,
        lastSyncAt: integration.lastSyncAt,
        lastError: integration.lastError,
        errorCount: integration.errorCount,
        autoSyncEnabled: integration.autoSyncEnabled,
        syncInterval: integration.syncInterval,
        orderImportEnabled: integration.orderImportEnabled,
        inventorySyncEnabled: integration.inventorySyncEnabled,
        messengerEnabled: integration.messengerEnabled,
        createdAt: integration.createdAt,
        updatedAt: integration.updatedAt,
      },
      regional: {
        countryCode,
        countryName: regionConfig.countryName,
        commerceEnabled,
        statusMessage,
        availableFeatures: getAvailableFeatures(countryCode),
        unavailableFeatures: getUnavailableFeatures(countryCode),
        recommendedStrategy: regionConfig.recommendedStrategy,
        shopEnabled: regionConfig.shopEnabled,
        instagramShoppingEnabled: regionConfig.instagramShoppingEnabled,
        conversionsApiEnabled: regionConfig.conversionsApiEnabled,
        messengerEnabled: regionConfig.messengerEnabled,
        pixelEnabled: regionConfig.pixelEnabled,
      },
    });
  } catch (error) {
    console.error('Status check error:', error);
    return NextResponse.json(
      { error: 'Failed to check integration status' },
      { status: 500 }
    );
  }
}

/**
 * Reset error count
 * 
 * @route POST /api/integrations/facebook/status
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { action } = await request.json();

    if (action !== 'reset_errors') {
      return NextResponse.json(
        { error: 'Invalid action' },
        { status: 400 }
      );
    }

    // Get user's store and Facebook integration
    const membership = await prisma.membership.findFirst({
      where: {
        userId: session.user.id,
        role: { in: ['OWNER', 'ADMIN'] },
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

    if (!membership?.organization?.store?.facebookIntegration) {
      return NextResponse.json(
        { error: 'Facebook integration not found' },
        { status: 404 }
      );
    }

    const integration = membership.organization.store.facebookIntegration;

    // Reset errors
    const monitor = new IntegrationHealthMonitor(integration.id);
    await monitor.resetErrors();

    return NextResponse.json({
      success: true,
      message: 'Error count reset successfully',
    });
  } catch (error) {
    console.error('Error reset failed:', error);
    return NextResponse.json(
      { error: 'Failed to reset errors' },
      { status: 500 }
    );
  }
}

