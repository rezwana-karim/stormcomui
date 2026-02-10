/**
 * Facebook Conversions API Endpoint
 * 
 * Server-side event tracking endpoint for Facebook Conversions API.
 * Supports all standard e-commerce events: Purchase, AddToCart, ViewContent, etc.
 * 
 * Features:
 * - Event persistence for auditing and retry
 * - Deduplication by eventId to prevent double-tracking
 * - Automatic retry queue for failed events
 * 
 * @route GET /api/integrations/facebook/conversions - List events with pagination
 * @route POST /api/integrations/facebook/conversions - Send single event
 * @route PUT /api/integrations/facebook/conversions - Send batch events
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ConversionEventStatus } from '@prisma/client';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { 
  MetaConversionsAPI, 
  type ServerEvent,
  type UserData,
  type CustomData,
  generateEventId,
  getEventTime,
  ConversionsAPIException,
} from '@/lib/integrations/facebook/conversions-api';
import { decrypt } from '@/lib/integrations/facebook/encryption';
import { calculateNextRetryAt } from '@/lib/integrations/facebook/conversion-retry-service';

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

/**
 * GET: List conversion events with pagination and filtering
 * 
 * Query params:
 * - page: Page number (default: 1)
 * - limit: Items per page (default: 20, max: 100)
 * - status: Filter by status (PENDING, SENT, FAILED, DUPLICATE, EXHAUSTED)
 * - eventName: Filter by event name
 * - search: Search in eventId
 * - startDate: Filter events after this date
 * - endDate: Filter events before this date
 */
