'use client';

/**
 * Meta Pixel Component
 * 
 * Adds Meta (Facebook) Pixel tracking to your storefront.
 * Supports both standard pixel events and Conversions API integration.
 * 
 * @module components/integrations/facebook/meta-pixel
 * @see https://developers.facebook.com/docs/meta-pixel/get-started
 */

import Script from 'next/script';
import { useEffect, useCallback } from 'react';

// Types for fbq function
type StandardEvent = 
  | 'PageView'
  | 'ViewContent'
  | 'Search'
  | 'AddToCart'
  | 'AddToWishlist'
  | 'InitiateCheckout'
  | 'AddPaymentInfo'
  | 'Purchase'
  | 'Lead'
  | 'CompleteRegistration'
  | 'Contact'
  | 'CustomizeProduct'
  | 'Donate'
  | 'FindLocation'
  | 'Schedule'
  | 'StartTrial'
  | 'SubmitApplication'
  | 'Subscribe';

interface CustomData {
  content_ids?: string[];
  content_name?: string;
  content_type?: string;
  content_category?: string;
  contents?: Array<{
    id: string;
    quantity: number;
    item_price?: number;
  }>;
  currency?: string;
  value?: number;
  num_items?: number;
  search_string?: string;
  status?: string;
  order_id?: string;
  [key: string]: unknown; // Add index signature for Record<string, unknown> compatibility
}

interface MetaPixelProps {
  /** Your Meta Pixel ID */
  pixelId: string;
  /** Enable debug mode (logs to console) */
  debug?: boolean;
  /** Send events to Conversions API as well */
  useConversionsAPI?: boolean;
  /** Store slug for Conversions API context */
  storeSlug?: string;
}

/**
 * Generate a unique event ID for deduplication between
 * Meta Pixel and Conversions API
 */
export function generateEventId(): string {
  return `${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
}

/**
 * MetaPixel Component
 * 
 * Includes the Meta Pixel script and provides tracking functions.
 * 
 * @example
 * ```tsx
 * // In your layout or page
 * import { MetaPixel } from '@/components/integrations/facebook/meta-pixel';
 * 
 * export default function Layout({ children }) {
 *   return (
 *     <>
 *       <MetaPixel pixelId="891637223731568" />
 *       {children}
 *     </>
 *   );
 * }
 * ```
 */
export function MetaPixel({ 
  pixelId, 
  debug = false, 
  useConversionsAPI: _useConversionsAPI = true,
  storeSlug: _storeSlug,
}: MetaPixelProps) {
  // Track PageView on mount
  useEffect(() => {
    // Wait for fbq to be available
    const timer = setTimeout(() => {
      if (typeof window.fbq === 'function') {
        window.fbq('track', 'PageView');
        if (debug) {
          console.log('[MetaPixel] PageView tracked');
        }
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [debug]);

  return (
    <>
      {/* Meta Pixel Base Code */}
      <Script
        id="facebook-pixel"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${pixelId}');
            ${debug ? "console.log('[MetaPixel] Initialized with ID:', '" + pixelId + "');" : ''}
          `,
        }}
      />
      
      {/* NoScript fallback */}
      <noscript>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img 
          height="1" 
          width="1" 
          style={{ display: 'none' }}
          src={`https://www.facebook.com/tr?id=${pixelId}&ev=PageView&noscript=1`}
          alt=""
        />
      </noscript>
    </>
  );
}

/**
 * Hook for tracking Meta Pixel events
 * 
 * @example
 * ```tsx
 * const { trackEvent, trackPurchase, trackAddToCart } = useMetaPixel({
 *   useConversionsAPI: true,
 *   storeSlug: 'demo-store',
 * });
 * 
 * // Track a custom event
 * trackEvent('ViewContent', {
 *   content_ids: ['SKU-123'],
 *   content_name: 'Product Name',
 *   value: 29.99,
 *   currency: 'USD',
 * });
 * 
 * // Track a purchase
 * trackPurchase({
 *   orderId: 'ORDER-123',
 *   value: 99.99,
 *   currency: 'USD',
 *   contents: [
 *     { id: 'SKU-001', quantity: 2, item_price: 49.99 },
 *   ],
 * });
 * ```
 */
