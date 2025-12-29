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
 * Allowed Facebook API domains for SSRF prevention.
 * Only these hostnames are allowed for external API calls.
 */
const ALLOWED_FACEBOOK_HOSTS = ['graph.facebook.com', 'www.facebook.com'];

/**
 * Sanitize user input for safe logging.
 * Removes control characters that could be used for log injection attacks.
 */
function sanitizeForLog(input: string | null | undefined): string {
  if (!input) return '';
  return input.replace(/[\x00-\x1F\x7F\r\n\t]/g, '');
}

/**
 * Validate that a URL only targets allowed Facebook domains.
 * Prevents SSRF attacks where user input could redirect to internal services.
 * 
 * @param url - The URL to validate
 * @returns true if the URL targets an allowed Facebook domain
 */
function validateFacebookUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return ALLOWED_FACEBOOK_HOSTS.includes(parsed.hostname) && parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Validate that a Facebook Page ID is in the expected numeric format.
 * Prevents injection of malicious values.
 * 
 * @param pageId - The page ID to validate
 * @returns true if the page ID is a valid numeric string
 */
export function validatePageId(pageId: string): boolean {
  return /^\d+$/.test(pageId);
}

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
   * 
   * @param method - HTTP method to use
   * @param endpoint - API endpoint path (e.g., "/me/accounts")
   * @param data - Request body data for POST/PUT requests
   * @param options - Additional options including query params
   * @throws {FacebookAPIError} If the request fails or URL validation fails
   */
  private async request<T = FacebookAPIResponse>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    endpoint: string,
    data?: Record<string, unknown>,
    options?: { params?: Record<string, string> }
  ): Promise<T> {
    const url = new URL(`${FACEBOOK_GRAPH_API_BASE_URL}${endpoint}`);
    
    // SSRF Prevention: Validate the constructed URL targets only allowed Facebook domains
    if (!validateFacebookUrl(url.toString())) {
      console.error(`[Facebook API] SSRF blocked: Invalid URL target - ${sanitizeForLog(url.hostname)}`);
      throw new FacebookAPIError('Invalid API endpoint: URL validation failed');
    }
    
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

  /**
   * Debug access token to check validity and permissions
   * 
   * @param accessToken - Token to debug
   * @returns Token debug information including scopes and validity
   */
  static async debugAccessToken(accessToken: string): Promise<{
    isValid: boolean;
    scopes: string[];
    userId: string;
    appId: string;
    expiresAt: Date | null;
    hasBusinessManagement: boolean;
    hasPagesShowList: boolean;
  }> {
    const url = new URL(`${FACEBOOK_GRAPH_API_BASE_URL}/debug_token`);
    url.searchParams.append('input_token', accessToken);
    url.searchParams.append(
      'access_token',
      `${process.env.FACEBOOK_APP_ID}|${process.env.FACEBOOK_APP_SECRET}`
    );

    const response = await fetch(url.toString());
    const data = await response.json();

    if (!response.ok) {
      throw new FacebookAPIError(
        data.error?.message || 'Failed to debug token',
        data.error?.code,
        data.error?.type
      );
    }

    const tokenData = data.data;
    const scopes = tokenData.scopes || [];

    return {
      isValid: tokenData.is_valid || false,
      scopes,
      userId: tokenData.user_id,
      appId: tokenData.app_id,
      expiresAt: tokenData.expires_at ? new Date(tokenData.expires_at * 1000) : null,
      hasBusinessManagement: scopes.includes('business_management'),
      hasPagesShowList: scopes.includes('pages_show_list'),
    };
  }

  /**
   * Get user's granted permissions
   * 
   * @param accessToken - User access token
   * @returns List of granted permissions
   */
  static async getUserPermissions(accessToken: string): Promise<{
    granted: string[];
    declined: string[];
    expired: string[];
  }> {
    const url = new URL(`${FACEBOOK_GRAPH_API_BASE_URL}/me/permissions`);
    url.searchParams.append('access_token', accessToken);

    const response = await fetch(url.toString());
    const data = await response.json();

    if (!response.ok) {
      throw new FacebookAPIError(
        data.error?.message || 'Failed to get user permissions',
        data.error?.code,
        data.error?.type
      );
    }

    const granted: string[] = [];
    const declined: string[] = [];
    const expired: string[] = [];

    for (const perm of data.data || []) {
      if (perm.status === 'granted') {
        granted.push(perm.permission);
      } else if (perm.status === 'declined') {
        declined.push(perm.permission);
      } else if (perm.status === 'expired') {
        expired.push(perm.permission);
      }
    }

    return { granted, declined, expired };
  }

  /**
   * Fetch user's Facebook Pages with comprehensive error handling
   * 
   * ⚠️ IMPORTANT: Requires business_management permission for Business Manager pages (2023+ requirement)
   * See: https://developers.facebook.com/docs/graph-api/changelog/non-versioned-changes/nvc-2023#user-accounts
   * 
   * @param accessToken - User access token (must have pages_show_list + business_management)
   * @returns Array of pages with metadata
   */
  static async getUserPages(accessToken: string): Promise<Array<{
    id: string;
    name: string;
    access_token?: string;
    category?: string;
    tasks?: string[];
  }>> {
    const url = new URL(`${FACEBOOK_GRAPH_API_BASE_URL}/me/accounts`);
    url.searchParams.append('access_token', accessToken);
    url.searchParams.append('fields', 'id,name,access_token,category,tasks');
    url.searchParams.append('limit', '100');

    const response = await fetch(url.toString());
    const data = await response.json();

    if (!response.ok) {
      throw new FacebookAPIError(
        data.error?.message || 'Failed to fetch user pages',
        data.error?.code,
        data.error?.type
      );
    }

    // Check if pages array is empty (common issue)
    if (!data.data || data.data.length === 0) {
      // Verify token has required permissions
      const permissions = await this.getUserPermissions(accessToken);
      
      if (!permissions.granted.includes('business_management')) {
        throw new FacebookAPIError(
          'Missing business_management permission. This is required for Pages owned by Business Manager. Please re-authenticate with business_management scope.',
          1349048,
          'OAuthException'
        );
      }

      if (!permissions.granted.includes('pages_show_list')) {
        throw new FacebookAPIError(
          'Missing pages_show_list permission. Please re-authenticate with required permissions.',
          1349048,
          'OAuthException'
        );
      }

      // If permissions are granted but no pages returned, provide guidance
      throw new FacebookAPIError(
        'No Facebook Pages found. Possible causes: (1) User is not Admin on any Pages, (2) User is not listed in App Roles (Admin/Developer/Tester), (3) Pages not migrated to New Pages Experience. Try using manual Page ID entry.',
        10,
        'OAuthException'
      );
    }

    return data.data;
  }
}

/**
 * Get Facebook Graph API client for a store
 * 
 * @param storeId - The store ID to get the client for
 * @returns FacebookGraphAPI client or null if not available/expired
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
    /**
     * Token has expired. Facebook Page Access Tokens obtained through Graph API
     * are typically long-lived (60+ days for pages), but can still expire.
     * 
     * Current behavior: Return null to prevent failed API calls.
     * This requires the user to re-authenticate through the OAuth flow.
     * 
     * Future enhancement: Implement automatic token refresh using the
     * long-lived token exchange endpoint:
     * GET /{page-id}?fields=access_token&access_token={user-access-token}
     * 
     * @see https://developers.facebook.com/docs/facebook-login/guides/access-tokens/
     */
    console.warn(`[Facebook API] Token expired for store ${sanitizeForLog(storeId)} - re-authentication required`);
    
    // Mark integration as needing re-authentication
    await prisma.facebookIntegration.update({
      where: { storeId },
      data: { isActive: false },
    }).catch((err) => {
      console.error('[Facebook API] Failed to mark integration as inactive:', err);
    });
    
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