export async function GET(request: NextRequest) {
  try {
    // Verify authentication and get user context
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user's organization for multi-tenancy filtering
    const membership = await prisma.Membership.findFirst({
      where: {
        userId: session.user.id,
        role: { in: ['OWNER', 'ADMIN'] },
      },
      include: {
        organization: {
          include: {
            store: {
              select: {
                id: true,
                facebookIntegration: {
                  select: {
                    id: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!membership?.Organization) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
    }

    const organizationId = membership.organizationId;
    const integrationId = membership.Organization.Store?.facebookIntegration?.id;

    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20')));
    const status = searchParams.get('status') as ConversionEventStatus | null;
    const eventName = searchParams.get('eventName');
    const search = searchParams.get('search');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    // Build where clause with multi-tenancy filtering
    const where: Record<string, unknown> = {
      OR: [
        { organizationId },
        { integrationId: integrationId || undefined },
      ],
    };

    if (status) {
      where.status = status;
    }

    if (eventName) {
      where.eventName = eventName;
    }

    if (search) {
      where.eventId = { contains: search };
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        (where.createdAt as Record<string, unknown>).gte = new Date(startDate);
      }
      if (endDate) {
        (where.createdAt as Record<string, unknown>).lte = new Date(endDate);
      }
    }

    // Get total count with tenant filtering
    const totalCount = await prisma.conversionEvent.count({ where });

    // Get events with pagination
    const events = await prisma.conversionEvent.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        eventName: true,
        eventId: true,
        eventTime: true,
        eventSourceUrl: true,
        actionSource: true,
        status: true,
        retryCount: true,
        maxRetries: true,
        nextRetryAt: true,
        sentAt: true,
        lastRetryAt: true,
        errorMessage: true,
        errorCode: true,
        fbtraceId: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // Get aggregate stats with tenant filtering
    const tenantWhere = {
      OR: [
        { organizationId },
        { integrationId: integrationId || undefined },
      ],
    };
    
    const [sent, failed, pending, exhausted, duplicate] = await Promise.all([
      prisma.conversionEvent.count({ where: { ...tenantWhere, status: ConversionEventStatus.SENT } }),
      prisma.conversionEvent.count({ where: { ...tenantWhere, status: ConversionEventStatus.FAILED } }),
      prisma.conversionEvent.count({ where: { ...tenantWhere, status: ConversionEventStatus.PENDING } }),
      prisma.conversionEvent.count({ where: { ...tenantWhere, status: ConversionEventStatus.EXHAUSTED } }),
      prisma.conversionEvent.count({ where: { ...tenantWhere, status: ConversionEventStatus.DUPLICATE } }),
    ]);

    // Get event names for filter dropdown with tenant filtering
    const eventNames = await prisma.conversionEvent.groupBy({
      by: ['eventName'],
      where: tenantWhere,
      _count: { eventName: true },
      orderBy: { _count: { eventName: 'desc' } },
      take: 20,
    });

    return NextResponse.json({
      success: true,
      events,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit),
        hasMore: page * limit < totalCount,
      },
      stats: {
        sent,
        failed,
        pending,
        exhausted,
        duplicate,
        total: sent + failed + pending + exhausted + duplicate,
      },
      eventNames: eventNames.map(e => ({
        name: e.eventName,
        count: e._count.eventName,
      })),
    });
  } catch (error) {
    console.error('[Conversions] List error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to list events',
      },
      { status: 500 }
    );
  }
}

/**
 * Send a single conversion event with persistence and deduplication
 */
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

    // Get access token and integration info from store
    let accessToken = CONVERSIONS_ACCESS_TOKEN;
    const pixelId = PIXEL_ID;
    let integrationId: string | undefined;
    let organizationId: string | undefined;

    if (storeSlug) {
      const store = await prisma.Store.findFirst({
        where: {
          OR: [
            { slug: storeSlug },
            { subdomain: storeSlug },
          ],
        },
        include: {
          facebookIntegration: true,
          organization: true,
        },
      });

      if (store?.facebookIntegration?.isActive) {
        integrationId = store.facebookIntegration.id;
        organizationId = store.organizationId;
        
        try {
          accessToken = decrypt(store.facebookIntegration.accessToken);
        } catch {
          // Use global token if decryption fails
          console.warn('[Conversions] Failed to decrypt store token, using global');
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

    // =========================================================================
    // DEDUPLICATION CHECK
    // =========================================================================
    const existingEvent = await prisma.conversionEvent.findUnique({
      where: { eventId },
    });

    if (existingEvent) {
      // If already successfully sent, return success with duplicate flag
      if (existingEvent.status === ConversionEventStatus.SENT) {
        console.log('[Conversions] Duplicate event detected (already sent):', eventId);
        return NextResponse.json({
          success: true,
          eventId,
          duplicate: true,
          originalSentAt: existingEvent.sentAt,
          eventsReceived: 1,
        });
      }
      
      // If marked as duplicate, return success with duplicate flag
      if (existingEvent.status === ConversionEventStatus.DUPLICATE) {
        console.log('[Conversions] Duplicate event detected:', eventId);
        return NextResponse.json({
          success: true,
          eventId,
          duplicate: true,
          eventsReceived: 0,
        });
      }
      
      // If pending or failed, we'll retry sending below
      console.log(`[Conversions] Event ${eventId} exists with status ${existingEvent.status}, will retry`);
    }

    // Build user data object (raw values - API class will hash)
    const userDataObj: UserData = {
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
    };

    const eventTime = getEventTime();
    const eventSourceUrlFinal = eventSourceUrl || request.headers.get('referer') || undefined;

    // =========================================================================
    // PERSIST EVENT (if new)
    // =========================================================================
    let conversionEvent;
    
    if (!existingEvent) {
      conversionEvent = await prisma.conversionEvent.create({
        data: {
          integrationId,
          organizationId,
          eventName,
          eventTime,
          eventId,
          eventSourceUrl: eventSourceUrlFinal,
          actionSource: 'website',
          userData: JSON.stringify(userDataObj),
          customData: customData ? JSON.stringify(customData) : null,
          status: ConversionEventStatus.PENDING,
          retryCount: 0,
          maxRetries: 3,
        },
      });
      console.log('[Conversions] Event persisted:', eventId);
    } else {
      conversionEvent = existingEvent;
    }

    // =========================================================================
    // SEND TO META API
    // =========================================================================
    try {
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
        eventTime,
        eventId,
        eventSourceUrl: eventSourceUrlFinal,
        actionSource: 'website',
        userData: userDataObj,
        customData: customData as CustomData,
      };

      // Send event to Meta
      const result = await api.sendEvent(serverEvent);

      // Update event status to SENT
      await prisma.conversionEvent.update({
        where: { id: conversionEvent.id },
        data: {
          status: ConversionEventStatus.SENT,
          sentAt: new Date(),
          response: JSON.stringify(result),
          errorMessage: null,
          errorCode: null,
          updatedAt: new Date(),
        },
      });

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
        persisted: true,
      });
    } catch (error) {
      // Handle send failure - update status for retry queue
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      let errorCode: number | undefined;
      let fbtraceId: string | undefined;

      if (error instanceof ConversionsAPIException) {
        errorCode = error.code;
        fbtraceId = error.fbtrace_id;
      }

      // Update event status to FAILED with retry scheduling
      await prisma.conversionEvent.update({
        where: { id: conversionEvent.id },
        data: {
          status: ConversionEventStatus.FAILED,
          errorMessage,
          errorCode,
          fbtraceId,
          nextRetryAt: calculateNextRetryAt(conversionEvent.retryCount),
          updatedAt: new Date(),
        },
      });

      console.error('[Conversions] Event send failed (queued for retry):', {
        eventId,
        error: errorMessage,
        retryCount: conversionEvent.retryCount,
      });

      // Return 202 Accepted - event is persisted and will be retried
      return NextResponse.json(
        {
          success: false,
          eventId,
          error: errorMessage,
          persisted: true,
          willRetry: true,
          retryCount: conversionEvent.retryCount,
        },
        { status: 202 }
      );
    }
  } catch (error) {
    console.error('[Conversions] Error:', error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to process conversion event',
        persisted: false,
      },
      { status: 500 }
    );
  }
}

