/**
 * Meta Order Manager
 *
 * Handles order lifecycle management for Facebook/Instagram Commerce orders.
 * Implements the Commerce Platform Order Management API.
 *
 * Order States:
 * - FB_PROCESSING: Meta is processing (no actions allowed)
 * - CREATED: Ready to acknowledge
 * - IN_PROGRESS: Acknowledged, preparing for shipment
 * - COMPLETED: Shipped with tracking
 * - CANCELLED: Order cancelled
 *
 * @module lib/integrations/facebook/order-manager
 * @see https://developers.facebook.com/docs/commerce-platform/order-management
 */

import crypto from 'crypto';

// =============================================================================
// CONSTANTS
// =============================================================================

const GRAPH_API_VERSION = 'v24.0';
const GRAPH_API_BASE_URL = `https://graph.facebook.com/${GRAPH_API_VERSION}`;
const DEFAULT_TIMEOUT = 30000;

// =============================================================================
// INTERFACES
// =============================================================================

/**
 * Meta order status states
 */
export type MetaOrderStatus =
  | 'FB_PROCESSING'
  | 'CREATED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

/**
 * Cancellation reason codes
 */
export type CancelReasonCode =
  | 'CUSTOMER_REQUESTED'
  | 'OUT_OF_STOCK'
  | 'INVALID_ADDRESS'
  | 'SUSPECTED_FRAUD'
  | 'OTHER';

/**
 * Refund reason codes
 */
export type RefundReasonCode =
  | 'WRONG_ITEM'
  | 'DAMAGED'
  | 'NOT_AS_DESCRIBED'
  | 'MISSING_ITEM'
  | 'DEFECTIVE'
  | 'OTHER';

/**
 * Shipping carrier codes
 */
export type ShippingCarrier =
  | 'AUSTRALIA_POST'
  | 'CANADA_POST'
  | 'DHL'
  | 'DHL_ECOMMERCE_US'
  | 'FEDEX'
  | 'ONTRAC'
  | 'UPS'
  | 'USPS'
  | 'OTHER';

/**
 * Buyer details from Meta order
 */
export interface MetaBuyerDetails {
  name?: string;
  email?: string;
  phone?: string;
}

/**
 * Shipping address from Meta order
 */
export interface MetaShippingAddress {
  name?: string;
  street1: string;
  street2?: string;
  city: string;
  state?: string;
  postal_code: string;
  country: string;
}

/**
 * Order item from Meta
 */
export interface MetaOrderItem {
  id: string;
  retailer_id: string;
  product_id?: string;
  quantity: number;
  price_per_unit: {
    amount: string;
    currency: string;
  };
  tax_rate?: string;
}

/**
 * Payment details from Meta order
 */
export interface MetaPaymentDetails {
  subtotal: { amount: string; currency: string };
  shipping: { amount: string; currency: string };
  tax: { amount: string; currency: string };
  total_amount: { amount: string; currency: string };
}

/**
 * Complete Meta order object
 */
export interface MetaOrder {
  id: string;
  order_status: {
    state: MetaOrderStatus;
  };
  created: string;
  last_updated?: string;
  buyer_details?: MetaBuyerDetails;
  shipping_address?: MetaShippingAddress;
  items: MetaOrderItem[];
  estimated_payment_details?: MetaPaymentDetails;
  selected_shipping_option?: {
    name: string;
    price: { amount: string; currency: string };
    estimated_shipping_time?: {
      min_days: number;
      max_days: number;
    };
  };
}

/**
 * Order list response
 */
export interface MetaOrderListResponse {
  data: MetaOrder[];
  paging?: {
    cursors: {
      before?: string;
      after?: string;
    };
    next?: string;
    previous?: string;
  };
}

/**
 * Shipment item for marking as shipped
 */
export interface ShipmentItem {
  retailer_id: string;
  quantity: number;
}

/**
 * Tracking information for shipment
 */
export interface TrackingInfo {
  carrier: ShippingCarrier;
  tracking_number: string;
  shipping_method_name?: string;
}

/**
 * Refund item specification
 */
