/**
 * Server-Side Tracking API Route
 * 
 * Receives tracking events from the client and forwards them to the
 * Meta Conversions API with server-side data (IP, user agent).
 * 
 * @module app/api/tracking/route
 */

import { NextRequest, NextResponse } from 'next/server';
import { headers, cookies } from 'next/headers';
import {
  MetaConversionsAPI,
  getEventTime,
  type ServerEvent,
  type UserData,
  type CustomData,
} from '@/lib/integrations/facebook/conversions-api';
import { getStoreTrackingConfig } from '@/lib/integrations/facebook/tracking';

// ============================================================================
// Types
// ============================================================================

/**
 * Event payload from client
 */
interface ClientEvent {
  /** Event name */
  eventName: string;
  /** Unique event ID (for deduplication with Pixel) */
  eventId: string;
  /** URL where event occurred */
  eventSourceUrl: string;
  /** Store ID for multi-tenant support */
  storeId: string;
  /** Custom event data */
  customData?: CustomData;
  /** User data (email, phone, etc.) - will be hashed */
  userData?: Partial<UserData>;
}

/**
 * Request body structure
 */
interface TrackingRequestBody {
  events: ClientEvent[];
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get server-side user data from request
 */
async function getServerUserData(request: NextRequest): Promise<Partial<UserData>> {
  const headersList = await headers();
  const cookieStore = await cookies();

  // Get client IP from various headers
  const forwardedFor = headersList.get('x-forwarded-for');
  const realIp = headersList.get('x-real-ip');
  const cfConnectingIp = headersList.get('cf-connecting-ip');
  
  // Also check request headers directly for Vercel/Edge cases
  const vercelIp = request.headers.get('x-vercel-ip');
  
  const clientIpAddress =
    cfConnectingIp ||
    vercelIp ||
    (forwardedFor ? forwardedFor.split(',')[0].trim() : null) ||
    realIp ||
    undefined;

  // Get user agent
  const clientUserAgent =
    headersList.get('user-agent') ||
    request.headers.get('user-agent') ||
    undefined;

  // Get Facebook cookies
  const fbc = cookieStore.get('_fbc')?.value;
  const fbp = cookieStore.get('_fbp')?.value;

  return {
    clientIpAddress,
    clientUserAgent,
    fbc,
    fbp,
  };
}

/**
 * Validate event payload
 */
function validateEvent(event: ClientEvent): { valid: boolean; error?: string } {
  if (!event.eventName) {
    return { valid: false, error: 'eventName is required' };
  }
  if (!event.eventId) {
    return { valid: false, error: 'eventId is required' };
  }
  if (!event.eventSourceUrl) {
    return { valid: false, error: 'eventSourceUrl is required' };
  }
  if (!event.storeId) {
    return { valid: false, error: 'storeId is required' };
  }
  return { valid: true };
}

// ============================================================================
// API Route Handler
// ============================================================================

/**
 * POST /api/tracking
 * 
 * Receives events from client-side tracking and forwards to Conversions API.
 * Automatically adds server-side user data (IP, user agent, cookies).
 * 
 * @example
 * ```typescript
 * // Client-side usage
 * await fetch('/api/tracking', {
 *   method: 'POST',
 *   headers: { 'Content-Type': 'application/json' },
 *   body: JSON.stringify({
 *     events: [{
 *       eventName: 'ViewContent',
 *       eventId: '1234567890_abc12345',
 *       eventSourceUrl: 'https://mystore.com/products/123',
 *       storeId: 'store_abc123',
 *       customData: {
 *         contentIds: ['product_123'],
 *         contentType: 'product',
 *         value: 29.99,
 *         currency: 'USD',
 *       },
 *       userData: {
 *         email: 'customer@example.com', // Will be hashed
 *       },
 *     }],
 *   }),
 * });
 * ```
 */
export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const body: TrackingRequestBody = await request.json();

    if (!body.events || !Array.isArray(body.events) || body.events.length === 0) {
      return NextResponse.json(
        { error: 'events array is required and must not be empty' },
        { status: 400 }
      );
    }

    // Limit batch size
    if (body.events.length > 100) {
      return NextResponse.json(
        { error: 'Maximum 100 events per request' },
        { status: 400 }
      );
    }

    // Validate all events
    for (const event of body.events) {
      const validation = validateEvent(event);
      if (!validation.valid) {
        return NextResponse.json(
          { error: `Invalid event: ${validation.error}` },
          { status: 400 }
        );
      }
    }

    // Get server-side user data
    const serverUserData = await getServerUserData(request);

    // Group events by store ID
    const eventsByStore = new Map<string, ClientEvent[]>();
    for (const event of body.events) {
      const storeEvents = eventsByStore.get(event.storeId) || [];
      storeEvents.push(event);
      eventsByStore.set(event.storeId, storeEvents);
    }

    // Process events for each store
    const results: Array<{
      storeId: string;
      success: boolean;
      eventsReceived?: number;
      error?: string;
    }> = [];

    for (const [storeId, storeEvents] of Array.from(eventsByStore.entries())) {
      try {
        // Get store tracking config
        const config = await getStoreTrackingConfig(storeId);
        
        if (!config) {
          results.push({
            storeId,
            success: false,
            error: 'Store tracking not configured',
          });
          continue;
        }

        // Create API instance
        const api = new MetaConversionsAPI({
          pixelId: config.pixelId,
          accessToken: config.accessToken,
          testEventCode: config.testEventCode,
          debug: process.env.NODE_ENV === 'development',
        });

        // Build server events
        const serverEvents: ServerEvent[] = storeEvents.map(event => ({
          eventName: event.eventName,
          eventTime: getEventTime(),
          eventId: event.eventId,
          eventSourceUrl: event.eventSourceUrl,
          actionSource: 'website' as const,
          userData: {
            ...serverUserData,
            ...event.userData,
          },
          customData: event.customData,
        }));

        // Send events
        const response = await api.sendEvents(serverEvents);

        results.push({
          storeId,
          success: true,
          eventsReceived: response.events_received,
        });
      } catch (error) {
        console.error(`[Tracking API] Error for store ${storeId}:`, error);
        results.push({
          storeId,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    // Determine overall status
    const allSuccessful = results.every(r => r.success);
    const someSuccessful = results.some(r => r.success);

    return NextResponse.json(
      {
        success: allSuccessful,
        partial: !allSuccessful && someSuccessful,
        results,
      },
      { status: allSuccessful ? 200 : someSuccessful ? 207 : 500 }
    );
  } catch (error) {
    console.error('[Tracking API] Error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/tracking
 * 
 * Health check endpoint
 */
export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'Meta Conversions API Tracking',
    timestamp: new Date().toISOString(),
  });
}

/**
 * OPTIONS /api/tracking
 * 
 * CORS preflight handler
 */
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400',
    },
  });
}

