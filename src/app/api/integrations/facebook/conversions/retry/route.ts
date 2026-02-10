/**
 * Conversion Events Retry Queue API
 * 
 * Processes failed conversion events from the retry queue.
 * Can be called by a cron job or manually triggered.
 * 
 * @route POST /api/integrations/facebook/conversions/retry
 * @route GET /api/integrations/facebook/conversions/retry (stats only)
 */

import { NextRequest, NextResponse } from 'next/server';
import { 
  processRetryQueue, 
  getRetryQueueStats,
  cleanupOldEvents,
} from '@/lib/integrations/facebook/conversion-retry-service';

// Secret for cron job authentication (should match CRON_SECRET env var)
const CRON_SECRET = process.env.CRON_SECRET;

/**
 * GET: Get retry queue statistics
 */
export async function GET(request: NextRequest) {
  try {
    // Optional: Verify cron secret for protected access
    const authHeader = request.headers.get('authorization');
    if (CRON_SECRET && authHeader !== `Bearer ${CRON_SECRET}`) {
      // Allow unauthenticated access for stats (read-only)
      // In production, you may want to restrict this
    }

    const stats = await getRetryQueueStats();

    return NextResponse.json({
      success: true,
      stats,
      message: `${stats.retryable} events ready for retry`,
    });
  } catch (error) {
    console.error('[RetryQueue] Stats error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get queue stats',
      },
      { status: 500 }
    );
  }
}

/**
 * POST: Process the retry queue
 * 
 * Request body (optional):
 * {
 *   limit?: number,      // Max events to process (default: 50)
 *   cleanup?: boolean,   // Also cleanup old events (default: false)
 *   cleanupDays?: number // Days to keep (default: 30)
 * }
 */
export async function POST(request: NextRequest) {
  try {
    // Verify cron secret for processing
    const authHeader = request.headers.get('authorization');
    if (CRON_SECRET && authHeader !== `Bearer ${CRON_SECRET}`) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Parse optional body
    let limit = 50;
    let cleanup = false;
    let cleanupDays = 30;

    try {
      const body = await request.json();
      if (body.limit && typeof body.limit === 'number') {
        limit = Math.min(Math.max(body.limit, 1), 200); // 1-200
      }
      if (typeof body.cleanup === 'boolean') {
        cleanup = body.cleanup;
      }
      if (body.cleanupDays && typeof body.cleanupDays === 'number') {
        cleanupDays = Math.max(body.cleanupDays, 1);
      }
    } catch {
      // Empty or invalid body is fine, use defaults
    }

    console.log(`[RetryQueue] Processing up to ${limit} events...`);

    // Process retry queue
    const result = await processRetryQueue(limit);

    // Optional cleanup
    let cleanedUp = 0;
    if (cleanup) {
      cleanedUp = await cleanupOldEvents(cleanupDays);
    }

    // Get updated stats
    const stats = await getRetryQueueStats();

    return NextResponse.json({
      success: true,
      ...result,
      cleanedUp,
      stats,
    });
  } catch (error) {
    console.error('[RetryQueue] Processing error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to process retry queue',
      },
      { status: 500 }
    );
  }
}

