/**
 * Meta Conversions API Service
 * 
 * Provides server-side event tracking to Meta's Conversions API.
 * Supports all standard e-commerce events with proper user data hashing.
 * 
 * @module lib/integrations/facebook/conversions-api
 */

import * as crypto from 'crypto';

// ============================================================================
// Types & Interfaces
// ============================================================================

/**
 * User data for customer matching
 * PII fields will be hashed with SHA256 before sending
 */
export interface UserData {
  /** Customer email (will be hashed) */
  email?: string;
  /** Customer phone number (will be hashed) */
  phone?: string;
  /** Customer first name (will be hashed) */
  firstName?: string;
  /** Customer last name (will be hashed) */
  lastName?: string;
  /** Customer city (will be hashed) */
  city?: string;
  /** Customer state/province (will be hashed) */
  state?: string;
  /** Customer zip/postal code (will be hashed) */
  zipCode?: string;
  /** Customer country code (will be hashed) */
  country?: string;
  /** Customer IP address (not hashed) */
  clientIpAddress?: string;
  /** Customer user agent (not hashed) */
  clientUserAgent?: string;
  /** Facebook click ID from _fbc cookie (not hashed) */
  fbc?: string;
  /** Facebook browser ID from _fbp cookie (not hashed) */
  fbp?: string;
  /** External customer ID from your system (will be hashed) */
  externalId?: string;
  /** Date of birth YYYYMMDD format (will be hashed) */
  dateOfBirth?: string;
  /** Gender 'm' or 'f' (will be hashed) */
  gender?: 'm' | 'f';
}

/**
 * Custom data for conversion events
 */
export interface CustomData {
  /** Currency code (ISO 4217, e.g., 'USD') */
  currency?: string;
  /** Monetary value of the event */
  value?: number;
  /** Product/content IDs involved in the event */
  contentIds?: string[];
  /** Type of content */
  contentType?: 'product' | 'product_group';
  /** Product/content name */
  contentName?: string;
  /** Product category */
  contentCategory?: string;
  /** Number of items */
  numItems?: number;
  /** Order ID for purchase events */
  orderId?: string;
  /** Search query string */
  searchString?: string;
  /** Status of conversion (e.g., 'completed') */
  status?: string;
  /** Predicted LTV for this customer */
  predictedLtv?: number;
  /** Delivery category for catalog items */
  deliveryCategory?: 'in_store' | 'curbside' | 'home_delivery';
  /** Array of content objects with detailed product info */
  contents?: ContentItem[];
}

/**
 * Individual content/product item
 */
export interface ContentItem {
  /** Product ID */
  id: string;
  /** Quantity of this item */
  quantity: number;
  /** Price per item */
  itemPrice?: number;
  /** Product title */
  title?: string;
  /** Product description */
  description?: string;
  /** Product brand */
  brand?: string;
  /** Product category */
  category?: string;
  /** Delivery category */
  deliveryCategory?: 'in_store' | 'curbside' | 'home_delivery';
}

/**
 * Standard Meta event names
 */
export type StandardEventName =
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

/**
 * Action source for the event
 */
export type ActionSource =
  | 'website'
  | 'app'
  | 'email'
  | 'phone_call'
  | 'chat'
  | 'physical_store'
  | 'system_generated'
  | 'business_messaging'
  | 'other';

/**
 * Server event to send to Conversions API
 */
export interface ServerEvent {
  /** Event name (standard or custom) */
  eventName: StandardEventName | string;
  /** Unix timestamp in seconds */
  eventTime: number;
  /** Unique event ID for deduplication with Pixel */
  eventId: string;
  /** URL where the event occurred */
  eventSourceUrl?: string;
  /** Source of the event */
  actionSource: ActionSource;
  /** User data for customer matching */
  userData: UserData;
  /** Custom event data */
  customData?: CustomData;
  /** Set to true to opt out of event set processing */
  optOut?: boolean;
  /** Data processing options (e.g., for LDU) */
  dataProcessingOptions?: string[];
  /** Data processing country */
  dataProcessingOptionsCountry?: number;
  /** Data processing state */
  dataProcessingOptionsState?: number;
}

