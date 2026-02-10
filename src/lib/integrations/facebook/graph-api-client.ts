/**
 * Facebook Graph API Client
 * 
 * Provides a typed, authenticated HTTP client for interacting with
 * Facebook's Graph API v21.0.
 * 
 * Features:
 * - Automatic appsecret_proof generation
 * - Rate limit handling
 * - Error response parsing
 * - Retry logic with exponential backoff
 * 
 * @module lib/integrations/facebook/graph-api-client
 */

import { generateAppSecretProof } from './encryption';

// Use v24.0 for latest Commerce Platform features
const GRAPH_API_VERSION = 'v24.0';
const BASE_URL = `https://graph.facebook.com/${GRAPH_API_VERSION}`;

/**
 * Facebook Graph API error response
 */
export interface FacebookError {
  message: string;
  type: string;
  code: number;
  error_subcode?: number;
  fbtrace_id?: string;
}

/**
 * Graph API response wrapper
 */
export interface GraphAPIResponse<T = unknown> {
  data?: T;
  error?: FacebookError;
  paging?: {
    cursors?: {
      before?: string;
      after?: string;
    };
    next?: string;
    previous?: string;
  };
}

/**
 * Client configuration
 */
export interface FacebookClientConfig {
  accessToken: string;
  appSecret?: string; // Required for appsecret_proof
}

/**
 * Request options
 */
export interface RequestOptions {
  method?: 'GET' | 'POST' | 'DELETE';
  params?: Record<string, string | number | boolean | undefined>;
  body?: Record<string, unknown> | string;
  retries?: number;
}

/**
 * Facebook Graph API Client
 */
export class FacebookGraphAPIClient {
  private accessToken: string;
  private appSecret?: string;

  constructor(config: FacebookClientConfig) {
    this.accessToken = config.accessToken;
    this.appSecret = config.appSecret;
  }

  /**
   * Make an authenticated request to Graph API
   */
  async request<T = unknown>(
    endpoint: string,
    options: RequestOptions = {}
  ): Promise<T> {
    const {
      method = 'GET',
      params = {},
      body,
      retries = 3,
    } = options;

    // Build URL with query parameters
    const url = new URL(`${BASE_URL}/${endpoint.replace(/^\//, '')}`);
    
    // Add access token
    url.searchParams.set('access_token', this.accessToken);
    
    // Add appsecret_proof if app secret is provided
    if (this.appSecret) {
      const proof = generateAppSecretProof(this.accessToken, this.appSecret);
      url.searchParams.set('appsecret_proof', proof);
    }
    
    // Add other query parameters
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    });

    // Make HTTP request
    const fetchOptions: RequestInit = {
      method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    if (body && (method === 'POST' || method === 'DELETE')) {
      fetchOptions.body = typeof body === 'string' ? body : JSON.stringify(body);
    }

    // DEBUG: Log request details
    console.log('[GraphAPI] Request:', {
      url: url.toString(),
      method,
      body: fetchOptions.body,
    });

    let lastError: Error | null = null;
    
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const response = await fetch(url.toString(), fetchOptions);
        const data = await response.json() as GraphAPIResponse<T>;

        // Handle Graph API errors
        if (data.error) {
          throw new FacebookAPIError(data.error);
        }

        // Handle HTTP errors
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        return data as T;
      } catch (error) {
        lastError = error as Error;
        
        // Don't retry on 4xx errors (except rate limits)
        if (
          error instanceof FacebookAPIError &&
          error.code >= 400 &&
          error.code < 500 &&
          error.code !== 429
        ) {
          throw error;
        }
        
        // Exponential backoff
        if (attempt < retries) {
          const delay = Math.pow(2, attempt) * 1000;
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    throw lastError || new Error('Request failed after retries');
  }

  /**
   * GET request
   */
  async get<T = unknown>(
    endpoint: string,
    params?: Record<string, string | number | boolean | undefined>
  ): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET', params });
  }

  /**
   * POST request
   */
  async post<T = unknown>(
    endpoint: string,
    body?: Record<string, unknown>,
    params?: Record<string, string | number | boolean | undefined>
  ): Promise<T> {
    return this.request<T>(endpoint, { method: 'POST', body, params });
  }

  /**
   * DELETE request
   */
  async delete<T = unknown>(
    endpoint: string,
    params?: Record<string, string | number | boolean | undefined>
  ): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE', params });
  }
}

/**
 * Custom error class for Facebook API errors
 */
export class FacebookAPIError extends Error {
  public type: string;
  public code: number;
  public subcode?: number;
  public traceId?: string;

  constructor(error: FacebookError) {
    super(error.message);
    this.name = 'FacebookAPIError';
    this.type = error.type;
    this.code = error.code;
    this.subcode = error.error_subcode;
    this.traceId = error.fbtrace_id;
  }

  /**
   * Check if error is rate limit error
   */
  isRateLimitError(): boolean {
    return this.code === 4 || this.code === 17 || this.code === 32 || this.code === 613;
  }

  /**
   * Check if error is token expired error
   */
  isTokenExpiredError(): boolean {
    return this.code === 190 && (this.subcode === 463 || this.subcode === 467);
  }

  /**
   * Check if error is permission error
   */
  isPermissionError(): boolean {
    return this.code === 200 || this.code === 10;
  }
}

/**
 * Create a Facebook Graph API client
 * 
 * @example
 * const client = createFacebookClient({
 *   accessToken: decryptedToken,
 *   appSecret: process.env.FACEBOOK_APP_SECRET
 * });
 * 
 * const page = await client.get('/me');
 */
export function createFacebookClient(config: FacebookClientConfig): FacebookGraphAPIClient {
  return new FacebookGraphAPIClient(config);
}

