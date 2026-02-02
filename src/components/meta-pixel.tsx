'use client';

/**
 * Meta Pixel Component
 * 
 * Loads the Meta (Facebook) Pixel SDK and initializes tracking.
 * Should be included in the root layout or specific pages that need tracking.
 * 
 * @module components/meta-pixel
 */

import { useEffect, useCallback } from 'react';
import Script from 'next/script';

// ============================================================================
// Types
// ============================================================================

/**
 * Props for the MetaPixel component
 */
export interface MetaPixelProps {
  /** Meta Pixel ID */
  pixelId: string;
  /** Disable automatic PageView tracking on mount */
  disableAutoPageView?: boolean;
  /** Enable debug mode (logs events to console) */
  debug?: boolean;
  /** Callback when Pixel is loaded */
  onLoad?: () => void;
  /** Advanced matching parameters (will be hashed) */
  advancedMatching?: {
    em?: string; // Email
    ph?: string; // Phone
    fn?: string; // First name
    ln?: string; // Last name
    ct?: string; // City
    st?: string; // State
    zp?: string; // Zip code
    country?: string; // Country
    external_id?: string; // External ID
  };
}

// ============================================================================
// Global Type Declaration
// ============================================================================

// Re-declare the global fbq interface (augments the one in useMetaTracking.ts)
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
 * Generate event ID for deduplication with CAPI
 */
function generateEventId(): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 10);
  return `${timestamp}_${random}`;
}

// ============================================================================
// Component
// ============================================================================

/**
 * Meta Pixel Component
 * 
 * Loads the Facebook Pixel SDK and initializes it with the provided Pixel ID.
 * Automatically tracks a PageView event on mount (unless disabled).
 * 
 * @example
 * ```tsx
 * // In your root layout or page
 * import { MetaPixel } from '@/components/meta-pixel';
 * 
 * export default function RootLayout({ children }) {
 *   return (
 *     <html>
 *       <body>
 *         {children}
 *         <MetaPixel 
 *           pixelId="123456789012345" 
 *           debug={process.env.NODE_ENV === 'development'}
 *         />
 *       </body>
 *     </html>
 *   );
 * }
 * ```
 * 
 * @example
 * ```tsx
 * // With advanced matching
 * <MetaPixel
 *   pixelId="123456789012345"
 *   advancedMatching={{
 *     em: user.email,
 *     ph: user.phone,
 *     fn: user.firstName,
 *     ln: user.lastName,
 *   }}
 * />
 * ```
 */