export function useMetaPixel(options?: {
  useConversionsAPI?: boolean;
  storeSlug?: string;
  debug?: boolean;
}) {
  const { useConversionsAPI = false, storeSlug, debug = false } = options || {};

  /**
   * Send event to Conversions API for server-side tracking
   */
  const sendToConversionsAPI = useCallback(async (
    eventName: string,
    eventId: string,
    customData?: CustomData
  ) => {
    if (!useConversionsAPI) return;

    try {
      // Get user data from cookies if available
      const fbc = getCookie('_fbc');
      const fbp = getCookie('_fbp');

      const response = await fetch('/api/integrations/facebook/conversions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          eventName,
          eventId,
          eventSourceUrl: window.location.href,
          userData: {
            fbc,
            fbp,
          },
          customData: {
            currency: customData?.currency,
            value: customData?.value,
            contentIds: customData?.content_ids,
            contentType: customData?.content_type,
            contentName: customData?.content_name,
            contentCategory: customData?.content_category,
            numItems: customData?.num_items,
            orderId: customData?.order_id,
            searchString: customData?.search_string,
            status: customData?.status,
            contents: customData?.contents?.map(c => ({
              id: c.id,
              quantity: c.quantity,
              itemPrice: c.item_price,
            })),
          },
          storeSlug,
        }),
      });

      if (!response.ok) {
        console.error('[MetaPixel] Conversions API error:', await response.text());
      } else if (debug) {
        console.log('[MetaPixel] Conversions API event sent:', eventName);
      }
    } catch (error) {
      console.error('[MetaPixel] Failed to send to Conversions API:', error);
    }
  }, [useConversionsAPI, storeSlug, debug]);

  /**
   * Track a standard or custom event
   */
  const trackEvent = useCallback((
    eventName: StandardEvent | string,
    params?: CustomData
  ) => {
    const eventId = generateEventId();

    // Track with Meta Pixel
    if (typeof window.fbq === 'function') {
      window.fbq('track', eventName, params);
      if (debug) {
        console.log('[MetaPixel] Event tracked:', eventName, params);
      }
    }

    // Also send to Conversions API for deduplication
    sendToConversionsAPI(eventName, eventId, params);
  }, [debug, sendToConversionsAPI]);

  /**
   * Track a Purchase event
   */
  const trackPurchase = useCallback((params: {
    orderId: string;
    value: number;
    currency: string;
    contents?: Array<{ id: string; quantity: number; item_price?: number }>;
    numItems?: number;
  }) => {
    trackEvent('Purchase', {
      order_id: params.orderId,
      value: params.value,
      currency: params.currency,
      contents: params.contents,
      num_items: params.numItems || params.contents?.reduce((sum, c) => sum + c.quantity, 0),
      content_type: 'product',
    });
  }, [trackEvent]);

  /**
   * Track an AddToCart event
   */
  const trackAddToCart = useCallback((params: {
    contentId: string;
    contentName: string;
    value: number;
    currency: string;
    quantity?: number;
  }) => {
    trackEvent('AddToCart', {
      content_ids: [params.contentId],
      content_name: params.contentName,
      value: params.value,
      currency: params.currency,
      content_type: 'product',
      contents: [{
        id: params.contentId,
        quantity: params.quantity || 1,
        item_price: params.value,
      }],
    });
  }, [trackEvent]);

  /**
   * Track a ViewContent event
   */
  const trackViewContent = useCallback((params: {
    contentId: string;
    contentName: string;
    contentCategory?: string;
    value?: number;
    currency?: string;
  }) => {
    trackEvent('ViewContent', {
      content_ids: [params.contentId],
      content_name: params.contentName,
      content_category: params.contentCategory,
      value: params.value,
      currency: params.currency,
      content_type: 'product',
    });
  }, [trackEvent]);

  /**
   * Track a Search event
   */
  const trackSearch = useCallback((params: {
    searchString: string;
    contentIds?: string[];
    value?: number;
    currency?: string;
  }) => {
    trackEvent('Search', {
      search_string: params.searchString,
      content_ids: params.contentIds,
      value: params.value,
      currency: params.currency,
    });
  }, [trackEvent]);

  /**
   * Track an InitiateCheckout event
   */
  const trackInitiateCheckout = useCallback((params: {
    value: number;
    currency: string;
    contents?: Array<{ id: string; quantity: number; item_price?: number }>;
    numItems?: number;
  }) => {
    trackEvent('InitiateCheckout', {
      value: params.value,
      currency: params.currency,
      contents: params.contents,
      num_items: params.numItems || params.contents?.reduce((sum, c) => sum + c.quantity, 0),
      content_type: 'product',
    });
  }, [trackEvent]);

  /**
   * Track an AddPaymentInfo event
   */
  const trackAddPaymentInfo = useCallback((params?: {
    value?: number;
    currency?: string;
    contentCategory?: string;
  }) => {
    trackEvent('AddPaymentInfo', {
      value: params?.value,
      currency: params?.currency,
      content_category: params?.contentCategory,
    });
  }, [trackEvent]);

  /**
   * Track a Lead event
   */
  const trackLead = useCallback((params?: {
    value?: number;
    currency?: string;
    contentName?: string;
    contentCategory?: string;
  }) => {
    trackEvent('Lead', {
      value: params?.value,
      currency: params?.currency,
      content_name: params?.contentName,
      content_category: params?.contentCategory,
    });
  }, [trackEvent]);

  /**
   * Track a CompleteRegistration event
   */
  const trackCompleteRegistration = useCallback((params?: {
    value?: number;
    currency?: string;
    contentName?: string;
    status?: string;
  }) => {
    trackEvent('CompleteRegistration', {
      value: params?.value,
      currency: params?.currency,
      content_name: params?.contentName,
      status: params?.status,
    });
  }, [trackEvent]);

  return {
    trackEvent,
    trackPurchase,
    trackAddToCart,
    trackViewContent,
    trackSearch,
    trackInitiateCheckout,
    trackAddPaymentInfo,
    trackLead,
    trackCompleteRegistration,
  };
}

/**
 * Helper function to get cookie value
 */
function getCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) {
    return parts.pop()?.split(';').shift();
  }
  return undefined;
}

/**
 * Export default Pixel ID from configuration
 */
export const DEFAULT_PIXEL_ID = '891637223731568';
