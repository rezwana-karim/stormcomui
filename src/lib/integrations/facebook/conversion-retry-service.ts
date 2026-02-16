/**
 * Conversion Event Retry Service
 * 
 * Handles retry logic for failed conversion events using exponential backoff.
 * Processes events from the retry queue and updates their status.
 * 
 * @module lib/integrations/facebook/conversion-retry-service
 */

import { prisma } from '@/lib/prisma';
import { ConversionEventStatus, type ConversionEvent } from '@prisma/client';
import {
  MetaConversionsAPI,
  type ServerEvent,
  type UserData,
  type CustomData,
  ConversionsAPIException,
} from './conversions-api';
import { decrypt } from './encryption';

// Environment variables
const PIXEL_ID = process.env.FACEBOOK_PIXEL_ID || '891637223731568';
const CONVERSIONS_ACCESS_TOKEN = process.env.FACEBOOK_CONVERSIONS_ACCESS_TOKEN || '';
const TEST_EVENT_CODE = process.env.FACEBOOK_TEST_EVENT_CODE;

/**
 * Retry intervals in milliseconds (exponential backoff)
 * Retry 1: 1 minute
 * Retry 2: 5 minutes
 * Retry 3: 30 minutes
 */
const RETRY_INTERVALS_MS = [
  60 * 1000,       // 1 minute
  5 * 60 * 1000,   // 5 minutes
  30 * 60 * 1000,  // 30 minutes
];

/**
 * Default max retries
 */
const DEFAULT_MAX_RETRIES = 3;

/**
 * Batch size for processing retry queue
 */
const RETRY_BATCH_SIZE = 50;

export interface RetryResult {
  eventId: string;
  success: boolean;
  status: ConversionEventStatus;
  error?: string;
}

export interface RetryQueueStats {
  pending: number;
  failed: number;
  exhausted: number;
  retryable: number;
}

/**
 * Calculate the next retry time based on retry count
 */
export function calculateNextRetryAt(retryCount: number): Date {
  const intervalIndex = Math.min(retryCount, RETRY_INTERVALS_MS.length - 1);
  const intervalMs = RETRY_INTERVALS_MS[intervalIndex];
  return new Date(Date.now() + intervalMs);
}

/**
 * Get events that are eligible for retry
 * (status = FAILED and nextRetryAt <= now and retryCount < maxRetries)
 */
export async function getRetryableEvents(limit: number = RETRY_BATCH_SIZE): Promise<ConversionEvent[]> {
  const now = new Date();
  
  return prisma.conversionEvent.findMany({
    where: {
      status: ConversionEventStatus.FAILED,
      retryCount: { lt: DEFAULT_MAX_RETRIES },
      OR: [
        { nextRetryAt: { lte: now } },
        { nextRetryAt: null },
      ],
    },
    orderBy: { createdAt: 'asc' },
    take: limit,
    include: {
      integration: true,
    },
  });
}

/**
 * Get statistics about the retry queue
 */
export async function getRetryQueueStats(): Promise<RetryQueueStats> {
  const now = new Date();
  
  const [pending, failed, exhausted, retryable] = await Promise.all([
    prisma.conversionEvent.count({
      where: { status: ConversionEventStatus.PENDING },
    }),
    prisma.conversionEvent.count({
      where: { status: ConversionEventStatus.FAILED },
    }),
    prisma.conversionEvent.count({
      where: { status: ConversionEventStatus.EXHAUSTED },
    }),
    prisma.conversionEvent.count({
      where: {
        status: ConversionEventStatus.FAILED,
        retryCount: { lt: DEFAULT_MAX_RETRIES },
        OR: [
          { nextRetryAt: { lte: now } },
          { nextRetryAt: null },
        ],
      },
    }),
  ]);
  
  return { pending, failed, exhausted, retryable };
}

/**
 * Process a single retry event
 */
