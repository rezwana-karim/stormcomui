/**
 * Facebook Pixel Utilities
 * 
 * Client-side Facebook Pixel event tracking utilities.
 * Supports standard e-commerce events with event deduplication.
 * 
 * @module lib/facebook/pixel
 */

/**
 * Standard Facebook Pixel e-commerce events
 */
export type PixelEvent = 
  | 'PageView'
  | 'ViewContent'
  | 'Search'
  | 'AddToCart'
  | 'AddToWishlist'
  | 'InitiateCheckout'
  | 'AddPaymentInfo'
  | 'Purchase'
  | 'Lead'
  | 'CompleteRegistration';

/**
 * ViewContent event data
 */
export interface ViewContentData {
  content_ids: string[];
  content_type: 'product' | 'product_group';
  content_name?: string;
  content_category?: string;
  value?: number;
  currency?: string;
}

/**
 * AddToCart event data
 */
export interface AddToCartData {
  content_ids: string[];
  content_type: 'product' | 'product_group';
  content_name?: string;
  value: number;
  currency: string;
  contents?: Array<{
    id: string;
    quantity: number;
    item_price?: number;
  }>;
}

/**
 * Purchase event data
 */
export interface PurchaseData {
  content_ids: string[];
  content_type: 'product' | 'product_group';
  value: number;
  currency: string;
  num_items?: number;
  contents?: Array<{
    id: string;
    quantity: number;
    item_price?: number;
  }>;
}

/**
 * InitiateCheckout event data
 */
export interface InitiateCheckoutData {
  content_ids: string[];
  content_type: 'product' | 'product_group';
  value: number;
  currency: string;
  num_items: number;
}

/**
 * Generate a unique event ID for deduplication
 * This ID should be sent to both Pixel and Conversions API
 */
export function generateEventId(): string {
  return `${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Check if Facebook Pixel (fbq) is available
 */
export function isPixelAvailable(): boolean {
  return typeof window !== 'undefined' && typeof (window as unknown as Record<string, unknown>).fbq === 'function';
}

/**
 * Track a Facebook Pixel event
 * 
 * @param event - Event name
 * @param data - Event data
 * @param eventId - Optional event ID for deduplication with CAPI
 */
export function trackPixelEvent(
  event: PixelEvent,
  data?: Record<string, unknown> | ViewContentData | AddToCartData | InitiateCheckoutData | PurchaseData,
  eventId?: string
): void {
  if (!isPixelAvailable()) {
    console.warn('Facebook Pixel not available');
    return;
  }

  const fbq = (window as unknown as Record<string, unknown>).fbq as (action: string, eventName: string, data?: Record<string, unknown>, options?: Record<string, unknown>) => void;
  
  if (eventId) {
    fbq('track', event, data as Record<string, unknown>, { eventID: eventId });
  } else {
    fbq('track', event, data as Record<string, unknown>);
  }
}

/**
 * Track PageView event
 */
export function trackPageView(eventId?: string): void {
  trackPixelEvent('PageView', undefined, eventId);
}

/**
 * Track ViewContent event (product page view)
 */
export function trackViewContent(data: ViewContentData, eventId?: string): void {
  trackPixelEvent('ViewContent', data, eventId);
}

/**
 * Track AddToCart event
 */
export function trackAddToCart(data: AddToCartData, eventId?: string): void {
  trackPixelEvent('AddToCart', data, eventId);
}

/**
 * Track InitiateCheckout event
 */
export function trackInitiateCheckout(data: InitiateCheckoutData, eventId?: string): void {
  trackPixelEvent('InitiateCheckout', data, eventId);
}

/**
 * Track Purchase event
 */
export function trackPurchase(data: PurchaseData, eventId?: string): void {
  trackPixelEvent('Purchase', data, eventId);
}

/**
 * Track Search event
 */
export function trackSearch(searchString: string, eventId?: string): void {
  trackPixelEvent('Search', { search_string: searchString }, eventId);
}

/**
 * Track custom event
 */
export function trackCustomEvent(
  eventName: string,
  data?: Record<string, unknown>,
  eventId?: string
): void {
  if (!isPixelAvailable()) return;
  
  const fbq = (window as unknown as Record<string, unknown>).fbq as (action: string, eventName: string, data?: Record<string, unknown>, options?: Record<string, unknown>) => void;
  
  if (eventId) {
    fbq('trackCustom', eventName, data, { eventID: eventId });
  } else {
    fbq('trackCustom', eventName, data);
  }
}

/**
 * Get _fbp and _fbc cookies for server-side events
 */
export function getPixelCookies(): { fbp?: string; fbc?: string } {
  if (typeof document === 'undefined') return {};
  
  const cookies = document.cookie.split(';').reduce((acc, cookie) => {
    const [key, value] = cookie.trim().split('=');
    acc[key] = value;
    return acc;
  }, {} as Record<string, string>);
  
  return {
    fbp: cookies['_fbp'],
    fbc: cookies['_fbc'],
  };
}
