'use client';

/**
 * Meta Tracking Hook
 * 
 * Client-side React hook for tracking events via both Meta Pixel (browser)
 * and Conversions API (server). Uses the same event_id for deduplication.
 * 
 * @module hooks/useMetaTracking
 */

import { useCallback, useRef } from 'react';

// ============================================================================
// Types
// ============================================================================

/**
 * Product data for tracking
 */
export interface MetaTrackingProduct {
  /** Product ID */
  id: string;
  /** Product name */
  name: string;
  /** Product category */
  category?: string;
  /** Product price */
  price: number;
  /** Product brand */
  brand?: string;
  /** Quantity (default: 1) */
  quantity?: number;
}

/**
 * Cart item for tracking
 */
export interface MetaTrackingCartItem {
  /** Product ID */
  id: string;
  /** Quantity */
  quantity: number;
  /** Price per unit */
  price: number;
  /** Product name */
  name?: string;
}

/**
 * Order data for purchase tracking
 */
export interface MetaTrackingOrder {
  /** Order ID */
  id: string;
  /** Line items */
  items: MetaTrackingCartItem[];
  /** Order total */
  total: number;
  /** Currency code */
  currency: string;
}

/**
 * Customer data (will be hashed on server)
 */
export interface MetaTrackingCustomer {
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
}

/**
 * Hook configuration
 */
export interface UseMetaTrackingConfig {
  /** Store ID for multi-tenant support */
  storeId: string;
  /** Default currency code */
  currency?: string;
  /** Enable debug logging */
  debug?: boolean;
  /** Disable Pixel tracking (CAPI only) */
  disablePixel?: boolean;
  /** Disable CAPI tracking (Pixel only) */
  disableCAPI?: boolean;
}

/**
 * Tracking result
 */
export interface TrackingResult {
  /** Event ID used */
  eventId: string;
  /** Whether Pixel tracking was called */
  pixelTracked: boolean;
  /** Whether CAPI tracking was called */
  capiTracked: boolean;
  /** CAPI response (if successful) */
  capiResponse?: {
    success: boolean;
    eventsReceived?: number;
    error?: string;
  };
}

// ============================================================================
// Global Type Declaration for Meta Pixel
// ============================================================================

declare global {
  interface Window {
    fbq?: (
      action: 'init' | 'track' | 'trackCustom' | 'trackSingle' | 'trackSingleCustom' | 'consent',
      eventNameOrPixelId: string,
      params?: Record<string, unknown>,
      eventData?: { eventID?: string }
    ) => void;
    _fbq?: unknown;
  }
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Generate a unique event ID for deduplication
 */
function generateEventId(): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 10);
  return `${timestamp}_${random}`;
}

/**
 * Check if Meta Pixel is loaded
 */
function isPixelLoaded(): boolean {
  return typeof window !== 'undefined' && typeof window.fbq === 'function';
}

/**
 * Track event via Meta Pixel
 */
function trackPixelEvent(
  eventName: string,
  params: Record<string, unknown>,
  eventId: string
): boolean {
  if (!isPixelLoaded()) {
    return false;
  }

  try {
    // Use eventID for deduplication with CAPI
    window.fbq!('track', eventName, params, { eventID: eventId });
    return true;
  } catch (error) {
    console.error('[MetaTracking] Pixel error:', error);
    return false;
  }
}

/**
 * Track custom event via Meta Pixel
 */
function trackPixelCustomEvent(
  eventName: string,
  params: Record<string, unknown>,
  eventId: string
): boolean {
  if (!isPixelLoaded()) {
    return false;
  }

  try {
    window.fbq!('trackCustom', eventName, params, { eventID: eventId });
    return true;
  } catch (error) {
    console.error('[MetaTracking] Pixel custom event error:', error);
    return false;
  }
}

/**
 * Send event to server-side Conversions API
 */
