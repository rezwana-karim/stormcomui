/**
 * Facebook Integration Status API
 * 
 * GET /api/facebook/integration/status
 * Returns the current Facebook integration status for the authenticated user's store
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get user's store
    const membership = await prisma.membership.findFirst({
      where: { userId: session.user.id },
      include: {
        organization: {
          include: {
            store: {
              include: {
                facebookIntegration: {
                  include: {
                    products: {
                      where: { syncStatus: 'SYNCED' },
                      take: 1,
                    },
                    orders: {
                      take: 1,
                      orderBy: { createdAt: 'desc' },
                    },
                    messages: {
                      where: { isRead: false },
                      take: 1,
                    },
                  },
                },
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

    const integration = membership.organization.store.facebookIntegration;

    if (!integration) {
      return NextResponse.json(
        { connected: false },
        { status: 200 }
      );
    }

    // Count stats
    const [productCount, orderCount, unreadMessageCount] = await Promise.all([
      prisma.facebookProduct.count({
        where: { 
          facebookIntegrationId: integration.id,
          syncStatus: 'SYNCED',
        },
      }),
      prisma.facebookOrder.count({
        where: { facebookIntegrationId: integration.id },
      }),
      prisma.facebookMessage.count({
        where: { 
          facebookIntegrationId: integration.id,
          isRead: false,
        },
      }),
    ]);

    return NextResponse.json({
      connected: true,
      integration: {
        id: integration.id,
        pageName: integration.pageName,
        pageId: integration.pageId,
        catalogId: integration.catalogId,
        catalogName: integration.catalogName,
        isActive: integration.isActive,
        lastSyncAt: integration.lastSyncAt,
        createdAt: integration.createdAt,
        syncStats: {
          products: productCount,
          orders: orderCount,
          unreadMessages: unreadMessageCount,
        },
        // Don't expose access tokens
      },
    });
  } catch (error) {
    console.error('Error fetching Facebook integration status:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