/**
 * Track a batch of events with persistence and deduplication
 */
export async function PUT(request: NextRequest) {
  try {
    // Verify authentication and get user context
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user's organization and integration for multi-tenancy
    const membership = await prisma.Membership.findFirst({
      where: {
        userId: session.user.id,
        role: { in: ['OWNER', 'ADMIN'] },
      },
      include: {
        organization: {
          include: {
            store: {
              select: {
                id: true,
                facebookIntegration: {
                  select: {
                    id: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!membership?.Organization) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
    }

    const organizationId = membership.organizationId;
    const integrationId = membership.Organization.Store?.facebookIntegration?.id;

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

    const eventTime = getEventTime();
    const clientIP = getClientIP(request);
    const clientUserAgent = request.headers.get('user-agent') || undefined;

    // Process each event for persistence and deduplication
    const processedEvents: {
      eventId: string;
      status: 'new' | 'duplicate' | 'retry';
      dbId?: string;
    }[] = [];

    const eventsToSend: ServerEvent[] = [];

    for (const event of body.events) {
      const eventId = event.eventId || generateEventId();
      
      // Check for duplicate within user's organization
      const existingEvent = await prisma.conversionEvent.findFirst({
        where: { 
          eventId,
          OR: [
            { organizationId },
            { integrationId: integrationId || undefined },
          ],
        },
      });

      if (existingEvent) {
        if (existingEvent.status === ConversionEventStatus.SENT) {
          processedEvents.push({ eventId, status: 'duplicate' });
          continue;
        }
        processedEvents.push({ eventId, status: 'retry', dbId: existingEvent.id });
      } else {
        // Create new event record with multi-tenancy fields
        const newEvent = await prisma.conversionEvent.create({
          data: {
            organizationId,
            integrationId,
            eventName: event.eventName,
            eventTime,
            eventId,
            eventSourceUrl: event.eventSourceUrl,
            actionSource: 'website',
            userData: JSON.stringify(event.userData),
            customData: event.customData ? JSON.stringify(event.customData) : null,
            status: ConversionEventStatus.PENDING,
            retryCount: 0,
            maxRetries: 3,
          },
        });
        processedEvents.push({ eventId, status: 'new', dbId: newEvent.id });
      }

      // Build server event for sending
      eventsToSend.push({
        eventName: event.eventName,
        eventTime,
        eventId,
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
          clientIpAddress: event.userData.clientIpAddress || clientIP,
          clientUserAgent: event.userData.clientUserAgent || clientUserAgent,
          fbc: event.userData.fbc,
          fbp: event.userData.fbp,
          externalId: event.userData.externalId,
        },
        customData: event.customData as CustomData,
      });
    }

    // If all events were duplicates, return early
    const duplicateCount = processedEvents.filter(e => e.status === 'duplicate').length;
    if (duplicateCount === body.events.length) {
      return NextResponse.json({
        success: true,
        eventsReceived: 0,
        duplicates: duplicateCount,
        message: 'All events were duplicates',
      });
    }

    // Initialize Conversions API client
    const api = new MetaConversionsAPI({
      pixelId: PIXEL_ID,
      accessToken: CONVERSIONS_ACCESS_TOKEN,
      testEventCode: TEST_EVENT_CODE,
      debug: process.env.NODE_ENV === 'development',
    });

    // Send events to Meta
    const result = await api.sendEvents(eventsToSend);

    // Update all sent events to SENT status
    const sentEventIds = processedEvents
      .filter(e => e.status !== 'duplicate' && e.dbId)
      .map(e => e.dbId!);

    if (sentEventIds.length > 0) {
      await prisma.conversionEvent.updateMany({
        where: { id: { in: sentEventIds } },
        data: {
          status: ConversionEventStatus.SENT,
          sentAt: new Date(),
          response: JSON.stringify(result),
          updatedAt: new Date(),
        },
      });
    }

    console.log('[Conversions] Batch sent:', {
      total: body.events.length,
      sent: eventsToSend.length,
      duplicates: duplicateCount,
      eventsReceived: result.events_received,
    });

    return NextResponse.json({
      success: true,
      eventsReceived: result.events_received,
      persisted: sentEventIds.length,
      duplicates: duplicateCount,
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

