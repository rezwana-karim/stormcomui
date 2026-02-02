/**
 * Analytics Aggregation Cron Job
 * 
 * Aggregates daily recovery analytics for all vendors.
 * Should be called once per day (e.g., at 00:05 UTC).
 * 
 * Security: Requires CRON_SECRET header for authorization.
 * 
 * @module api/cron/aggregate-analytics/route
 */

import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { recoveryAnalyticsService } from '@/lib/services/cart';

// ============================================================================
// Security
// ============================================================================

const CRON_SECRET = process.env.CRON_SECRET;

function validateCronSecret(request: NextRequest): boolean {
  if (!CRON_SECRET) {
    // In development, allow without secret
    return process.env.NODE_ENV === 'development';
  }

  const authHeader = request.headers.get('authorization');
  if (!authHeader) {
    return false;
  }

  const [type, token] = authHeader.split(' ');
  if (type !== 'Bearer' || token !== CRON_SECRET) {
    return false;
  }

  return true;
}

// ============================================================================
// API Handler
// ============================================================================

/**
 * POST /api/cron/aggregate-analytics
 * Aggregate daily analytics for all stores
 * 
 * Query params:
 * - date: Optional ISO date string (defaults to yesterday)
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  // Validate authorization
  if (!validateCronSecret(request)) {
    logger.warn('Unauthorized cron job attempt', {
      ip: request.headers.get('x-forwarded-for'),
    });
    return NextResponse.json(
      { success: false, error: 'Unauthorized' },
      { status: 401 }
    );
  }

  try {
    const startTime = Date.now();

    // Get target date from query params or use yesterday
    const { searchParams } = new URL(request.url);
    const dateParam = searchParams.get('date');

    let targetDate: Date;
    if (dateParam) {
      targetDate = new Date(dateParam);
      if (isNaN(targetDate.getTime())) {
        return NextResponse.json(
          { success: false, error: 'Invalid date format' },
          { status: 400 }
        );
      }
    } else {
      // Default to yesterday
      targetDate = new Date();
      targetDate.setDate(targetDate.getDate() - 1);
    }

    logger.info('Starting analytics aggregation', {
      targetDate: targetDate.toISOString(),
    });

    // Aggregate metrics
    await recoveryAnalyticsService.aggregateDailyMetrics(targetDate);

    const duration = Date.now() - startTime;

    logger.info('Analytics aggregation completed', {
      targetDate: targetDate.toISOString(),
      durationMs: duration,
    });

    return NextResponse.json({
      success: true,
      targetDate: targetDate.toISOString(),
      durationMs: duration,
    });
  } catch (error) {
    logger.error('Analytics aggregation failed', { error });
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/cron/aggregate-analytics
 * Health check for cron job
 */
export async function GET(): Promise<NextResponse> {
  return NextResponse.json({
    status: 'ok',
    job: 'aggregate-analytics',
    description: 'Aggregates daily recovery analytics for all vendors',
    schedule: 'Daily at 00:05 UTC recommended',
  });
}
