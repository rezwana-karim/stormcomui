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

    // Get organizationId from query params (required for multi-tenant queries)
    const { searchParams } = new URL(request.url);
    const organizationId = searchParams.get('organizationId');
    const slug = searchParams.get('slug');

    if (!organizationId && !slug) {
      return NextResponse.json(
        { error: 'organizationId or slug parameter required' },
        { status: 400 }
      );
    }

    // Get user's store for the SPECIFIC organization
    const membership = await prisma.membership.findFirst({
      where: {
        userId: session.user.id,
        ...(organizationId ? { organizationId } : {}),
        ...(slug ? { organization: { slug } } : {}),
      },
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

    // If using slug and no membership found, try to find organization by slug
    let organization = membership?.organization;
    
    if (!organization && slug) {
      const organizationFromSlug = await prisma.organization.findUnique({
        where: { slug },
        include: {
          memberships: {
            where: { userId: session.user.id },
          },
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
      });

      if (!organizationFromSlug || organizationFromSlug.memberships.length === 0) {
        return NextResponse.json(
          { error: 'Organization not found or user is not a member' },
          { status: 403 }
        );
      }
      
      organization = organizationFromSlug;
    }

    const store = membership?.organization?.store || organization?.store;
    if (!store) {
      return NextResponse.json(
        { error: 'Store not found for this organization' },
        { status: 404 }
      );
    }

    const integration = store.facebookIntegration;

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
          integrationId: integration.id,
          syncStatus: 'SYNCED',
        },
      }),
      prisma.facebookOrder.count({
        where: { integrationId: integration.id },
      }),
      prisma.facebookMessage.count({
        where: { 
          integrationId: integration.id,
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