async function sendToConversionsAPI(event: {
  eventName: string;
  eventId: string;
  eventSourceUrl: string;
  storeId: string;
  customData?: Record<string, unknown>;
  userData?: Record<string, unknown>;
}): Promise<{
  success: boolean;
  eventsReceived?: number;
  error?: string;
}> {
  try {
    const response = await fetch('/api/tracking', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        events: [event],
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      return {
        success: false,
        error: error.message || error.error || 'Request failed',
      };
    }

    const data = await response.json();
    const storeResult = data.results?.[0];

    return {
      success: storeResult?.success ?? data.success,
      eventsReceived: storeResult?.eventsReceived,
      error: storeResult?.error,
    };
  } catch (error) {
    console.error('[MetaTracking] CAPI error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
}

// ============================================================================
// Hook Implementation
// ============================================================================

/**
 * React hook for Meta event tracking
 * 
 * Tracks events via both Meta Pixel (client-side) and Conversions API
 * (server-side) using the same event_id for proper deduplication.
 * 
 * @example
 * ```tsx
 * function ProductPage({ product }) {
 *   const { trackViewContent, trackAddToCart } = useMetaTracking({
 *     storeId: 'store_abc123',
 *     currency: 'USD',
 *   });
 * 
 *   useEffect(() => {
 *     trackViewContent(product);
 *   }, [product.id]);
 * 
 *   const handleAddToCart = () => {
 *     trackAddToCart([{ id: product.id, quantity: 1, price: product.price }]);
 *     // ... add to cart logic
 *   };
 * 
 *   return <button onClick={handleAddToCart}>Add to Cart</button>;
 * }
 * ```
 */
export function useMetaTracking(config: UseMetaTrackingConfig) {
  const { storeId, currency = 'USD', debug = false, disablePixel = false, disableCAPI = false } = config;
  
  // Prevent duplicate tracking with refs
  const lastEventRef = useRef<{ name: string; id: string; time: number } | null>(null);

  /**
   * Log debug messages
   */
  const log = useCallback(
    (message: string, data?: unknown) => {
      if (debug) {
        console.log(`[MetaTracking] ${message}`, data ?? '');
      }
    },
    [debug]
  );

  /**
   * Core tracking function
   */
  const track = useCallback(
    async (
      eventName: string,
      pixelParams: Record<string, unknown>,
      capiCustomData?: Record<string, unknown>,
      userData?: MetaTrackingCustomer,
      isCustomEvent = false
    ): Promise<TrackingResult> => {
      const eventId = generateEventId();
      const eventSourceUrl = typeof window !== 'undefined' ? window.location.href : '';

      // Prevent rapid duplicate events
      const now = Date.now();
      if (
        lastEventRef.current &&
        lastEventRef.current.name === eventName &&
        now - lastEventRef.current.time < 500
      ) {
        log('Skipping duplicate event', { eventName, lastId: lastEventRef.current.id });
        return {
          eventId: lastEventRef.current.id,
          pixelTracked: false,
          capiTracked: false,
        };
      }
      lastEventRef.current = { name: eventName, id: eventId, time: now };

      log(`Tracking ${eventName}`, { eventId, pixelParams, capiCustomData });

      // Track via Pixel
      let pixelTracked = false;
      if (!disablePixel) {
        if (isCustomEvent) {
          pixelTracked = trackPixelCustomEvent(eventName, pixelParams, eventId);
        } else {
          pixelTracked = trackPixelEvent(eventName, pixelParams, eventId);
        }
        log('Pixel tracked:', pixelTracked);
      }

      // Track via CAPI
      let capiResponse: TrackingResult['capiResponse'];
      let capiTracked = false;
      if (!disableCAPI) {
        capiResponse = await sendToConversionsAPI({
          eventName,
          eventId,
          eventSourceUrl,
          storeId,
          customData: capiCustomData,
          userData: userData
            ? {
                email: userData.email,
                phone: userData.phone,
                firstName: userData.firstName,
                lastName: userData.lastName,
                externalId: userData.externalId,
              }
            : undefined,
        });
        capiTracked = capiResponse.success;
        log('CAPI tracked:', capiResponse);
      }

      return {
        eventId,
        pixelTracked,
        capiTracked,
        capiResponse,
      };
    },
    [storeId, disablePixel, disableCAPI, log]
  );

  // ========================================================================
  // Standard Event Trackers
  // ========================================================================

  /**
   * Track page view
   */
  const trackPageView = useCallback(
    async (customer?: MetaTrackingCustomer): Promise<TrackingResult> => {
      return track('PageView', {}, {}, customer);
    },
    [track]
  );

  /**
   * Track viewing a product
   */
  const trackViewContent = useCallback(
    async (
      product: MetaTrackingProduct,
      customer?: MetaTrackingCustomer
    ): Promise<TrackingResult> => {
      const pixelParams = {
        content_ids: [product.id],
        content_type: 'product',
        content_name: product.name,
        content_category: product.category,
        value: product.price,
        currency,
      };

      const capiData = {
        contentIds: [product.id],
        contentType: 'product' as const,
        contentName: product.name,
        contentCategory: product.category,
        value: product.price,
        currency,
        contents: [
          {
            id: product.id,
            quantity: product.quantity || 1,
            itemPrice: product.price,
            title: product.name,
            category: product.category,
            brand: product.brand,
          },
        ],
      };

      return track('ViewContent', pixelParams, capiData, customer);
    },
    [track, currency]
  );

  /**
   * Track adding item(s) to cart
   */
  const trackAddToCart = useCallback(
    async (
      items: MetaTrackingCartItem[],
      customer?: MetaTrackingCustomer
    ): Promise<TrackingResult> => {
      const totalValue = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const numItems = items.reduce((sum, item) => sum + item.quantity, 0);

      const pixelParams = {
        content_ids: items.map(i => i.id),
        content_type: 'product',
        value: totalValue,
        currency,
        num_items: numItems,
      };

      const capiData = {
        contentIds: items.map(i => i.id),
        contentType: 'product' as const,
        value: totalValue,
        currency,
        numItems,
        contents: items.map(item => ({
          id: item.id,
          quantity: item.quantity,
          itemPrice: item.price,
          title: item.name,
        })),
      };

      return track('AddToCart', pixelParams, capiData, customer);
    },
    [track, currency]
  );

  /**
   * Track checkout initiation
   */
  const trackInitiateCheckout = useCallback(
    async (
      items: MetaTrackingCartItem[],
      customer?: MetaTrackingCustomer
    ): Promise<TrackingResult> => {
      const totalValue = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const numItems = items.reduce((sum, item) => sum + item.quantity, 0);

      const pixelParams = {
        content_ids: items.map(i => i.id),
        content_type: 'product',
        value: totalValue,
        currency,
        num_items: numItems,
      };

      const capiData = {
        contentIds: items.map(i => i.id),
        contentType: 'product' as const,
        value: totalValue,
        currency,
        numItems,
        contents: items.map(item => ({
          id: item.id,
          quantity: item.quantity,
          itemPrice: item.price,
          title: item.name,
        })),
      };

      return track('InitiateCheckout', pixelParams, capiData, customer);
    },
    [track, currency]
  );

  /**
   * Track a purchase
   */
  const trackPurchase = useCallback(
    async (
      order: MetaTrackingOrder,
      customer?: MetaTrackingCustomer
    ): Promise<TrackingResult> => {
      const numItems = order.items.reduce((sum, item) => sum + item.quantity, 0);

      const pixelParams = {
        content_ids: order.items.map(i => i.id),
        content_type: 'product',
        value: order.total,
        currency: order.currency,
        num_items: numItems,
        order_id: order.id,
      };

      const capiData = {
        contentIds: order.items.map(i => i.id),
        contentType: 'product' as const,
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
      };

      return track('Purchase', pixelParams, capiData, customer);
    },
    [track]
  );

  /**
   * Track a search
   */
  const trackSearch = useCallback(
    async (
      searchQuery: string,
      customer?: MetaTrackingCustomer
    ): Promise<TrackingResult> => {
      const pixelParams = {
        search_string: searchQuery,
      };

      const capiData = {
        searchString: searchQuery,
      };

      return track('Search', pixelParams, capiData, customer);
    },
    [track]
  );

  /**
   * Track adding to wishlist
   */
  const trackAddToWishlist = useCallback(
    async (
      product: MetaTrackingProduct,
      customer?: MetaTrackingCustomer
    ): Promise<TrackingResult> => {
      const pixelParams = {
        content_ids: [product.id],
        content_type: 'product',
        content_name: product.name,
        content_category: product.category,
        value: product.price,
        currency,
      };

      const capiData = {
        contentIds: [product.id],
        contentType: 'product' as const,
        contentName: product.name,
        contentCategory: product.category,
        value: product.price,
        currency,
      };

      return track('AddToWishlist', pixelParams, capiData, customer);
    },
    [track, currency]
  );

  /**
   * Track adding payment info
   */
  const trackAddPaymentInfo = useCallback(
    async (
      items: MetaTrackingCartItem[],
      customer?: MetaTrackingCustomer
    ): Promise<TrackingResult> => {
      const totalValue = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

      const pixelParams = {
        content_ids: items.map(i => i.id),
        content_type: 'product',
        value: totalValue,
        currency,
      };

      const capiData = {
        contentIds: items.map(i => i.id),
        contentType: 'product' as const,
        value: totalValue,
        currency,
      };

      return track('AddPaymentInfo', pixelParams, capiData, customer);
    },
    [track, currency]
  );

  /**
   * Track a custom event
   */
  const trackCustomEvent = useCallback(
    async (
      eventName: string,
      params: Record<string, unknown>,
      customer?: MetaTrackingCustomer
    ): Promise<TrackingResult> => {
      return track(eventName, params, params, customer, true);
    },
    [track]
  );

  /**
   * Track lead generation
   */
  const trackLead = useCallback(
    async (
      value?: number,
      customer?: MetaTrackingCustomer
    ): Promise<TrackingResult> => {
      const pixelParams: Record<string, unknown> = {};
      const capiData: Record<string, unknown> = {};

      if (value !== undefined) {
        pixelParams.value = value;
        pixelParams.currency = currency;
        capiData.value = value;
        capiData.currency = currency;
      }

      return track('Lead', pixelParams, capiData, customer);
    },
    [track, currency]
  );

  /**
   * Track registration completion
   */
  const trackCompleteRegistration = useCallback(
    async (
      customer?: MetaTrackingCustomer
    ): Promise<TrackingResult> => {
      return track('CompleteRegistration', {}, {}, customer);
    },
    [track]
  );

  return {
    // Standard events
    trackPageView,
    trackViewContent,
    trackAddToCart,
    trackInitiateCheckout,
    trackPurchase,
    trackSearch,
    trackAddToWishlist,
    trackAddPaymentInfo,
    trackLead,
    trackCompleteRegistration,
    // Custom events
    trackCustomEvent,
    // Utilities
    isPixelLoaded,
    generateEventId,
  };
}

export default useMetaTracking;