/**
 * Response from Conversions API
 */
export interface ConversionsAPIResponse {
  /** Number of events received */
  events_received: number;
  /** Messages (warnings, errors) */
  messages?: string[];
  /** Facebook trace ID for debugging */
  fbtrace_id?: string;
}

/**
 * Error response from Conversions API
 */
export interface ConversionsAPIError {
  error: {
    message: string;
    type: string;
    code: number;
    error_subcode?: number;
    fbtrace_id?: string;
  };
}

/**
 * Configuration for MetaConversionsAPI
 */
export interface ConversionsAPIConfig {
  /** Meta Pixel ID */
  pixelId: string;
  /** Access token with ads_management permission */
  accessToken: string;
  /** Graph API version (default: v24.0) */
  apiVersion?: string;
  /** Test event code for testing (from Events Manager) */
  testEventCode?: string;
  /** Enable debug mode logging */
  debug?: boolean;
}

// ============================================================================
// Meta Conversions API Class
// ============================================================================

/**
 * Meta Conversions API client for server-side event tracking
 * 
 * @example
 * ```typescript
 * const api = new MetaConversionsAPI({
 *   pixelId: process.env.META_PIXEL_ID!,
 *   accessToken: process.env.META_ACCESS_TOKEN!,
 *   testEventCode: 'TEST12345', // Remove in production
 * });
 * 
 * await api.sendEvent({
 *   eventName: 'Purchase',
 *   eventTime: Math.floor(Date.now() / 1000),
 *   eventId: generateEventId(),
 *   eventSourceUrl: 'https://example.com/checkout/success',
 *   actionSource: 'website',
 *   userData: {
 *     email: 'customer@example.com',
 *     clientIpAddress: '192.168.1.1',
 *     clientUserAgent: 'Mozilla/5.0...',
 *   },
 *   customData: {
 *     currency: 'USD',
 *     value: 99.99,
 *     orderId: 'ORDER-123',
 *   },
 * });
 * ```
 */
export class MetaConversionsAPI {
  private pixelId: string;
  private accessToken: string;
  private apiVersion: string;
  private testEventCode?: string;
  private debug: boolean;

  constructor(config: ConversionsAPIConfig) {
    this.pixelId = config.pixelId;
    this.accessToken = config.accessToken;
    this.apiVersion = config.apiVersion || 'v24.0';
    this.testEventCode = config.testEventCode;
    this.debug = config.debug || false;

    if (!this.pixelId) {
      throw new Error('MetaConversionsAPI: pixelId is required');
    }
    if (!this.accessToken) {
      throw new Error('MetaConversionsAPI: accessToken is required');
    }
  }

