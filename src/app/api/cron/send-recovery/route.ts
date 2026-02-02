/**
 * Recovery Messages Cron Job
 * 
 * Sends recovery messages to abandoned cart users.
 * Should be called every 5-10 minutes via external cron service.
 * 
 * Security: Requires CRON_SECRET header for authorization.
 * 
 * @module api/cron/send-recovery/route
 */

import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { recoveryOrchestrationService, messengerRecoveryService } from '@/lib/services/cart';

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
 * POST /api/cron/send-recovery
 * Process and send recovery messages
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

    // Process recoveries for all enabled vendors
    const result = await recoveryOrchestrationService.processRecoveries();

    // Also retry failed messages
    const retryResult = await messengerRecoveryService.retryFailedMessages();

    const duration = Date.now() - startTime;

    logger.info('Recovery sending cron completed', {
      ...result,
      retries: retryResult,
      durationMs: duration,
    });

    return NextResponse.json({
      success: true,
      ...result,
      retries: retryResult,
      durationMs: duration,
    });
  } catch (error) {
    logger.error('Recovery sending cron failed', { error });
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
 * GET /api/cron/send-recovery
 * Health check for cron job
 */
export async function GET(): Promise<NextResponse> {
  return NextResponse.json({
    status: 'ok',
    job: 'send-recovery',
    description: 'Sends recovery messages to abandoned cart users',
    schedule: 'Every 5 minutes recommended',
  });
}
