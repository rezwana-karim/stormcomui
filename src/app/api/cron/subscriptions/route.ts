/**
 * POST /api/cron/subscriptions
 * Background job endpoint for subscription lifecycle automation.
 * Secured by CRON_SECRET header. Designed for Vercel Cron or similar scheduler.
 *
 * Jobs executed:
 * - Expire trials that have passed their end date
 * - Transition expiring subscriptions to grace period
 * - Expire grace periods and block access
 * - Send expiry reminder notifications (5, 2, 0 days)
 * - Retry failed payments with exponential backoff
 * - Apply scheduled plan downgrades
 * - Process auto-renewals
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  processExpiredTrials,
  processExpiringSubscriptions,
  processGracePeriodExpiry,
  sendExpiryReminders,
  retryFailedPayments,
  processScheduledDowngrades,
  processAutoRenewals,
} from '@/lib/subscription';

/**
 * Constant-time string comparison to prevent timing attacks
 */
function constantTimeCompare(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }
  
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  
  return result === 0;
}

export async function POST(request: NextRequest) {
  // Use consistent Bearer token authentication with constant-time comparison
  const authHeader = request.headers.get('authorization');

  if (!process.env.CRON_SECRET) {
    console.warn('[cron/subscriptions] CRON_SECRET not configured');
    return NextResponse.json({ error: 'Cron not configured' }, { status: 503 });
  }

  const expectedSecret = `Bearer ${process.env.CRON_SECRET}`;
  
  // Constant-time comparison to prevent timing attacks
  if (!authHeader || !constantTimeCompare(authHeader, expectedSecret)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const results: Record<string, { success: boolean; error?: string }> = {};

  const jobs = [
    { name: 'expiredTrials', fn: processExpiredTrials },
    { name: 'expiringSubscriptions', fn: processExpiringSubscriptions },
    { name: 'gracePeriodExpiry', fn: processGracePeriodExpiry },
    { name: 'expiryReminders', fn: sendExpiryReminders },
    { name: 'failedPaymentRetries', fn: retryFailedPayments },
    { name: 'scheduledDowngrades', fn: processScheduledDowngrades },
    { name: 'autoRenewals', fn: processAutoRenewals },
  ];

  for (const job of jobs) {
    try {
      await job.fn();
      results[job.name] = { success: true };
    } catch (e) {
      console.error(`[cron/subscriptions] ${job.name} failed:`, e);
      results[job.name] = {
        success: false,
        error: e instanceof Error ? e.message : 'Unknown error',
      };
    }
  }

  return NextResponse.json({
    executedAt: new Date().toISOString(),
    results,
  });
}