async function processRetryEvent(
  event: ConversionEvent & { integration: { accessToken: string; catalogId: string | null } | null }
): Promise<RetryResult> {
  const eventId = event.eventId;
  
  try {
    // Get access token (from integration or global)
    let accessToken = CONVERSIONS_ACCESS_TOKEN;
    
    if (event.integration?.accessToken) {
      try {
        accessToken = decrypt(event.integration.accessToken);
      } catch {
        console.warn(`[RetryService] Failed to decrypt token for event ${eventId}, using global`);
      }
    }
    
    if (!accessToken) {
      throw new Error('No access token available');
    }
    
    // Initialize Conversions API client
    const api = new MetaConversionsAPI({
      pixelId: PIXEL_ID,
      accessToken,
      testEventCode: TEST_EVENT_CODE,
      debug: process.env.NODE_ENV === 'development',
    });
    
    // Parse stored user/custom data
    const userData: UserData = JSON.parse(event.userData || '{}');
    const customData: CustomData | undefined = event.customData 
      ? JSON.parse(event.customData) 
      : undefined;
    
    // Build server event
    const serverEvent: ServerEvent = {
      eventName: event.eventName,
      eventTime: event.eventTime,
      eventId: event.eventId,
      eventSourceUrl: event.eventSourceUrl || undefined,
      actionSource: event.actionSource as ServerEvent['actionSource'],
      userData,
      customData,
    };
    
    // Send event to Meta
    const result = await api.sendEvent(serverEvent);
    
    // Update event as SENT
    await prisma.conversionEvent.update({
      where: { id: event.id },
      data: {
        status: ConversionEventStatus.SENT,
        sentAt: new Date(),
        response: JSON.stringify(result),
        errorMessage: null,
        errorCode: null,
        lastRetryAt: new Date(),
        updatedAt: new Date(),
      },
    });
    
    console.log(`[RetryService] Event ${eventId} sent successfully on retry ${event.retryCount + 1}`);
    
    return {
      eventId,
      success: true,
      status: ConversionEventStatus.SENT,
    };
  } catch (error) {
    const newRetryCount = event.retryCount + 1;
    const isExhausted = newRetryCount >= (event.maxRetries || DEFAULT_MAX_RETRIES);
    
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    let errorCode: number | undefined;
    let fbtraceId: string | undefined;
    
    if (error instanceof ConversionsAPIException) {
      errorCode = error.code;
      fbtraceId = error.fbtrace_id;
    }
    
    // Update event status
    const newStatus = isExhausted 
      ? ConversionEventStatus.EXHAUSTED 
      : ConversionEventStatus.FAILED;
    
    await prisma.conversionEvent.update({
      where: { id: event.id },
      data: {
        status: newStatus,
        retryCount: newRetryCount,
        lastRetryAt: new Date(),
        nextRetryAt: isExhausted ? null : calculateNextRetryAt(newRetryCount),
        errorMessage,
        errorCode,
        fbtraceId,
        updatedAt: new Date(),
      },
    });
    
    console.error(`[RetryService] Event ${eventId} retry ${newRetryCount} failed: ${errorMessage}`);
    
    return {
      eventId,
      success: false,
      status: newStatus,
      error: errorMessage,
    };
  }
}

/**
 * Process the entire retry queue
 * Returns results for all processed events
 */
export async function processRetryQueue(
  limit: number = RETRY_BATCH_SIZE
): Promise<{
  processed: number;
  successful: number;
  failed: number;
  exhausted: number;
  results: RetryResult[];
}> {
  const events = await getRetryableEvents(limit);
  
  if (events.length === 0) {
    return {
      processed: 0,
      successful: 0,
      failed: 0,
      exhausted: 0,
      results: [],
    };
  }
  
  console.log(`[RetryService] Processing ${events.length} events from retry queue`);
  
  const results: RetryResult[] = [];
  let successful = 0;
  let failed = 0;
  let exhausted = 0;
  
  // Process events sequentially to respect rate limits
  for (const event of events) {
    const result = await processRetryEvent(event as ConversionEvent & { integration: { accessToken: string; catalogId: string | null } | null });
    results.push(result);
    
    if (result.success) {
      successful++;
    } else if (result.status === ConversionEventStatus.EXHAUSTED) {
      exhausted++;
    } else {
      failed++;
    }
    
    // Add small delay between events to avoid rate limits
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  console.log(`[RetryService] Processed ${events.length} events: ${successful} sent, ${failed} failed, ${exhausted} exhausted`);
  
  return {
    processed: events.length,
    successful,
    failed,
    exhausted,
    results,
  };
}

/**
 * Mark an event as exhausted (no more retries)
 */
export async function markEventExhausted(eventId: string, reason?: string): Promise<void> {
  await prisma.conversionEvent.update({
    where: { eventId },
    data: {
      status: ConversionEventStatus.EXHAUSTED,
      errorMessage: reason || 'Manually marked as exhausted',
      nextRetryAt: null,
      updatedAt: new Date(),
    },
  });
}

/**
 * Reset an exhausted event to allow retries again
 */
export async function resetEventForRetry(eventId: string): Promise<void> {
  await prisma.conversionEvent.update({
    where: { eventId },
    data: {
      status: ConversionEventStatus.FAILED,
      retryCount: 0,
      nextRetryAt: new Date(),
      updatedAt: new Date(),
    },
  });
}

/**
 * Clean up old events (older than specified days)
 * Safe to call periodically to prevent table growth
 */
export async function cleanupOldEvents(
  olderThanDays: number = 30,
  statuses: ConversionEventStatus[] = [
    ConversionEventStatus.SENT,
    ConversionEventStatus.DUPLICATE,
    ConversionEventStatus.EXHAUSTED,
  ]
): Promise<number> {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);
  
  const result = await prisma.conversionEvent.deleteMany({
    where: {
      status: { in: statuses },
      createdAt: { lt: cutoffDate },
    },
  });
  
  console.log(`[RetryService] Cleaned up ${result.count} old events`);
  
  return result.count;
}

