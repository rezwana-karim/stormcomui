/**
 * Abandoned Cart Detection Cron Job
 * 
 * Detects and marks carts as abandoned.
 * Should be called every 5-10 minutes via external cron service.
 * 
 * Security: Requires CRON_SECRET header for authorization.
 * 
 * @module api/cron/detect-abandoned/route
 */

import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { abandonmentDetectionService } from '@/lib/services/cart';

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
 * POST /api/cron/detect-abandoned
 * Detect and mark abandoned carts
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

    // Run abandonment detection
    const result = await abandonmentDetectionService.detectAbandonedCarts();

    const duration = Date.now() - startTime;

    logger.info('Abandonment detection cron completed', {
      ...result,
      durationMs: duration,
    });

    return NextResponse.json({
      success: true,
      ...result,
      durationMs: duration,
    });
  } catch (error) {
    logger.error('Abandonment detection cron failed', { error });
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
 * GET /api/cron/detect-abandoned
 * Health check for cron job
 */
export async function GET(): Promise<NextResponse> {
  return NextResponse.json({
    status: 'ok',
    job: 'detect-abandoned',
    description: 'Detects and marks abandoned carts',
    schedule: 'Every 5 minutes recommended',
  });
}
