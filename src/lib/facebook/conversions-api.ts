/**
 * Facebook Conversions API
 * 
 * Server-side event tracking for Facebook using the Conversions API.
 * Complements client-side Pixel for better attribution.
 * 
 * @module lib/facebook/conversions-api
 */

import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { decryptIfNeeded } from '@/lib/encryption';

const CAPI_URL = 'https://graph.facebook.com/v21.0';

/**
 * Conversions API event interface
 */
export interface ConversionsAPIEvent {
  event_name: string;
  event_time: number;
  event_id: string; // For deduplication with Pixel
  event_source_url?: string;
  action_source: 'website' | 'app' | 'phone_call' | 'chat' | 'email' | 'other';
  user_data: {
    em?: string[]; // Hashed email
    ph?: string[]; // Hashed phone
    client_ip_address?: string;
    client_user_agent?: string;
    fbc?: string; // _fbc cookie
    fbp?: string; // _fbp cookie
    fn?: string[]; // Hashed first name
    ln?: string[]; // Hashed last name
    ct?: string[]; // Hashed city
    st?: string[]; // Hashed state
    zp?: string[]; // Hashed zip
    country?: string[]; // Hashed country (ISO 2-letter)
    external_id?: string[]; // Hashed user ID
  };
  custom_data?: {
    value?: number;
    currency?: string;
    content_ids?: string[];
    content_type?: string;
    contents?: Array<{
      id: string;
      quantity: number;
      item_price?: number;
    }>;
    content_name?: string;
    content_category?: string;
    num_items?: number;
    order_id?: string;
    search_string?: string;
  };
  data_processing_options?: string[];
  data_processing_options_country?: number;
  data_processing_options_state?: number;
}

/**
 * Hash a value for Facebook CAPI (SHA256, lowercase, trimmed)
 */
export function hashValue(value: string): string {
  return crypto
    .createHash('sha256')
    .update(value.toLowerCase().trim())
    .digest('hex');
}

/**
 * Generate a deterministic event ID for deduplication between Pixel and CAPI.
 * Uses a combination of event name, timestamp, and unique identifiers.
 * 
 * **Deduplication Window: 60 seconds**
 * 
 * This function rounds timestamps to the nearest 60-second boundary to create a 
 * deduplication window. This approach handles:
 * 
 * - **Network retries**: If the same event is sent multiple times within 60 seconds,
 *   it will be deduplicated by Facebook.
 * - **Client-side duplicates**: Browser refreshes or double-clicks that trigger 
 *   duplicate Pixel events will match the CAPI event ID.
 * - **Pixel + CAPI alignment**: Both client (Pixel) and server (CAPI) can generate
 *   the same event ID independently.
 * 
 * **Edge Cases:**
 * - Events sent at second 59 and second 61 will have different rounded timestamps
 *   (boundary crossing), generating different event IDs. For high-precision requirements,
 *   consider passing explicit timestamps from the client.
 * - For rate-limited scenarios, ensure client and server use synchronized time.
 * 
 * @param eventName - The event type (e.g., 'Purchase', 'AddToCart')
 * @param uniqueId - A unique identifier (order ID, product ID + user ID, etc.)
 * @param timestamp - Event timestamp in seconds (optional, uses current time if not provided)
 * @returns A deterministic 32-character hexadecimal event ID
 * 
 * @see https://developers.facebook.com/docs/marketing-api/conversions-api/deduplicate-pixel-and-server-events
 */
export function generateEventId(
  eventName: string,
  uniqueId: string,
  timestamp?: number
): string {
  const ts = timestamp || Math.floor(Date.now() / 1000);
  // Round to nearest 60-second boundary for deduplication window
  const roundedTs = Math.floor(ts / 60) * 60;
  const input = `${eventName}:${uniqueId}:${roundedTs}`;
  return crypto.createHash('sha256').update(input).digest('hex').substring(0, 32);
}

/**
 * Generate event ID for purchase events
 */
