/**
 * Facebook Graph API Client
 * 
 * Wrapper for Facebook Graph API v21.0 operations
 * Handles authentication, rate limiting, and error handling
 * 
 * @module lib/facebook/graph-api
 */

import { prisma } from '@/lib/prisma';

const FACEBOOK_GRAPH_API_VERSION = 'v21.0';
const FACEBOOK_GRAPH_API_BASE_URL = `https://graph.facebook.com/${FACEBOOK_GRAPH_API_VERSION}`;

/**
 * Facebook API Error
 */
export class FacebookAPIError extends Error {
  constructor(
    message: string,
    public code?: number,
    public type?: string,
    public fbTraceId?: string
  ) {
    super(message);
    this.name = 'FacebookAPIError';
  }
}

/**
 * Generic Facebook API Response
 */
export interface FacebookAPIResponse {
  [key: string]: unknown;
}

/**
 * Facebook Graph API Client Options
 */
interface GraphAPIOptions {
  accessToken: string;
  pageId?: string;
}

/**
 * Product data for Facebook Catalog
 */
export interface FacebookProductData {
  retailer_id: string;
  name: string;
  description: string;
  price: string; // In minor units (e.g., "2999" for 29.99 BDT)
  currency: string;
  availability: 'in stock' | 'out of stock' | 'preorder' | 'available for order' | 'discontinued';
  condition: 'new' | 'refurbished' | 'used';
  url: string;
  image_url: string;
  additional_image_urls?: string[];
  brand?: string;
  inventory?: number;
  category?: string;
  sku?: string;
  weight?: string;
  sale_price?: string;
  sale_price_effective_date?: string;
  gtin?: string;
}

/**
 * Order status update data
 */
export interface OrderStatusUpdate {
  state: 'CREATED' | 'PROCESSING' | 'SHIPPED' | 'COMPLETED' | 'CANCELLED' | 'REFUNDED';
  tracking_info?: {
    tracking_number: string;
    carrier: string;
    shipping_method?: string;
  };
}

/**
 * Message data for Facebook Messenger
 */
export interface FacebookMessageData {
  recipient: {
    id: string;
  };
  message: {
    text?: string;
    attachment?: Record<string, unknown>;
    quick_replies?: Array<{
      content_type: string;
      title: string;
      payload: string;
    }>;
  };
  messaging_type?: 'RESPONSE' | 'UPDATE' | 'MESSAGE_TAG';
  tag?: string;
}

/**
 * Facebook Graph API Client
 */
export class FacebookGraphAPI {
  private accessToken: string;
  private pageId?: string;

  constructor(options: GraphAPIOptions) {
    this.accessToken = options.accessToken;
    this.pageId = options.pageId;
  }

