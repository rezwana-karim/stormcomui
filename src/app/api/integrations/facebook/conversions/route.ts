/**
 * Facebook Conversions API Endpoint
 * 
 * Server-side event tracking endpoint for Facebook Conversions API.
 * Supports all standard e-commerce events: Purchase, AddToCart, ViewContent, etc.
 * 
 * This endpoint should be called from your frontend or server whenever
 * you want to track an event that should be sent to Meta.
 * 
 * @route POST /api/integrations/facebook/conversions
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { 
  MetaConversionsAPI, 
  type ServerEvent,
  type UserData,
  type CustomData,
  generateEventId,
  getEventTime,
} from '@/lib/integrations/facebook/conversions-api';
import { decrypt } from '@/lib/integrations/facebook/encryption';

// Environment variables
const PIXEL_ID = process.env.FACEBOOK_PIXEL_ID || '891637223731568';
const CONVERSIONS_ACCESS_TOKEN = process.env.FACEBOOK_CONVERSIONS_ACCESS_TOKEN || '';
const TEST_EVENT_CODE = process.env.FACEBOOK_TEST_EVENT_CODE; // Optional for testing

interface ConversionEventRequest {
  eventName: string;
  eventId?: string;
  eventSourceUrl?: string;
  userData: Partial<UserData>;
  customData?: Partial<CustomData>;
  storeSlug?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as ConversionEventRequest;
    
    const {
      eventName,
      eventId = generateEventId(),
      eventSourceUrl,
      userData = {},
      customData = {},
      storeSlug,
    } = body;

    if (!eventName) {
      return NextResponse.json(
        { error: 'eventName is required' },
        { status: 400 }
      );
    }

    // Get access token from store integration or use global token
    let accessToken = CONVERSIONS_ACCESS_TOKEN;
    const pixelId = PIXEL_ID;

    if (storeSlug) {
      const store = await prisma.store.findFirst({
        where: {
          OR: [
            { slug: storeSlug },
            { subdomain: storeSlug },
          ],
        },
        include: {
          facebookIntegration: true,
        },
      });

      if (store?.facebookIntegration?.isActive) {
        try {
          accessToken = decrypt(store.facebookIntegration.accessToken);
        } catch {
          // Use global token if decryption fails
          console.warn('[Conversions] Failed to decrypt store token, using global');
        }
        // Use store's pixel ID if configured
        if (store.facebookIntegration.catalogId) {
          // Note: catalogId might store pixel ID, or we use global
        }
      }
    }

    if (!accessToken) {
      console.error('[Conversions] No access token available');
      return NextResponse.json(
        { error: 'Conversions API not configured. Missing access token.' },
        { status: 500 }
      );
    }

    // Initialize Conversions API client
    const api = new MetaConversionsAPI({
      pixelId,
      accessToken,
      testEventCode: TEST_EVENT_CODE,
      debug: process.env.NODE_ENV === 'development',
    });

    // Build server event
    const serverEvent: ServerEvent = {
      eventName,
      eventTime: getEventTime(),
      eventId,
      eventSourceUrl: eventSourceUrl || request.headers.get('referer') || undefined,
      actionSource: 'website',
      userData: {
        email: userData.email,
        phone: userData.phone,
        firstName: userData.firstName,
        lastName: userData.lastName,
        city: userData.city,
        state: userData.state,
        zipCode: userData.zipCode,
        country: userData.country,
        clientIpAddress: userData.clientIpAddress || getClientIP(request),
        clientUserAgent: userData.clientUserAgent || request.headers.get('user-agent') || undefined,
        fbc: userData.fbc,
        fbp: userData.fbp,
        externalId: userData.externalId,
      },
      customData: customData as CustomData,
    };

    // Send event to Meta
    const result = await api.sendEvent(serverEvent);

    console.log('[Conversions] Event sent:', {
      eventName,
      eventId,
      eventsReceived: result.events_received,
    });

    return NextResponse.json({
      success: true,
      eventId,
      eventsReceived: result.events_received,
      messages: result.messages,
    });
  } catch (error) {
    console.error('[Conversions] Error:', error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to send conversion event',
      },
      { status: 500 }
    );
  }
}

/**
 * Track a batch of events
 */
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json() as { events: ConversionEventRequest[] };
    
    if (!body.events || !Array.isArray(body.events) || body.events.length === 0) {
      return NextResponse.json(
        { error: 'events array is required' },
        { status: 400 }
      );
    }

    if (body.events.length > 1000) {
      return NextResponse.json(
        { error: 'Maximum 1000 events per request' },
        { status: 400 }
      );
    }

    // Initialize Conversions API client
    const api = new MetaConversionsAPI({
      pixelId: PIXEL_ID,
      accessToken: CONVERSIONS_ACCESS_TOKEN,
      testEventCode: TEST_EVENT_CODE,
      debug: process.env.NODE_ENV === 'development',
    });

    // Build server events
    const serverEvents: ServerEvent[] = body.events.map((event) => ({
      eventName: event.eventName,
      eventTime: getEventTime(),
      eventId: event.eventId || generateEventId(),
      eventSourceUrl: event.eventSourceUrl,
      actionSource: 'website',
      userData: {
        email: event.userData.email,
        phone: event.userData.phone,
        firstName: event.userData.firstName,
        lastName: event.userData.lastName,
        city: event.userData.city,
        state: event.userData.state,
        zipCode: event.userData.zipCode,
        country: event.userData.country,
        clientIpAddress: event.userData.clientIpAddress || getClientIP(request),
        clientUserAgent: event.userData.clientUserAgent || request.headers.get('user-agent') || undefined,
        fbc: event.userData.fbc,
        fbp: event.userData.fbp,
        externalId: event.userData.externalId,
      },
      customData: event.customData as CustomData,
    }));

    // Send events to Meta
    const result = await api.sendEvents(serverEvents);

    console.log('[Conversions] Batch sent:', {
      count: serverEvents.length,
      eventsReceived: result.events_received,
    });

    return NextResponse.json({
      success: true,
      eventsReceived: result.events_received,
      messages: result.messages,
    });
  } catch (error) {
    console.error('[Conversions] Batch error:', error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to send batch events',
      },
      { status: 500 }
    );
  }
}

/**
 * Get client IP address from request headers
 */
function getClientIP(request: NextRequest): string | undefined {
  // Try various headers used by different proxies
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    return forwardedFor.split(',')[0].trim();
  }
  
  const realIP = request.headers.get('x-real-ip');
  if (realIP) {
    return realIP;
  }

  // Vercel specific
  const vercelIP = request.headers.get('x-vercel-forwarded-for');
  if (vercelIP) {
    return vercelIP.split(',')[0].trim();
  }

  return undefined;
}