export function generatePurchaseEventId(orderId: string, timestamp?: number): string {
  return generateEventId('Purchase', orderId, timestamp);
}

/**
 * Generate event ID for add-to-cart events
 */
export function generateAddToCartEventId(
  productId: string,
  userId: string,
  timestamp?: number
): string {
  return generateEventId('AddToCart', `${productId}:${userId}`, timestamp);
}

/**
 * Generate event ID for view content events
 */
export function generateViewContentEventId(
  productId: string,
  sessionId: string,
  timestamp?: number
): string {
  return generateEventId('ViewContent', `${productId}:${sessionId}`, timestamp);
}

/**
 * Hash user data fields for CAPI
 */
export function hashUserData(data: {
  email?: string;
  phone?: string;
  firstName?: string;
  lastName?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  userId?: string;
}): ConversionsAPIEvent['user_data'] {
  const result: ConversionsAPIEvent['user_data'] = {};

  if (data.email) result.em = [hashValue(data.email)];
  if (data.phone) result.ph = [hashValue(data.phone.replace(/\D/g, ''))];
  if (data.firstName) result.fn = [hashValue(data.firstName)];
  if (data.lastName) result.ln = [hashValue(data.lastName)];
  if (data.city) result.ct = [hashValue(data.city)];
  if (data.state) result.st = [hashValue(data.state)];
  if (data.zipCode) result.zp = [hashValue(data.zipCode)];
  if (data.country) result.country = [hashValue(data.country)];
  if (data.userId) result.external_id = [hashValue(data.userId)];

  return result;
}

/**
 * US states with privacy regulations (for Limited Data Use)
 */
const LDU_STATES: Record<string, number> = {
  CA: 1000, // California
  CO: 1001, // Colorado
  CT: 1002, // Connecticut
  FL: 1003, // Florida
  OR: 1004, // Oregon
  TX: 1005, // Texas
  MT: 1006, // Montana
  DE: 1007, // Delaware
  NE: 1008, // Nebraska
  NH: 1009, // New Hampshire
  NJ: 1010, // New Jersey
  MN: 1011, // Minnesota
  MD: 1012, // Maryland
  RI: 1013, // Rhode Island
};

/**
 * Get data processing options for privacy compliance
 */
export function getDataProcessingOptions(userState?: string): {
  data_processing_options: string[];
  data_processing_options_country?: number;
  data_processing_options_state?: number;
} {
  if (userState && LDU_STATES[userState.toUpperCase()]) {
    return {
      data_processing_options: ['LDU'],
      data_processing_options_country: 1, // USA
      data_processing_options_state: LDU_STATES[userState.toUpperCase()],
    };
  }
  return { data_processing_options: [] };
}

/**
 * Send event to Facebook Conversions API
 */