export function MetaPixel({
  pixelId,
  disableAutoPageView = false,
  debug = false,
  onLoad,
  advancedMatching,
}: MetaPixelProps) {
  /**
   * Log debug messages
   */
  const log = useCallback(
    (message: string, data?: unknown) => {
      if (debug) {
        console.log(`[MetaPixel] ${message}`, data ?? '');
      }
    },
    [debug]
  );

  /**
   * Initialize the pixel after script loads
   */
  const handleScriptLoad = useCallback(() => {
    if (typeof window === 'undefined' || !window.fbq) {
      log('fbq not available after script load');
      return;
    }

    log('Initializing Pixel', { pixelId, advancedMatching: !!advancedMatching });

    // Initialize with or without advanced matching
    if (advancedMatching && Object.keys(advancedMatching).length > 0) {
      window.fbq('init', pixelId, advancedMatching);
    } else {
      window.fbq('init', pixelId);
    }

    // Track PageView if not disabled
    if (!disableAutoPageView) {
      const eventId = generateEventId();
      window.fbq('track', 'PageView', {}, { eventID: eventId });
      log('PageView tracked', { eventId });
    }

    // Call onLoad callback
    onLoad?.();
  }, [pixelId, advancedMatching, disableAutoPageView, onLoad, log]);

  /**
   * Track PageView on route changes (for SPA navigation)
   */
  useEffect(() => {
    if (disableAutoPageView) return;
    if (typeof window === 'undefined' || !window.fbq) return;

    // The initial PageView is tracked in handleScriptLoad
    // This effect handles subsequent route changes in SPA

    // We could use Next.js router events here, but for simplicity
    // we'll rely on the component being remounted or manually calling trackPageView
    
    return () => {
      // Cleanup if needed
    };
  }, [disableAutoPageView]);

  // Don't render anything if no pixel ID
  if (!pixelId) {
    if (debug) {
      console.warn('[MetaPixel] No pixelId provided');
    }
    return null;
  }

  return (
    <>
      {/* Meta Pixel Base Code */}
      <Script
        id="fb-pixel-init"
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
          `,
        }}
        onLoad={handleScriptLoad}
      />

      {/* NoScript fallback for browsers without JavaScript */}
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

// ============================================================================
// Utility Functions (Exported for use outside the component)
// ============================================================================

/**
 * Track a standard event via Pixel
 * 
 * @example
 * ```typescript
 * import { trackPixelEvent } from '@/components/meta-pixel';
 * 
 * trackPixelEvent('ViewContent', {
 *   content_ids: ['123'],
 *   content_type: 'product',
 *   value: 29.99,
 *   currency: 'USD',
 * });
 * ```
 */
export function trackPixelEvent(
  eventName: string,
  params?: Record<string, unknown>,
  eventId?: string
): boolean {
  if (typeof window === 'undefined' || !window.fbq) {
    console.warn('[MetaPixel] fbq not available');
    return false;
  }

  try {
    const id = eventId || generateEventId();
    window.fbq('track', eventName, params || {}, { eventID: id });
    return true;
  } catch (error) {
    console.error('[MetaPixel] Error tracking event:', error);
    return false;
  }
}

/**
 * Track a custom event via Pixel
 * 
 * @example
 * ```typescript
 * import { trackPixelCustomEvent } from '@/components/meta-pixel';
 * 
 * trackPixelCustomEvent('ProductShare', {
 *   product_id: '123',
 *   share_platform: 'twitter',
 * });
 * ```
 */
export function trackPixelCustomEvent(
  eventName: string,
  params?: Record<string, unknown>,
  eventId?: string
): boolean {
  if (typeof window === 'undefined' || !window.fbq) {
    console.warn('[MetaPixel] fbq not available');
    return false;
  }

  try {
    const id = eventId || generateEventId();
    window.fbq('trackCustom', eventName, params || {}, { eventID: id });
    return true;
  } catch (error) {
    console.error('[MetaPixel] Error tracking custom event:', error);
    return false;
  }
}

/**
 * Track PageView event
 */
export function trackPageView(eventId?: string): boolean {
  return trackPixelEvent('PageView', undefined, eventId);
}

/**
 * Track ViewContent event
 */
export function trackViewContent(
  params: {
    content_ids: string[];
    content_type: 'product' | 'product_group';
    content_name?: string;
    content_category?: string;
    value?: number;
    currency?: string;
  },
  eventId?: string
): boolean {
  return trackPixelEvent('ViewContent', params, eventId);
}

/**
 * Track AddToCart event
 */
export function trackAddToCart(
  params: {
    content_ids: string[];
    content_type: 'product' | 'product_group';
    value: number;
    currency: string;
    num_items?: number;
  },
  eventId?: string
): boolean {
  return trackPixelEvent('AddToCart', params, eventId);
}

/**
 * Track InitiateCheckout event
 */
export function trackInitiateCheckout(
  params: {
    content_ids?: string[];
    content_type?: 'product' | 'product_group';
    value?: number;
    currency?: string;
    num_items?: number;
  },
  eventId?: string
): boolean {
  return trackPixelEvent('InitiateCheckout', params, eventId);
}

/**
 * Track Purchase event
 */
export function trackPurchase(
  params: {
    content_ids: string[];
    content_type: 'product' | 'product_group';
    value: number;
    currency: string;
    num_items?: number;
    order_id?: string;
  },
  eventId?: string
): boolean {
  return trackPixelEvent('Purchase', params, eventId);
}

/**
 * Track Search event
 */
export function trackSearch(
  params: {
    search_string: string;
    content_ids?: string[];
    value?: number;
    currency?: string;
  },
  eventId?: string
): boolean {
  return trackPixelEvent('Search', params, eventId);
}

/**
 * Grant consent for tracking (for GDPR compliance)
 */
export function grantConsent(): boolean {
  if (typeof window === 'undefined' || !window.fbq) {
    return false;
  }

  try {
    // Cast to allow consent action
    (window.fbq as (action: string, value: string) => void)('consent', 'grant');
    return true;
  } catch (error) {
    console.error('[MetaPixel] Error granting consent:', error);
    return false;
  }
}

/**
 * Revoke consent for tracking (for GDPR compliance)
 */
export function revokeConsent(): boolean {
  if (typeof window === 'undefined' || !window.fbq) {
    return false;
  }

  try {
    // Cast to allow consent action
    (window.fbq as (action: string, value: string) => void)('consent', 'revoke');
    return true;
  } catch (error) {
    console.error('[MetaPixel] Error revoking consent:', error);
    return false;
  }
}

/**
 * Check if the Pixel is loaded
 */
export function isPixelLoaded(): boolean {
  return typeof window !== 'undefined' && typeof window.fbq === 'function';
}

export default MetaPixel;