  /**
   * Send multiple events to Conversions API
   * Supports batching up to 1000 events per request
   */
  async sendEvents(
    events: ServerEvent[],
    testEventCode?: string
  ): Promise<ConversionsAPIResponse> {
    if (events.length === 0) {
      return { events_received: 0 };
    }

    if (events.length > 1000) {
      throw new Error('Cannot send more than 1000 events per request');
    }

    const payload: Record<string, unknown> = {
      data: events.map(event => this.formatEvent(event)),
    };

    // Use test event code if provided or configured
    const effectiveTestCode = testEventCode || this.testEventCode;
    if (effectiveTestCode) {
      payload.test_event_code = effectiveTestCode;
    }

    const url = `https://graph.facebook.com/${this.apiVersion}/${this.pixelId}/events`;

    if (this.debug) {
      console.log('[MetaConversionsAPI] Sending events:', {
        url,
        eventCount: events.length,
        testMode: !!effectiveTestCode,
        events: events.map(e => ({ name: e.eventName, id: e.eventId })),
      });
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.accessToken}`,
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    if (!response.ok) {
      const error = data as ConversionsAPIError;
      if (this.debug) {
        console.error('[MetaConversionsAPI] Error:', error);
      }
      throw new ConversionsAPIException(
        error.error?.message || 'Unknown error',
        error.error?.code || response.status,
        error.error?.error_subcode,
        error.error?.fbtrace_id
      );
    }

    if (this.debug) {
      console.log('[MetaConversionsAPI] Response:', data);
    }

    return data as ConversionsAPIResponse;
  }

  /**
   * Send a single event (convenience method)
   */
  async sendEvent(
    event: ServerEvent,
    testEventCode?: string
  ): Promise<ConversionsAPIResponse> {
    return this.sendEvents([event], testEventCode);
  }

  /**
   * Send events in batches (for large event sets)
   * Automatically splits into chunks of 1000
   */
  async sendEventsBatched(
    events: ServerEvent[],
    options?: {
      testEventCode?: string;
      delayBetweenBatches?: number;
      onBatchComplete?: (batchIndex: number, result: ConversionsAPIResponse) => void;
    }
  ): Promise<ConversionsAPIResponse[]> {
    const batchSize = 1000;
    const results: ConversionsAPIResponse[] = [];
    const batches = Math.ceil(events.length / batchSize);

    for (let i = 0; i < batches; i++) {
      const batch = events.slice(i * batchSize, (i + 1) * batchSize);
      const result = await this.sendEvents(batch, options?.testEventCode);
      results.push(result);

      options?.onBatchComplete?.(i, result);

      // Add delay between batches to avoid rate limits
      if (i < batches - 1 && options?.delayBetweenBatches) {
        await new Promise(resolve => setTimeout(resolve, options.delayBetweenBatches));
      }
    }

    return results;
  }

  /**
   * Format event for API submission
   */
  private formatEvent(event: ServerEvent): Record<string, unknown> {
    const formatted: Record<string, unknown> = {
      event_name: event.eventName,
      event_time: event.eventTime,
      event_id: event.eventId,
      action_source: event.actionSource,
      user_data: this.formatUserData(event.userData),
    };

    if (event.eventSourceUrl) {
      formatted.event_source_url = event.eventSourceUrl;
    }

    if (event.customData) {
      formatted.custom_data = this.formatCustomData(event.customData);
    }

    if (event.optOut !== undefined) {
      formatted.opt_out = event.optOut;
    }

    // Data processing options (for Limited Data Use)
    if (event.dataProcessingOptions) {
      formatted.data_processing_options = event.dataProcessingOptions;
      if (event.dataProcessingOptionsCountry !== undefined) {
        formatted.data_processing_options_country = event.dataProcessingOptionsCountry;
      }
      if (event.dataProcessingOptionsState !== undefined) {
        formatted.data_processing_options_state = event.dataProcessingOptionsState;
      }
    }

    return formatted;
  }

  /**
   * Format and hash user data
   */
  private formatUserData(userData: UserData): Record<string, unknown> {
    const formatted: Record<string, unknown> = {};

    // Hash PII fields with SHA256
    if (userData.email) {
      formatted.em = this.hashValue(userData.email.toLowerCase().trim());
    }
    if (userData.phone) {
      // Remove non-digits and hash
      formatted.ph = this.hashValue(userData.phone.replace(/\D/g, ''));
    }
    if (userData.firstName) {
      formatted.fn = this.hashValue(userData.firstName.toLowerCase().trim());
    }
    if (userData.lastName) {
      formatted.ln = this.hashValue(userData.lastName.toLowerCase().trim());
    }
    if (userData.city) {
      // Remove spaces and lowercase
      formatted.ct = this.hashValue(userData.city.toLowerCase().replace(/\s/g, ''));
    }
    if (userData.state) {
      // Use 2-letter state code if applicable
      formatted.st = this.hashValue(userData.state.toLowerCase().trim());
    }
    if (userData.zipCode) {
      // Remove spaces, keep only first 5 digits for US
      formatted.zp = this.hashValue(userData.zipCode.replace(/\s/g, ''));
    }
    if (userData.country) {
      // Use 2-letter country code
      formatted.country = this.hashValue(userData.country.toLowerCase().trim());
    }
    if (userData.externalId) {
      formatted.external_id = this.hashValue(userData.externalId);
    }
    if (userData.dateOfBirth) {
      formatted.db = this.hashValue(userData.dateOfBirth);
    }
    if (userData.gender) {
      formatted.ge = this.hashValue(userData.gender);
    }

    // Non-hashed fields
    if (userData.clientIpAddress) {
      formatted.client_ip_address = userData.clientIpAddress;
    }
    if (userData.clientUserAgent) {
      formatted.client_user_agent = userData.clientUserAgent;
    }
    if (userData.fbc) {
      formatted.fbc = userData.fbc;
    }
    if (userData.fbp) {
      formatted.fbp = userData.fbp;
    }

    return formatted;
  }

  /**
   * Format custom data
   */
  private formatCustomData(customData: CustomData): Record<string, unknown> {
    const formatted: Record<string, unknown> = {};

    if (customData.currency) {
      formatted.currency = customData.currency;
    }
    if (customData.value !== undefined) {
      formatted.value = customData.value;
    }
    if (customData.contentIds?.length) {
      formatted.content_ids = customData.contentIds;
    }
    if (customData.contentType) {
      formatted.content_type = customData.contentType;
    }
    if (customData.contentName) {
      formatted.content_name = customData.contentName;
    }
    if (customData.contentCategory) {
      formatted.content_category = customData.contentCategory;
    }
    if (customData.numItems !== undefined) {
      formatted.num_items = customData.numItems;
    }
    if (customData.orderId) {
      formatted.order_id = customData.orderId;
    }
    if (customData.searchString) {
      formatted.search_string = customData.searchString;
    }
    if (customData.status) {
      formatted.status = customData.status;
    }
    if (customData.predictedLtv !== undefined) {
      formatted.predicted_ltv = customData.predictedLtv;
    }
    if (customData.deliveryCategory) {
      formatted.delivery_category = customData.deliveryCategory;
    }
    if (customData.contents?.length) {
      formatted.contents = customData.contents.map(item => ({
        id: item.id,
        quantity: item.quantity,
        item_price: item.itemPrice,
        title: item.title,
        description: item.description,
        brand: item.brand,
        category: item.category,
        delivery_category: item.deliveryCategory,
      }));
    }

    return formatted;
  }

  /**
   * Hash a value using SHA256
   */
  private hashValue(value: string): string {
    return crypto.createHash('sha256').update(value).digest('hex');
  }

  /**
   * Update configuration
   */
  setTestEventCode(code: string | undefined): void {
    this.testEventCode = code;
  }

  setDebug(enabled: boolean): void {
    this.debug = enabled;
  }
}

// ============================================================================
// Custom Exception
// ============================================================================

/**
 * Custom error class for Conversions API errors
 */
export class ConversionsAPIException extends Error {
  public readonly code: number;
  public readonly subcode?: number;
  public readonly fbtrace_id?: string;

  constructor(
    message: string,
    code: number,
    subcode?: number,
    fbtrace_id?: string
  ) {
    super(`Meta Conversions API Error [${code}]: ${message}`);
    this.name = 'ConversionsAPIException';
    this.code = code;
    this.subcode = subcode;
    this.fbtrace_id = fbtrace_id;
  }
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Generate a unique event ID for deduplication
 * Use this for both Pixel and Conversions API events
 */
export function generateEventId(): string {
  const timestamp = Date.now();
  const random = crypto.randomUUID().slice(0, 8);
  return `${timestamp}_${random}`;
}

/**
 * Get current Unix timestamp in seconds
 */
export function getEventTime(): number {
  return Math.floor(Date.now() / 1000);
}

/**
 * Hash a single value using SHA256
 * Useful for pre-hashing user data
 */
export function hashSHA256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

/**
 * Normalize and hash email
 */
export function hashEmail(email: string): string {
  return hashSHA256(email.toLowerCase().trim());
}

/**
 * Normalize and hash phone number
 */
export function hashPhone(phone: string): string {
  return hashSHA256(phone.replace(/\D/g, ''));
}

