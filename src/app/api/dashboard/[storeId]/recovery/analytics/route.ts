/**
 * Recovery Analytics API
 * 
 * Provides analytics data for vendor dashboards.
 * 
 * @module api/dashboard/[storeId]/recovery/analytics/route
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { recoveryAnalyticsService } from '@/lib/services/cart';

// ============================================================================
// Type Definitions
// ============================================================================

interface RouteContext {
  params: Promise<{
    storeId: string;
  }>;
}

// ============================================================================
// Authorization Helper
// ============================================================================

async function authorizeStoreAccess(
  storeId: string,
  userId: string
): Promise<{ authorized: boolean; error?: string }> {
  const membership = await prisma.membership.findFirst({
    where: {
      userId,
      organization: {
        Store: {
          some: { id: storeId },
        },
      },
      role: { in: ['OWNER', 'ADMIN'] },
    },
  });

  if (!membership) {
    return { authorized: false, error: 'Unauthorized access to store' };
  }

  return { authorized: true };
}

// ============================================================================
// API Handler
// ============================================================================

/**
 * GET /api/dashboard/[storeId]/recovery/analytics
 * Get recovery analytics for a store
 * 
 * Query params:
 * - startDate: ISO date string (required)
 * - endDate: ISO date string (required)
 * - view: 'overview' | 'funnel' | 'realtime' (default: 'overview')
 */
export async function GET(
  request: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  try {
    // Authenticate
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { storeId } = await context.params;

    // Authorize store access
    const authResult = await authorizeStoreAccess(storeId, session.user.id);
    if (!authResult.authorized) {
      return NextResponse.json(
        { success: false, error: authResult.error },
        { status: 403 }
      );
    }

    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const view = searchParams.get('view') || 'overview';
    const startDateParam = searchParams.get('startDate');
    const endDateParam = searchParams.get('endDate');

    // Handle realtime view (no date params needed)
    if (view === 'realtime') {
      const realtimeData = await recoveryAnalyticsService.getRealTimeMetrics(storeId);
      return NextResponse.json({
        success: true,
        data: realtimeData,
      });
    }

    // Validate date parameters for other views
    if (!startDateParam || !endDateParam) {
      return NextResponse.json(
        { success: false, error: 'startDate and endDate are required' },
        { status: 400 }
      );
    }

    const startDate = new Date(startDateParam);
    const endDate = new Date(endDateParam);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      return NextResponse.json(
        { success: false, error: 'Invalid date format' },
        { status: 400 }
      );
    }

    // Get data based on view
    let data;
    switch (view) {
      case 'overview':
        data = await recoveryAnalyticsService.getVendorMetrics(storeId, startDate, endDate);
        break;
      case 'funnel':
        data = await recoveryAnalyticsService.getFunnelData(storeId, startDate, endDate);
        break;
      default:
        return NextResponse.json(
          { success: false, error: 'Invalid view parameter' },
          { status: 400 }
        );
    }

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error) {
    logger.error('Failed to fetch recovery analytics', { error });
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to fetch analytics',
      },
      { status: 500 }
    );
  }
}
