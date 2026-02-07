/**
 * Server-Side Tracking Helpers
 * 
 * Provides helper functions for tracking Meta events from the server.
 * Supports multi-tenant stores with per-store Pixel configuration.
 * 
 * @module lib/integrations/facebook/tracking
 */

import { headers, cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { decrypt } from './encryption';
import {
  MetaConversionsAPI,
  generateEventId as generateId,
  getEventTime,
  type UserData,
  type CustomData,
  type ServerEvent,
  type ConversionsAPIResponse,
} from './conversions-api';

// ============================================================================
// Types
// ============================================================================

/**
 * Product data for tracking
 */
export interface TrackingProduct {
  /** Product ID */
  id: string;
  /** Product name */
  name: string;
  /** Product category */
  category?: string;
  /** Product brand */
  brand?: string;
  /** Price per unit */
  price: number;
  /** Quantity (default: 1) */
  quantity?: number;
}

/**
 * Cart item for tracking
 */
export interface TrackingCartItem {
  /** Product ID */
  id: string;
  /** Quantity */
  quantity: number;
  /** Price per unit */
  price: number;
  /** Product name (optional) */
  name?: string;
}

/**
 * Order data for purchase tracking
 */
export interface TrackingOrder {
  /** Order ID */
  id: string;
  /** Line items */
  items: TrackingCartItem[];
  /** Order total */
  total: number;
  /** Currency code */
  currency: string;
}

/**
 * Customer data for tracking
 */
export interface TrackingCustomer {
  /** Customer email */
  email?: string;
  /** Customer phone */
  phone?: string;
  /** Customer first name */
  firstName?: string;
  /** Customer last name */
  lastName?: string;
  /** External customer ID */
  externalId?: string;
  /** Customer address */
  address?: {
    city?: string;
    state?: string;
    zipCode?: string;
    country?: string;
  };
}

/**
 * Store tracking configuration
 */
export interface StoreTrackingConfig {
  /** Meta Pixel ID */
  pixelId: string;
  /** Access token (decrypted) */
  accessToken: string;
  /** Test event code (optional) */
  testEventCode?: string;
}

/**
 * Tracking result
 */
export interface TrackingResult {
  /** Whether tracking was successful */
  success: boolean;
  /** Event ID (for client-side deduplication) */
  eventId: string;
  /** API response (if successful) */
  response?: ConversionsAPIResponse;
  /** Error message (if failed) */
  error?: string;
}

// ============================================================================
// Cache for API instances
// ============================================================================

const apiCache = new Map<string, MetaConversionsAPI>();

/**
 * Get or create a MetaConversionsAPI instance for a store
 */
function getApiInstance(config: StoreTrackingConfig): MetaConversionsAPI {
  const cacheKey = `${config.pixelId}:${config.accessToken.slice(-8)}`;
  
  let api = apiCache.get(cacheKey);
  if (!api) {
    api = new MetaConversionsAPI({
      pixelId: config.pixelId,
      accessToken: config.accessToken,
      testEventCode: config.testEventCode,
      debug: process.env.NODE_ENV === 'development',
    });
    apiCache.set(cacheKey, api);
  }
  
  return api;
}

// ============================================================================
// User Data Extraction
// ============================================================================

/**
 * Re-export generateEventId for convenience
 */
export const generateEventId = generateId;

/**
 * Get user data from the current request context
 * Extracts IP, user agent, and Facebook cookies
 */
export async function getUserDataFromRequest(): Promise<Partial<UserData>> {
  const headersList = await headers();
  const cookieStore = await cookies();

  // Get client IP address
  // Check common headers set by proxies/load balancers
  const forwardedFor = headersList.get('x-forwarded-for');
  const realIp = headersList.get('x-real-ip');
  const cfConnectingIp = headersList.get('cf-connecting-ip'); // Cloudflare
  
  const clientIpAddress = 
    cfConnectingIp ||
    (forwardedFor ? forwardedFor.split(',')[0].trim() : null) ||
    realIp ||
    undefined;

  // Get user agent
  const clientUserAgent = headersList.get('user-agent') || undefined;

  // Get Facebook cookies
  // _fbc: Facebook Click ID (set when user clicks a Facebook ad)
  // _fbp: Facebook Browser ID (set when Pixel loads)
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
 * Merge user data from different sources
 */
export function mergeUserData(
  requestData: Partial<UserData>,
  customerData?: TrackingCustomer
): UserData {
  const userData: UserData = { ...requestData };

  if (customerData) {
    if (customerData.email) userData.email = customerData.email;
    if (customerData.phone) userData.phone = customerData.phone;
    if (customerData.firstName) userData.firstName = customerData.firstName;
    if (customerData.lastName) userData.lastName = customerData.lastName;
    if (customerData.externalId) userData.externalId = customerData.externalId;
    
    if (customerData.address) {
      if (customerData.address.city) userData.city = customerData.address.city;
      if (customerData.address.state) userData.state = customerData.address.state;
      if (customerData.address.zipCode) userData.zipCode = customerData.address.zipCode;
      if (customerData.address.country) userData.country = customerData.address.country;
    }
  }

  return userData;
}

// ============================================================================
// Store Configuration
// ============================================================================

/**
 * Get tracking configuration for a store
 * Retrieves Pixel ID and access token from FacebookIntegration
 */
export async function getStoreTrackingConfig(
  storeId: string
): Promise<StoreTrackingConfig | null> {
  try {
    const integration = await prisma.facebookIntegration.findUnique({
      where: { storeId },
      select: {
        pageId: true,
        accessToken: true,
        isActive: true,
      },
    });

    if (!integration || !integration.isActive) {
      return null;
    }

    // Decrypt the access token
    let decryptedToken: string;
    try {
      decryptedToken = decrypt(integration.accessToken);
    } catch {
      console.error(`[Tracking] Failed to decrypt token for store ${storeId}`);
      return null;
    }

    // For Meta Conversions API, we typically use the Pixel ID
    // which may be stored separately or derived from pageId
    // In this implementation, we'll use an env var or store setting
    const pixelId = process.env.META_PIXEL_ID || integration.pageId;

    if (!pixelId) {
      console.error(`[Tracking] No Pixel ID configured for store ${storeId}`);
      return null;
    }

    return {
      pixelId,
      accessToken: decryptedToken,
      testEventCode: process.env.META_TEST_EVENT_CODE,
    };
  } catch (error) {
    console.error(`[Tracking] Error getting config for store ${storeId}:`, error);
    return null;
  }
}

// ============================================================================
// Tracking Functions
// ============================================================================

/**
 * Track a page view
 */
export async function trackPageView(
  storeId: string,
  url: string,
  customer?: TrackingCustomer
): Promise<TrackingResult> {
  const eventId = generateEventId();

  try {
    const config = await getStoreTrackingConfig(storeId);
    if (!config) {
      return { success: false, eventId, error: 'Store tracking not configured' };
    }

    const requestData = await getUserDataFromRequest();
    const userData = mergeUserData(requestData, customer);

    const api = getApiInstance(config);
    const response = await api.sendEvent({
      eventName: 'PageView',
      eventTime: getEventTime(),
      eventId,
      eventSourceUrl: url,
      actionSource: 'website',
      userData,
    });

    return { success: true, eventId, response };
  } catch (error) {
    console.error('[Tracking] trackPageView error:', error);
    return {
      success: false,
      eventId,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Track viewing a product
 */
export async function trackViewContent(
  storeId: string,
  url: string,
  product: TrackingProduct,
  currency: string,
  customer?: TrackingCustomer
): Promise<TrackingResult> {
  const eventId = generateEventId();

  try {
    const config = await getStoreTrackingConfig(storeId);
    if (!config) {
      return { success: false, eventId, error: 'Store tracking not configured' };
    }

    const requestData = await getUserDataFromRequest();
    const userData = mergeUserData(requestData, customer);

    const api = getApiInstance(config);
    const response = await api.sendEvent({
      eventName: 'ViewContent',
      eventTime: getEventTime(),
      eventId,
      eventSourceUrl: url,
      actionSource: 'website',
      userData,
      customData: {
        contentIds: [product.id],
        contentType: 'product',
        contentName: product.name,
        contentCategory: product.category,
        value: product.price,
        currency,
        contents: [{
          id: product.id,
          quantity: product.quantity || 1,
          itemPrice: product.price,
          title: product.name,
          category: product.category,
          brand: product.brand,
        }],
      },
    });

    return { success: true, eventId, response };
  } catch (error) {
    console.error('[Tracking] trackViewContent error:', error);
    return {
      success: false,
      eventId,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Track adding item(s) to cart
 */
export async function trackAddToCart(
  storeId: string,
  url: string,
  items: TrackingCartItem[],
  currency: string,
  customer?: TrackingCustomer
): Promise<TrackingResult> {
  const eventId = generateEventId();

  try {
    const config = await getStoreTrackingConfig(storeId);
    if (!config) {
      return { success: false, eventId, error: 'Store tracking not configured' };
    }

    const requestData = await getUserDataFromRequest();
    const userData = mergeUserData(requestData, customer);

    const totalValue = items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
    const numItems = items.reduce((sum, item) => sum + item.quantity, 0);

    const api = getApiInstance(config);
    const response = await api.sendEvent({
      eventName: 'AddToCart',
      eventTime: getEventTime(),
      eventId,
      eventSourceUrl: url,
      actionSource: 'website',
      userData,
      customData: {
        contentIds: items.map(i => i.id),
        contentType: 'product',
        value: totalValue,
        currency,
        numItems,
        contents: items.map(item => ({
          id: item.id,
          quantity: item.quantity,
          itemPrice: item.price,
          title: item.name,
        })),
      },
    });

    return { success: true, eventId, response };
  } catch (error) {
    console.error('[Tracking] trackAddToCart error:', error);
    return {
      success: false,
      eventId,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Track checkout initiation
 */
export async function trackInitiateCheckout(
  storeId: string,
  url: string,
  items: TrackingCartItem[],
  currency: string,
  customer?: TrackingCustomer
): Promise<TrackingResult> {
  const eventId = generateEventId();

  try {
    const config = await getStoreTrackingConfig(storeId);
    if (!config) {
      return { success: false, eventId, error: 'Store tracking not configured' };
    }

    const requestData = await getUserDataFromRequest();
    const userData = mergeUserData(requestData, customer);

    const totalValue = items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
    const numItems = items.reduce((sum, item) => sum + item.quantity, 0);

    const api = getApiInstance(config);
    const response = await api.sendEvent({
      eventName: 'InitiateCheckout',
      eventTime: getEventTime(),
      eventId,
      eventSourceUrl: url,
      actionSource: 'website',
      userData,
      customData: {
        contentIds: items.map(i => i.id),
        contentType: 'product',
        value: totalValue,
        currency,
        numItems,
        contents: items.map(item => ({
          id: item.id,
          quantity: item.quantity,
          itemPrice: item.price,
          title: item.name,
        })),
      },
    });

    return { success: true, eventId, response };
  } catch (error) {
    console.error('[Tracking] trackInitiateCheckout error:', error);
    return {
      success: false,
      eventId,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Track a purchase (conversion)
 */
export async function trackPurchase(
  storeId: string,
  url: string,
  order: TrackingOrder,
  customer?: TrackingCustomer
): Promise<TrackingResult> {
  const eventId = generateEventId();

  try {
    const config = await getStoreTrackingConfig(storeId);
    if (!config) {
      return { success: false, eventId, error: 'Store tracking not configured' };
    }

    const requestData = await getUserDataFromRequest();
    const userData = mergeUserData(requestData, customer);

    const numItems = order.items.reduce((sum, item) => sum + item.quantity, 0);

    const api = getApiInstance(config);
    const response = await api.sendEvent({
      eventName: 'Purchase',
      eventTime: getEventTime(),
      eventId,
      eventSourceUrl: url,
      actionSource: 'website',
      userData,
      customData: {
        contentIds: order.items.map(i => i.id),
        contentType: 'product',
        value: order.total,
        currency: order.currency,
        numItems,
        orderId: order.id,
        status: 'completed',
        contents: order.items.map(item => ({
          id: item.id,
          quantity: item.quantity,
          itemPrice: item.price,
          title: item.name,
        })),
      },
    });

    return { success: true, eventId, response };
  } catch (error) {
    console.error('[Tracking] trackPurchase error:', error);
    return {
      success: false,
      eventId,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Track a search
 */
export async function trackSearch(
  storeId: string,
  url: string,
  searchQuery: string,
  customer?: TrackingCustomer
): Promise<TrackingResult> {
  const eventId = generateEventId();

  try {
    const config = await getStoreTrackingConfig(storeId);
    if (!config) {
      return { success: false, eventId, error: 'Store tracking not configured' };
    }

    const requestData = await getUserDataFromRequest();
    const userData = mergeUserData(requestData, customer);

    const api = getApiInstance(config);
    const response = await api.sendEvent({
      eventName: 'Search',
      eventTime: getEventTime(),
      eventId,
      eventSourceUrl: url,
      actionSource: 'website',
      userData,
      customData: {
        searchString: searchQuery,
      },
    });

    return { success: true, eventId, response };
  } catch (error) {
    console.error('[Tracking] trackSearch error:', error);
    return {
      success: false,
      eventId,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Track adding to wishlist
 */
export async function trackAddToWishlist(
  storeId: string,
  url: string,
  product: TrackingProduct,
  currency: string,
  customer?: TrackingCustomer
): Promise<TrackingResult> {
  const eventId = generateEventId();

  try {
    const config = await getStoreTrackingConfig(storeId);
    if (!config) {
      return { success: false, eventId, error: 'Store tracking not configured' };
    }

    const requestData = await getUserDataFromRequest();
    const userData = mergeUserData(requestData, customer);

    const api = getApiInstance(config);
    const response = await api.sendEvent({
      eventName: 'AddToWishlist',
      eventTime: getEventTime(),
      eventId,
      eventSourceUrl: url,
      actionSource: 'website',
      userData,
      customData: {
        contentIds: [product.id],
        contentType: 'product',
        contentName: product.name,
        contentCategory: product.category,
        value: product.price,
        currency,
      },
    });

    return { success: true, eventId, response };
  } catch (error) {
    console.error('[Tracking] trackAddToWishlist error:', error);
    return {
      success: false,
      eventId,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Track adding payment info
 */
export async function trackAddPaymentInfo(
  storeId: string,
  url: string,
  items: TrackingCartItem[],
  currency: string,
  customer?: TrackingCustomer
): Promise<TrackingResult> {
  const eventId = generateEventId();

  try {
    const config = await getStoreTrackingConfig(storeId);
    if (!config) {
      return { success: false, eventId, error: 'Store tracking not configured' };
    }

    const requestData = await getUserDataFromRequest();
    const userData = mergeUserData(requestData, customer);

    const totalValue = items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    const api = getApiInstance(config);
    const response = await api.sendEvent({
      eventName: 'AddPaymentInfo',
      eventTime: getEventTime(),
      eventId,
      eventSourceUrl: url,
      actionSource: 'website',
      userData,
      customData: {
        contentIds: items.map(i => i.id),
        contentType: 'product',
        value: totalValue,
        currency,
      },
    });

    return { success: true, eventId, response };
  } catch (error) {
    console.error('[Tracking] trackAddPaymentInfo error:', error);
    return {
      success: false,
      eventId,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Track a custom event
 */
export async function trackCustomEvent(
  storeId: string,
  url: string,
  eventName: string,
  customData?: CustomData,
  customer?: TrackingCustomer
): Promise<TrackingResult> {
  const eventId = generateEventId();

  try {
    const config = await getStoreTrackingConfig(storeId);
    if (!config) {
      return { success: false, eventId, error: 'Store tracking not configured' };
    }

    const requestData = await getUserDataFromRequest();
    const userData = mergeUserData(requestData, customer);

    const api = getApiInstance(config);
    const response = await api.sendEvent({
      eventName,
      eventTime: getEventTime(),
      eventId,
      eventSourceUrl: url,
      actionSource: 'website',
      userData,
      customData,
    });

    return { success: true, eventId, response };
  } catch (error) {
    console.error('[Tracking] trackCustomEvent error:', error);
    return {
      success: false,
      eventId,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// ============================================================================
// Direct API Access (for custom use cases)
// ============================================================================

/**
 * Send a raw event to the Conversions API
 * Use this for full control over the event payload
 */
export async function sendRawEvent(
  storeId: string,
  event: ServerEvent
): Promise<TrackingResult> {
  try {
    const config = await getStoreTrackingConfig(storeId);
    if (!config) {
      return {
        success: false,
        eventId: event.eventId,
        error: 'Store tracking not configured',
      };
    }

    const api = getApiInstance(config);
    const response = await api.sendEvent(event);

    return { success: true, eventId: event.eventId, response };
  } catch (error) {
    console.error('[Tracking] sendRawEvent error:', error);
    return {
      success: false,
      eventId: event.eventId,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Send multiple events in a batch
 */
export async function sendRawEvents(
  storeId: string,
  events: ServerEvent[]
): Promise<{
  success: boolean;
  eventIds: string[];
  response?: ConversionsAPIResponse;
  error?: string;
}> {
  const eventIds = events.map(e => e.eventId);

  try {
    const config = await getStoreTrackingConfig(storeId);
    if (!config) {
      return {
        success: false,
        eventIds,
        error: 'Store tracking not configured',
      };
    }

    const api = getApiInstance(config);
    const response = await api.sendEvents(events);

    return { success: true, eventIds, response };
  } catch (error) {
    console.error('[Tracking] sendRawEvents error:', error);
    return {
      success: false,
      eventIds,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