export interface RefundItem {
  retailer_id: string;
  quantity: number;
  refund_reason: RefundReasonCode;
  reason_description?: string;
}

/**
 * Configuration for MetaOrderManager
 */
export interface OrderManagerConfig {
  accessToken: string;
  appSecret: string;
  commerceAccountId: string;
  timeout?: number;
}

// =============================================================================
// META ORDER MANAGER CLASS
// =============================================================================

/**
 * Manages Facebook/Instagram Commerce orders
 *
 * @example
 * ```typescript
 * const manager = new MetaOrderManager({
 *   accessToken: process.env.META_ACCESS_TOKEN!,
 *   appSecret: process.env.META_APP_SECRET!,
 *   commerceAccountId: 'CMS_12345',
 * });
 *
 * // List new orders
 * const orders = await manager.listOrders('CREATED');
 *
 * // Acknowledge an order
 * await manager.acknowledgeOrder(orderId, merchantOrderRef);
 *
 * // Ship an order
 * await manager.shipOrder(orderId, items, {
 *   carrier: 'FEDEX',
 *   tracking_number: '123456789',
 * });
 * ```
 */
export class MetaOrderManager {
  private accessToken: string;
  private appSecret: string;
  private cmsId: string;
  private timeout: number;

  constructor(config: OrderManagerConfig) {
    this.accessToken = config.accessToken;
    this.appSecret = config.appSecret;
    this.cmsId = config.commerceAccountId;
    this.timeout = config.timeout ?? DEFAULT_TIMEOUT;
  }

  // ===========================================================================
  // ORDER LISTING & RETRIEVAL
  // ===========================================================================

  /**
   * List orders by state
   *
   * @param state - Order state to filter by
   * @param options - Pagination options
   * @returns Paginated list of orders
   */
  async listOrders(
    state: MetaOrderStatus = 'CREATED',
    options: { limit?: number; after?: string; before?: string } = {}
  ): Promise<MetaOrderListResponse> {
    const { limit = 25, after, before } = options;

    const params = new URLSearchParams({
      state,
      fields: [
        'id',
        'order_status',
        'created',
        'last_updated',
        'buyer_details{name,email,phone}',
        'shipping_address{name,street1,street2,city,state,postal_code,country}',
        'items{id,retailer_id,product_id,quantity,price_per_unit}',
        'estimated_payment_details{subtotal,shipping,tax,total_amount}',
        'selected_shipping_option',
      ].join(','),
      limit: limit.toString(),
      access_token: this.accessToken,
    });

    this.addAppSecretProof(params);

    if (after) params.set('after', after);
    if (before) params.set('before', before);

    const response = await this.request(
      `${GRAPH_API_BASE_URL}/${this.cmsId}/commerce_orders?${params}`
    );

    return response;
  }

  /**
   * Get detailed order information
   *
   * @param orderId - Meta order ID
   * @returns Complete order details
   */
  async getOrder(orderId: string): Promise<MetaOrder> {
    const params = new URLSearchParams({
      fields: [
        'id',
        'order_status',
        'created',
        'last_updated',
        'buyer_details{name,email,phone}',
        'shipping_address{name,street1,street2,city,state,postal_code,country}',
        'items{id,retailer_id,product_id,quantity,price_per_unit,tax_rate}',
        'estimated_payment_details{subtotal,shipping,tax,total_amount}',
        'selected_shipping_option{name,price,estimated_shipping_time}',
      ].join(','),
      access_token: this.accessToken,
    });

    this.addAppSecretProof(params);

    const response = await this.request(
      `${GRAPH_API_BASE_URL}/${orderId}?${params}`
    );

    return response;
  }

  /**
   * Get orders by multiple states
   *
   * @param states - Array of order states to fetch
   * @returns Object mapping state to orders
   */
  async getOrdersByStates(
    states: MetaOrderStatus[]
  ): Promise<Record<MetaOrderStatus, MetaOrder[]>> {
    const results: Record<string, MetaOrder[]> = {};

    // Fetch all states in parallel
    const responses = await Promise.all(
      states.map(async (state) => {
        const response = await this.listOrders(state);
        return { state, orders: response.data };
      })
    );

    for (const { state, orders } of responses) {
      results[state] = orders;
    }

    return results as Record<MetaOrderStatus, MetaOrder[]>;
  }

