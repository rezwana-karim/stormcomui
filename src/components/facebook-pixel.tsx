/**
 * Facebook Pixel Component
 * 
 * Client component that injects the Facebook Pixel script into the page.
 * Automatically initializes with the store's pixel ID.
 * 
 * @module components/facebook-pixel
 */

'use client';

import { useEffect } from 'react';
import Script from 'next/script';

interface FacebookPixelProps {
  pixelId: string;
  autoPageView?: boolean;
}

type FBQFunction = (
  action: string,
  eventName: string,
  params?: Record<string, unknown>,
  options?: { eventID?: string }
) => void;

declare global {
  interface Window {
    fbq: FBQFunction;
    _fbq: FBQFunction;
  }
}

/**
 * FacebookPixel Component
 * 
 * Injects the Facebook Pixel script and initializes tracking.
 * Place this in your store layout to enable tracking.
 * 
 * @example
 * ```tsx
 * <FacebookPixel pixelId="123456789" />
 * ```
 */
export function FacebookPixel({ pixelId, autoPageView = true }: FacebookPixelProps) {
  useEffect(() => {
    // Wait for fbq to be available, then track PageView
    if (autoPageView && typeof window !== 'undefined' && window.fbq) {
      window.fbq('track', 'PageView');
    }
  }, [autoPageView]);

  if (!pixelId) {
    return null;
  }

  const pixelScript = [
    '!function(f,b,e,v,n,t,s)',
    '{if(f.fbq)return;n=f.fbq=function(){n.callMethod?',
    'n.callMethod.apply(n,arguments):n.queue.push(arguments)};',
    'if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version="2.0";',
    'n.queue=[];t=b.createElement(e);t.async=!0;',
    't.src=v;s=b.getElementsByTagName(e)[0];',
    's.parentNode.insertBefore(t,s)}(window, document,"script",',
    '"https://connect.facebook.net/en_US/fbevents.js");',
    'fbq("init", "' + pixelId + '");',
    'fbq("track", "PageView");',
  ].join('');

  const noscriptHtml = '<img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=' + pixelId + '&ev=PageView&noscript=1" alt="" />';

  return (
    <>
      <Script
        id="facebook-pixel"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{ __html: pixelScript }}
      />
      <noscript dangerouslySetInnerHTML={{ __html: noscriptHtml }} />
    </>
  );
}

/**
 * Hook for tracking Facebook Pixel events
 * 
 * @example
 * ```tsx
 * const { trackEvent, trackPurchase } = useFacebookPixel();
 * 
 * // Track custom event
 * trackEvent('ViewContent', { content_ids: ['123'], value: 29.99 });
 * 
 * // Track purchase
 * trackPurchase(99.99, 'USD', ['product_1', 'product_2']);
 * ```
 */
export function useFacebookPixel() {
  const isAvailable = typeof window !== 'undefined' && window.fbq;

  const trackEvent = (
    eventName: string,
    data?: Record<string, unknown>,
    eventId?: string
  ) => {
    if (!isAvailable) return;
    
    if (eventId) {
      window.fbq('track', eventName, data, { eventID: eventId });
    } else {
      window.fbq('track', eventName, data);
    }
  };

  const trackViewContent = (
    contentIds: string[],
    value: number,
    currency = 'BDT',
    eventId?: string
  ) => {
    trackEvent('ViewContent', {
      content_ids: contentIds,
      content_type: 'product',
      value,
      currency,
    }, eventId);
  };

  const trackAddToCart = (
    contentIds: string[],
    value: number,
    currency = 'BDT',
    eventId?: string
  ) => {
    trackEvent('AddToCart', {
      content_ids: contentIds,
      content_type: 'product',
      value,
      currency,
    }, eventId);
  };

  const trackPurchase = (
    value: number,
    currency: string,
    contentIds: string[],
    numItems?: number,
    eventId?: string
  ) => {
    trackEvent('Purchase', {
      content_ids: contentIds,
      content_type: 'product',
      value,
      currency,
      num_items: numItems || contentIds.length,
    }, eventId);
  };

  const trackInitiateCheckout = (
    contentIds: string[],
    value: number,
    currency = 'BDT',
    numItems?: number,
    eventId?: string
  ) => {
    trackEvent('InitiateCheckout', {
      content_ids: contentIds,
      content_type: 'product',
      value,
      currency,
      num_items: numItems || contentIds.length,
    }, eventId);
  };

  const trackSearch = (searchString: string, eventId?: string) => {
    trackEvent('Search', { search_string: searchString }, eventId);
  };

  return {
    isAvailable,
    trackEvent,
    trackViewContent,
    trackAddToCart,
    trackPurchase,
    trackInitiateCheckout,
    trackSearch,
  };
}

export default FacebookPixel;