  /**
   * Make a request to Facebook Graph API
   */
  private async request<T = FacebookAPIResponse>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    endpoint: string,
    data?: Record<string, unknown>,
    options?: { params?: Record<string, string> }
  ): Promise<T> {
    const url = new URL(`${FACEBOOK_GRAPH_API_BASE_URL}${endpoint}`);
    
    // Add access token to query params
    url.searchParams.append('access_token', this.accessToken);
    
    // Add additional query params
    if (options?.params) {
      Object.entries(options.params).forEach(([key, value]) => {
        url.searchParams.append(key, value);
      });
    }

    const requestOptions: RequestInit = {
      method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    if (data && (method === 'POST' || method === 'PUT')) {
      requestOptions.body = JSON.stringify(data);
    }

    try {
      const response = await fetch(url.toString(), requestOptions);
      const responseData = await response.json();

      if (!response.ok) {
        throw new FacebookAPIError(
          responseData.error?.message || 'Facebook API request failed',
          responseData.error?.code,
          responseData.error?.type,
          responseData.error?.fbtrace_id
        );
      }

      return responseData as T;
    } catch (error) {
      if (error instanceof FacebookAPIError) {
        throw error;
      }
      throw new FacebookAPIError(
        error instanceof Error ? error.message : 'Unknown error occurred'
      );
    }
  }

  /**
   * Create a product catalog
   */
  async createCatalog(name: string): Promise<{ id: string }> {
    if (!this.pageId) {
      throw new Error('Page ID required for catalog creation');
    }

    return this.request<{ id: string }>('POST', `/${this.pageId}/product_catalogs`, {
      name,
      vertical: 'commerce',
    });
  }

  /**
   * Add a product to catalog
   */
  async createProduct(catalogId: string, product: FacebookProductData): Promise<{ id: string }> {
    return this.request<{ id: string }>('POST', `/${catalogId}/products`, product as unknown as Record<string, unknown>);
  }

  /**
   * Update a product
   */
  async updateProduct(productId: string, updates: Partial<FacebookProductData>): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>('POST', `/${productId}`, updates);
  }

  /**
   * Delete a product
   */
  async deleteProduct(productId: string): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>('DELETE', `/${productId}`);
  }

  /**
   * Batch update products
   */
  async batchUpdateProducts(updates: Array<{
    method: 'POST' | 'DELETE';
    relative_url: string;
    body?: string;
  }>): Promise<FacebookAPIResponse> {
    return this.request('POST', '/', {
      batch: updates,
    });
  }

  /**
   * Get order details
   */
  async getOrder(orderId: string): Promise<FacebookAPIResponse> {
    return this.request(
      'GET',
      `/${orderId}`,
      undefined,
      {
        params: {
          fields: 'id,buyer_details,shipping_address,order_status,created,items{quantity,price_per_unit,product_name,product_id,retailer_id},payment_status,total_price,currency',
        },
      }
    );
  }

  /**
   * Update order status
   */
  async updateOrderStatus(orderId: string, update: OrderStatusUpdate): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>('POST', `/${orderId}/order_status`, update as unknown as Record<string, unknown>);
  }

  /**
   * Send a message via Messenger
   */
  async sendMessage(message: FacebookMessageData): Promise<{ message_id: string }> {
    return this.request<{ message_id: string }>('POST', '/me/messages', message as unknown as Record<string, unknown>);
  }

  /**
   * Subscribe to page webhooks
   */
  async subscribePageWebhooks(appId: string, fields: string[]): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>('POST', `/${appId}/subscriptions`, {
      object: 'page',
      callback_url: process.env.NEXT_PUBLIC_APP_URL + '/api/webhooks/facebook',
      fields: fields.join(','),
      verify_token: process.env.FACEBOOK_WEBHOOK_VERIFY_TOKEN,
    });
  }

  /**
   * Get long-lived access token (60 days)
   */
  static async getLongLivedToken(shortLivedToken: string): Promise<{
    access_token: string;
    expires_in: number;
  }> {
    const url = new URL(`${FACEBOOK_GRAPH_API_BASE_URL}/oauth/access_token`);
    url.searchParams.append('grant_type', 'fb_exchange_token');
    url.searchParams.append('client_id', process.env.FACEBOOK_APP_ID!);
    url.searchParams.append('client_secret', process.env.FACEBOOK_APP_SECRET!);
    url.searchParams.append('fb_exchange_token', shortLivedToken);

    const response = await fetch(url.toString());
    const data = await response.json();

    if (!response.ok) {
      throw new FacebookAPIError(
        data.error?.message || 'Failed to exchange token',
        data.error?.code,
        data.error?.type
      );
    }

    return data;
  }

  /**
   * Get page access token from user access token
   */
  static async getPageAccessToken(userAccessToken: string, pageId: string): Promise<{
    access_token: string;
    id: string;
  }> {
    const url = new URL(`${FACEBOOK_GRAPH_API_BASE_URL}/${pageId}`);
    url.searchParams.append('fields', 'access_token');
    url.searchParams.append('access_token', userAccessToken);

    const response = await fetch(url.toString());
    const data = await response.json();

    if (!response.ok) {
      throw new FacebookAPIError(
        data.error?.message || 'Failed to get page access token',
        data.error?.code,
        data.error?.type
      );
    }

    return data;
  }
}

/**
 * Get Facebook Graph API client for a store
 */
export async function getFacebookAPIClient(storeId: string): Promise<FacebookGraphAPI | null> {
  const integration = await prisma.facebookIntegration.findUnique({
    where: { storeId },
  });

  if (!integration || !integration.isActive) {
    return null;
  }

  // Check if token is expired
  if (integration.tokenExpiresAt && integration.tokenExpiresAt < new Date()) {
    // TODO: Implement token refresh logic
    console.warn(`Facebook token expired for store ${storeId}`);
    return null;
  }

  return new FacebookGraphAPI({
    accessToken: integration.pageAccessToken,
    pageId: integration.pageId,
  });
}

/**
 * Log Facebook sync operation
 */
export async function logFacebookSync(params: {
  integrationId: string;
  operation: string;
  entityType: string;
  entityId?: string;
  externalId?: string;
  status: 'SUCCESS' | 'FAILED' | 'PENDING';
  errorMessage?: string;
  errorCode?: string;
  requestData?: Record<string, unknown>;
  responseData?: Record<string, unknown>;
  duration?: number;
}): Promise<void> {
  await prisma.facebookSyncLog.create({
    data: {
      integrationId: params.integrationId,
      operation: params.operation,
      entityType: params.entityType,
      entityId: params.entityId,
      externalId: params.externalId,
      status: params.status,
      errorMessage: params.errorMessage,
      errorCode: params.errorCode,
      requestData: params.requestData ? JSON.stringify(params.requestData) : undefined,
      responseData: params.responseData ? JSON.stringify(params.responseData) : undefined,
      duration: params.duration,
    },
  });
}