  // ===========================================================================
  // ORDER ACTIONS
  // ===========================================================================

  /**
   * Acknowledge an order (moves to IN_PROGRESS)
   *
   * Required for all new orders before further processing.
   *
   * @param orderId - Meta order ID
   * @param merchantOrderRef - Your internal order reference
   * @returns Success response
   */
  async acknowledgeOrder(
    orderId: string,
    merchantOrderRef: string
  ): Promise<{ success: boolean }> {
    const params = new URLSearchParams({
      access_token: this.accessToken,
    });
    this.addAppSecretProof(params);

    const body = {
      idempotency_key: crypto.randomUUID(),
      merchant_order_reference: merchantOrderRef,
    };

    const response = await this.request(
      `${GRAPH_API_BASE_URL}/${orderId}/acknowledgement?${params}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }
    );

    return response;
  }

  /**
   * Mark order as shipped with tracking information
   *
   * @param orderId - Meta order ID
   * @param items - Items being shipped (can be partial shipment)
   * @param trackingInfo - Carrier and tracking number
   * @returns Success response
   */
  async shipOrder(
    orderId: string,
    items: ShipmentItem[],
    trackingInfo: TrackingInfo
  ): Promise<{ success: boolean }> {
    const params = new URLSearchParams({
      access_token: this.accessToken,
    });
    this.addAppSecretProof(params);

    const body = {
      idempotency_key: crypto.randomUUID(),
      items: items.map((item) => ({
        retailer_id: item.retailer_id,
        quantity: item.quantity,
      })),
      tracking_info: {
        carrier: trackingInfo.carrier,
        tracking_number: trackingInfo.tracking_number,
        ...(trackingInfo.shipping_method_name && {
          shipping_method_name: trackingInfo.shipping_method_name,
        }),
      },
    };

    const response = await this.request(
      `${GRAPH_API_BASE_URL}/${orderId}/shipments?${params}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }
    );

    return response;
  }

  /**
   * Cancel an order
   *
   * @param orderId - Meta order ID
   * @param reasonCode - Reason for cancellation
   * @param reasonDescription - Optional detailed description
   * @returns Success response
   */
  async cancelOrder(
    orderId: string,
    reasonCode: CancelReasonCode,
    reasonDescription?: string
  ): Promise<{ success: boolean }> {
    const params = new URLSearchParams({
      access_token: this.accessToken,
    });
    this.addAppSecretProof(params);

    const body: Record<string, unknown> = {
      idempotency_key: crypto.randomUUID(),
      reason_code: reasonCode,
    };

    if (reasonDescription) {
      body.reason_description = reasonDescription;
    }

    const response = await this.request(
      `${GRAPH_API_BASE_URL}/${orderId}/cancellations?${params}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }
    );

    return response;
  }

  /**
   * Process a refund (full or partial)
   *
   * @param orderId - Meta order ID
   * @param items - Items to refund
   * @param shippingRefund - Optional shipping refund amount
   * @returns Success response
   */
  async refundOrder(
    orderId: string,
    items: RefundItem[],
    shippingRefund?: { amount: number; currency: string }
  ): Promise<{ success: boolean }> {
    const params = new URLSearchParams({
      access_token: this.accessToken,
    });
    this.addAppSecretProof(params);

    const body: Record<string, unknown> = {
      idempotency_key: crypto.randomUUID(),
      items: items.map((item) => ({
        retailer_id: item.retailer_id,
        quantity: item.quantity,
        refund_reason: item.refund_reason,
        ...(item.reason_description && {
          reason_description: item.reason_description,
        }),
      })),
    };

    if (shippingRefund) {
      body.shipping = {
        amount: shippingRefund.amount.toString(),
        currency: shippingRefund.currency,
      };
    }

    const response = await this.request(
      `${GRAPH_API_BASE_URL}/${orderId}/refunds?${params}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }
    );

    return response;
  }

  // ===========================================================================
  // PRIVATE METHODS
  // ===========================================================================

  /**
   * Add appsecret_proof to URL params
   */
  private addAppSecretProof(params: URLSearchParams): void {
    const proof = crypto
      .createHmac('sha256', this.appSecret)
      .update(this.accessToken)
      .digest('hex');
    params.set('appsecret_proof', proof);
  }

  /**
   * Make HTTP request with error handling
   */
  private async request(
    url: string,
    options: RequestInit = {}
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ): Promise<any> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new MetaOrderError(
          data.error?.message || 'Meta API request failed',
          data.error?.code,
          data.error?.error_subcode,
          data.error?.fbtrace_id
        );
      }

      return data;
    } catch (error) {
      if (error instanceof MetaOrderError) {
        throw error;
      }
      if (error instanceof Error && error.name === 'AbortError') {
        throw new MetaOrderError('Request timeout', 'TIMEOUT');
      }
      throw new MetaOrderError(
        error instanceof Error ? error.message : 'Unknown error',
        'UNKNOWN'
      );
    } finally {
      clearTimeout(timeoutId);
    }
  }
}

