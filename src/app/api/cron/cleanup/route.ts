/**
 * Cleanup Cron Job
 * 
 * Cleans up expired carts and tokens.
 * Should be called every hour or daily via external cron service.
 * 
 * Security: Requires CRON_SECRET header for authorization.
 * 
 * @module api/cron/cleanup/route
 */

import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { cartService, recoveryTokenService } from '@/lib/services/cart';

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
 * POST /api/cron/cleanup
 * Clean up expired carts and tokens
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

    // Clean up expired carts
    const expiredCarts = await cartService.cleanupExpiredCarts();

    // Clean up expired tokens
    const expiredTokens = await recoveryTokenService.cleanupExpiredTokens();

    const duration = Date.now() - startTime;

    logger.info('Cleanup cron completed', {
      expiredCarts,
      expiredTokens,
      durationMs: duration,
    });

    return NextResponse.json({
      success: true,
      expiredCarts,
      expiredTokens,
      durationMs: duration,
    });
  } catch (error) {
    logger.error('Cleanup cron failed', { error });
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
 * GET /api/cron/cleanup
 * Health check for cron job
 */
export async function GET(): Promise<NextResponse> {
  return NextResponse.json({
    status: 'ok',
    job: 'cleanup',
    description: 'Cleans up expired carts and recovery tokens',
    schedule: 'Every hour recommended',
  });
}
