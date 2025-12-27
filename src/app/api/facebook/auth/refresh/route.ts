/**
 * Facebook Token Refresh API
 * 
 * Endpoint for refreshing Facebook page access tokens.
 * Tokens expire after 60 days - this should be called proactively (7 days before).
 * 
 * POST /api/facebook/auth/refresh - Refresh token for a specific integration
 * GET /api/facebook/auth/refresh - Check all integrations for tokens needing refresh
 * 
 * @module api/facebook/auth/refresh
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { encryptIfNeeded, decryptIfNeeded } from '@/lib/encryption';

const FACEBOOK_GRAPH_API_BASE = 'https://graph.facebook.com/v21.0';

// Refresh tokens that expire within this many days
const REFRESH_THRESHOLD_DAYS = 7;

/**
 * Token refresh result
 */
interface RefreshResult {
  integrationId: string;
  storeId: string;
  storeName: string;
  success: boolean;
  message: string;
  newExpiresAt?: string;
}

/**
 * GET /api/facebook/auth/refresh
 * 
 * Check all integrations and return those needing refresh.
 * Can be called by cron job or admin to monitor token health.
 */
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Find all integrations for this user's organizations
    const integrations = await prisma.facebookIntegration.findMany({
      where: {
        store: {
          organization: {
            memberships: {
              some: { userId: session.user.id },
            },
          },
        },
        isActive: true,
      },
      include: {
        store: {
          select: { id: true, name: true },
        },
      },
    });

    const now = new Date();
    const thresholdDate = new Date(now.getTime() + REFRESH_THRESHOLD_DAYS * 24 * 60 * 60 * 1000);

    const results = integrations.map(integration => {
      const tokenExpiresAt = integration.tokenExpiresAt;
      const isExpired = tokenExpiresAt ? tokenExpiresAt < now : false;
      const needsRefresh = tokenExpiresAt 
        ? tokenExpiresAt < thresholdDate 
        : true; // No expiry date = needs refresh to set one

      return {
        integrationId: integration.id,
        storeId: integration.storeId,
        storeName: integration.store.name,
        pageName: integration.pageName,
        isActive: integration.isActive,
        tokenExpiresAt: tokenExpiresAt?.toISOString() || null,
        isExpired,
        needsRefresh,
        daysUntilExpiry: tokenExpiresAt 
          ? Math.round((tokenExpiresAt.getTime() - now.getTime()) / (24 * 60 * 60 * 1000))
          : null,
      };
    });

    const needsRefreshCount = results.filter(r => r.needsRefresh).length;
    const expiredCount = results.filter(r => r.isExpired).length;

    return NextResponse.json({
      total: results.length,
      needsRefresh: needsRefreshCount,
      expired: expiredCount,
      healthy: results.length - needsRefreshCount,
      integrations: results,
    });
  } catch (error) {
    console.error('Token health check error:', error);
    return NextResponse.json(
      { error: 'Failed to check token health' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/facebook/auth/refresh
 * 
 * Refresh token for a specific integration or all that need refresh.
 * 
 * Body:
 * - integrationId?: string - Specific integration to refresh
 * - refreshAll?: boolean - Refresh all integrations needing refresh
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { integrationId, refreshAll = false } = body;

    // Get integrations to refresh
    let integrations;

    if (integrationId) {
      // Specific integration
      const integration = await prisma.facebookIntegration.findFirst({
        where: {
          id: integrationId,
          store: {
            organization: {
              memberships: {
                some: { userId: session.user.id },
              },
            },
          },
        },
        include: {
          store: { select: { id: true, name: true } },
        },
      });

      if (!integration) {
        return NextResponse.json({ error: 'Integration not found' }, { status: 404 });
      }

      integrations = [integration];
    } else if (refreshAll) {
      // All integrations needing refresh
      const now = new Date();
      const thresholdDate = new Date(now.getTime() + REFRESH_THRESHOLD_DAYS * 24 * 60 * 60 * 1000);

      integrations = await prisma.facebookIntegration.findMany({
        where: {
          store: {
            organization: {
              memberships: {
                some: { userId: session.user.id },
              },
            },
          },
          isActive: true,
          OR: [
            { tokenExpiresAt: { lte: thresholdDate } },
            { tokenExpiresAt: null },
          ],
        },
        include: {
          store: { select: { id: true, name: true } },
        },
      });
    } else {
      return NextResponse.json(
        { error: 'Provide integrationId or set refreshAll to true' },
        { status: 400 }
      );
    }

    const results: RefreshResult[] = [];

    for (const integration of integrations) {
      try {
        // Decrypt current token
        const currentToken = decryptIfNeeded(integration.pageAccessToken);

        // Exchange for long-lived token using Facebook API
        const refreshUrl = new URL(`${FACEBOOK_GRAPH_API_BASE}/oauth/access_token`);
        refreshUrl.searchParams.append('grant_type', 'fb_exchange_token');
        refreshUrl.searchParams.append('client_id', process.env.FACEBOOK_APP_ID || '');
        refreshUrl.searchParams.append('client_secret', process.env.FACEBOOK_APP_SECRET || '');
        refreshUrl.searchParams.append('fb_exchange_token', currentToken);

        const response = await fetch(refreshUrl.toString());
        const data = await response.json();

        if (!response.ok || data.error) {
          throw new Error(data.error?.message || 'Token refresh failed');
        }

        // Calculate new expiry date (60 days for long-lived tokens)
        const expiresIn = data.expires_in || 5184000; // Default 60 days
        const newExpiresAt = new Date(Date.now() + expiresIn * 1000);

        // Encrypt and store new token
        const encryptedToken = encryptIfNeeded(data.access_token);

        await prisma.facebookIntegration.update({
          where: { id: integration.id },
          data: {
            pageAccessToken: encryptedToken,
            tokenExpiresAt: newExpiresAt,
            updatedAt: new Date(),
          },
        });

        results.push({
          integrationId: integration.id,
          storeId: integration.storeId,
          storeName: integration.store.name,
          success: true,
          message: 'Token refreshed successfully',
          newExpiresAt: newExpiresAt.toISOString(),
        });
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error(`Token refresh failed for ${integration.id}:`, errorMessage);

        results.push({
          integrationId: integration.id,
          storeId: integration.storeId,
          storeName: integration.store.name,
          success: false,
          message: errorMessage,
        });
      }
    }

    const successCount = results.filter(r => r.success).length;
    const failureCount = results.filter(r => !r.success).length;

    return NextResponse.json({
      success: failureCount === 0,
      refreshed: successCount,
      failed: failureCount,
      results,
    });
  } catch (error) {
    console.error('Token refresh error:', error);
    return NextResponse.json(
      { error: 'Failed to refresh tokens' },
      { status: 500 }
    );
  }
}