// =============================================================================
// ERROR CLASS
// =============================================================================

/**
 * Custom error for Meta Order API failures
 */
export class MetaOrderError extends Error {
  code: string | number;
  subcode?: number;
  fbtraceId?: string;

  constructor(
    message: string,
    code: string | number = 'UNKNOWN',
    subcode?: number,
    fbtraceId?: string
  ) {
    super(message);
    this.name = 'MetaOrderError';
    this.code = code;
    this.subcode = subcode;
    this.fbtraceId = fbtraceId;
  }
}

// =============================================================================
// FACTORY FUNCTION
// =============================================================================

/**
 * Create a MetaOrderManager instance from integration data
 *
 * @param integration - Facebook integration record
 * @returns MetaOrderManager instance
 */
export function createOrderManager(integration: {
  accessToken: string;
  appSecret?: string | null;
  commerceAccountId?: string | null;
}): MetaOrderManager {
  if (!integration.commerceAccountId) {
    throw new Error('Commerce Account ID is required for order management');
  }

  return new MetaOrderManager({
    accessToken: integration.accessToken,
    appSecret: integration.appSecret || process.env.FACEBOOK_APP_SECRET!,
    commerceAccountId: integration.commerceAccountId,
  });
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Map Meta order status to internal status
 */
export function mapMetaStatusToInternal(
  metaStatus: MetaOrderStatus
): string {
  const statusMap: Record<MetaOrderStatus, string> = {
    FB_PROCESSING: 'PENDING_PAYMENT',
    CREATED: 'PENDING_ACKNOWLEDGEMENT',
    IN_PROGRESS: 'PROCESSING',
    COMPLETED: 'SHIPPED',
    CANCELLED: 'CANCELLED',
  };
  return statusMap[metaStatus] || 'UNKNOWN';
}

/**
 * Map internal status to Meta order status
 */
export function mapInternalStatusToMeta(
  internalStatus: string
): MetaOrderStatus | null {
  const statusMap: Record<string, MetaOrderStatus> = {
    PENDING_PAYMENT: 'FB_PROCESSING',
    PENDING_ACKNOWLEDGEMENT: 'CREATED',
    PROCESSING: 'IN_PROGRESS',
    SHIPPED: 'COMPLETED',
    DELIVERED: 'COMPLETED',
    CANCELLED: 'CANCELLED',
    REFUNDED: 'COMPLETED', // Still COMPLETED on Meta side
  };
  return statusMap[internalStatus] || null;
}

/**
 * Parse monetary amount from Meta format
 *
 * @param metaAmount - Amount object from Meta API
 * @returns Parsed amount as number
 */
export function parseMetaAmount(
  metaAmount: { amount: string; currency: string } | undefined
): { amount: number; currency: string } | null {
  if (!metaAmount) return null;
  return {
    amount: parseFloat(metaAmount.amount),
    currency: metaAmount.currency,
  };
}