export async function sendConversionsAPIEvent(
  pixelId: string,
  accessToken: string,
  events: ConversionsAPIEvent[]
): Promise<{
  events_received: number;
  messages?: string[];
  fbtrace_id?: string;
}> {
  const response = await fetch(`${CAPI_URL}/${pixelId}/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      access_token: accessToken,
      data: events,
    }),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error?.message || 'Conversions API error');
  }

  return result;
}

/**
 * Track a purchase event via Conversions API
 */
export async function trackPurchaseCAPI(params: {
  storeId: string;
  orderId: string;
  value: number;
  currency: string;
  contentIds: string[];
  contents: Array<{ id: string; quantity: number; item_price?: number }>;
  email?: string;
  phone?: string;
  firstName?: string;
  lastName?: string;
  eventId: string;
  eventSourceUrl?: string;
  clientIp?: string;
  clientUserAgent?: string;
  fbc?: string;
  fbp?: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    // Get store's Facebook integration
    const integration = await prisma.facebookIntegration.findFirst({
      where: { storeId: params.storeId },
    });

    if (!integration?.pixelId || !integration.pageAccessToken) {
      return { success: false, error: 'Pixel ID or access token not configured' };
    }

    const accessToken = decryptIfNeeded(integration.pageAccessToken);

    const event: ConversionsAPIEvent = {
      event_name: 'Purchase',
      event_time: Math.floor(Date.now() / 1000),
      event_id: params.eventId,
      event_source_url: params.eventSourceUrl,
      action_source: 'website',
      user_data: {
        ...hashUserData({
          email: params.email,
          phone: params.phone,
          firstName: params.firstName,
          lastName: params.lastName,
        }),
        client_ip_address: params.clientIp,
        client_user_agent: params.clientUserAgent,
        fbc: params.fbc,
        fbp: params.fbp,
      },
      custom_data: {
        value: params.value,
        currency: params.currency,
        content_ids: params.contentIds,
        content_type: 'product',
        contents: params.contents,
        num_items: params.contents.length,
        order_id: params.orderId,
      },
      ...getDataProcessingOptions(),
    };

    await sendConversionsAPIEvent(integration.pixelId, accessToken, [event]);
    return { success: true };
  } catch (error) {
    console.error('CAPI Purchase tracking error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Track an AddToCart event via Conversions API
 */
export async function trackAddToCartCAPI(params: {
  storeId: string;
  value: number;
  currency: string;
  contentIds: string[];
  email?: string;
  eventId: string;
  eventSourceUrl?: string;
  clientIp?: string;
  clientUserAgent?: string;
  fbc?: string;
  fbp?: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const integration = await prisma.facebookIntegration.findFirst({
      where: { storeId: params.storeId },
    });

    if (!integration?.pixelId || !integration.pageAccessToken) {
      return { success: false, error: 'Pixel ID or access token not configured' };
    }

    const accessToken = decryptIfNeeded(integration.pageAccessToken);

    const event: ConversionsAPIEvent = {
      event_name: 'AddToCart',
      event_time: Math.floor(Date.now() / 1000),
      event_id: params.eventId,
      event_source_url: params.eventSourceUrl,
      action_source: 'website',
      user_data: {
        ...hashUserData({ email: params.email }),
        client_ip_address: params.clientIp,
        client_user_agent: params.clientUserAgent,
        fbc: params.fbc,
        fbp: params.fbp,
      },
      custom_data: {
        value: params.value,
        currency: params.currency,
        content_ids: params.contentIds,
        content_type: 'product',
      },
      ...getDataProcessingOptions(),
    };

    await sendConversionsAPIEvent(integration.pixelId, accessToken, [event]);
    return { success: true };
  } catch (error) {
    console.error('CAPI AddToCart tracking error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Track a ViewContent event via Conversions API
 */
export async function trackViewContentCAPI(params: {
  storeId: string;
  contentId: string;
  contentName?: string;
  contentCategory?: string;
  value?: number;
  currency?: string;
  eventId: string;
  eventSourceUrl?: string;
  clientIp?: string;
  clientUserAgent?: string;
  fbc?: string;
  fbp?: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const integration = await prisma.facebookIntegration.findFirst({
      where: { storeId: params.storeId },
    });

    if (!integration?.pixelId || !integration.pageAccessToken) {
      return { success: false, error: 'Pixel ID or access token not configured' };
    }

    const accessToken = decryptIfNeeded(integration.pageAccessToken);

    const event: ConversionsAPIEvent = {
      event_name: 'ViewContent',
      event_time: Math.floor(Date.now() / 1000),
      event_id: params.eventId,
      event_source_url: params.eventSourceUrl,
      action_source: 'website',
      user_data: {
        client_ip_address: params.clientIp,
        client_user_agent: params.clientUserAgent,
        fbc: params.fbc,
        fbp: params.fbp,
      },
      custom_data: {
        content_ids: [params.contentId],
        content_type: 'product',
        content_name: params.contentName,
        content_category: params.contentCategory,
        value: params.value,
        currency: params.currency,
      },
      ...getDataProcessingOptions(),
    };

    await sendConversionsAPIEvent(integration.pixelId, accessToken, [event]);
    return { success: true };
  } catch (error) {
    console.error('CAPI ViewContent tracking error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}
