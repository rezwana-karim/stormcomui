/**
 * Facebook Integration Constants
 * 
 * Central configuration for Facebook Shop integration.
 * 
 * @module lib/integrations/facebook/constants
 */

/**
 * Facebook App configuration
 * Set these in environment variables
 */
export const FACEBOOK_CONFIG = {
  APP_ID: process.env.FACEBOOK_APP_ID || '',
  APP_SECRET: process.env.FACEBOOK_APP_SECRET || '',
  APP_TOKEN: process.env.FACEBOOK_APP_TOKEN || '',
  CLIENT_TOKEN: process.env.FACEBOOK_CLIENT_TOKEN || '',
  GRAPH_API_VERSION: 'v24.0', // Updated to latest stable version (Jan 2026)
  WEBHOOK_VERIFY_TOKEN: process.env.FACEBOOK_WEBHOOK_VERIFY_TOKEN || '',
  // System User for server-to-server API calls
  SYSTEM_USER_ID: process.env.FACEBOOK_SYSTEM_USER_ID || '',
  SYSTEM_USER_TOKEN: process.env.FACEBOOK_SYSTEM_USER_TOKEN || '',
  // Business and Page IDs
  BUSINESS_ID: process.env.FACEBOOK_BUSINESS_ID || '',
  PAGE_ID: process.env.FACEBOOK_PAGE_ID || '',
  // Dataset/Pixel ID for Conversions API
  DATASET_ID: process.env.FACEBOOK_DATASET_ID || process.env.META_PIXEL_ID || '',
  PIXEL_ID: process.env.META_PIXEL_ID || process.env.FACEBOOK_DATASET_ID || '',
  // OAuth Access Level
  ACCESS_LEVEL: process.env.FACEBOOK_ACCESS_LEVEL || 'STANDARD',
} as const;

/**
 * Required OAuth permissions for Facebook Shop integration
 * Note: commerce_management was deprecated - use catalog_management instead
 */
export const FACEBOOK_PERMISSIONS = [
  'pages_manage_metadata',    // Create and manage shop
  'pages_read_engagement',    // Read page content and comments
  'pages_show_list',          // List pages user manages
  'pages_messaging',          // Send and receive messages
  'catalog_management',       // Create and update product catalogs (replaces commerce_management)
  'business_management',      // Access business accounts
] as const;

/**
 * Sanitize URL by removing trailing whitespace, CRLF, and ensuring no trailing slash
 * This fixes issues where environment variables may contain Windows line endings
 */
export function sanitizeUrl(url: string): string {
  return url
    .trim()                    // Remove leading/trailing whitespace
    .replace(/[\r\n]+/g, '')   // Remove carriage returns and newlines
    .replace(/\/+$/, '');       // Remove trailing slashes
}

/**
 * OAuth redirect URIs
 */
export const getOAuthRedirectUri = (baseUrl: string) => {
  const sanitizedBaseUrl = sanitizeUrl(baseUrl);
  return `${sanitizedBaseUrl}/api/integrations/facebook/oauth/callback`;
};

/**
 * Facebook Graph API base URL
 */
export const GRAPH_API_BASE_URL = `https://graph.facebook.com/${FACEBOOK_CONFIG.GRAPH_API_VERSION}`;

/**
 * OAuth URLs
 */
export const OAUTH_URLS = {
  AUTHORIZE: `https://www.facebook.com/dialog/oauth`,  // OAuth dialog doesn't use API version
  ACCESS_TOKEN: `${GRAPH_API_BASE_URL}/oauth/access_token`,
} as const;

/**
 * Product sync batch size
 * Facebook allows up to 5000 items per batch request
 */
export const BATCH_SYNC_SIZE = 1000;

/**
 * Sync configuration
 */
export const SYNC_CONFIG = {
  BATCH_SIZE: BATCH_SYNC_SIZE,
  CHUNK_DELAY_MS: 1000, // Delay between batches
  MAX_RETRIES: 3,
  RETRY_DELAY_MS: 2000,
} as const;

/**
 * Rate limits
 */
export const RATE_LIMITS = {
  GRAPH_API_CALLS_PER_HOUR: 200,
  GRAPH_API_CALLS_PER_DAY: 4800,
  BATCH_REQUESTS_PER_BATCH: 50,
  MAX_IMAGES_PER_PRODUCT: 20,
} as const;

/**
 * Sync intervals (minutes)
 */
export const SYNC_INTERVALS = {
  INVENTORY: 15,      // Real-time inventory sync every 15 minutes
  PRODUCTS: 60,       // Full product sync every hour
  ORDERS: 5,          // Order webhook fallback polling every 5 minutes
  TOKEN_REFRESH: 1440, // Check token validity daily
} as const;

/**
 * Token expiry buffer (days)
 * Refresh tokens this many days before expiry
 */
export const TOKEN_REFRESH_BUFFER_DAYS = 7;

/**
 * Webhook event types
 */
export const WEBHOOK_EVENTS = {
  ORDER_CREATED: 'order.created',
  ORDER_UPDATED: 'order.updated',
  ORDER_CANCELLED: 'order.cancelled',
  ORDER_REFUNDED: 'order.refunded',
  MESSAGES: 'messages',
  MESSAGING_POSTBACKS: 'messaging_postbacks',
  FEED: 'feed',
  COMMENTS: 'comments',
} as const;

/**
 * Facebook order status mapping to StormCom
 */
export const ORDER_STATUS_MAP = {
  CREATED: 'PENDING',
  PROCESSING: 'PROCESSING',
  SHIPPED: 'SHIPPED',
  DELIVERED: 'DELIVERED',
  CANCELLED: 'CANCELED',
  REFUNDED: 'REFUNDED',
} as const;

/**
 * Product availability status mapping
 */
export const AVAILABILITY_MAP = {
  ACTIVE: 'in stock',
  DRAFT: 'out of stock',
  ARCHIVED: 'discontinued',
} as const;

/**
 * Retry configuration for failed operations
 */
export const RETRY_CONFIG = {
  MAX_ATTEMPTS: 3,
  INITIAL_DELAY_MS: 1000,
  MAX_DELAY_MS: 30000,
  BACKOFF_MULTIPLIER: 2,
} as const;

/**
 * Error tracking thresholds
 */
export const ERROR_THRESHOLDS = {
  MAX_CONSECUTIVE_ERRORS: 5,      // Disable integration after this many errors
  ERROR_RATE_WINDOW_HOURS: 24,    // Track error rate over this window
  MAX_ERROR_RATE_PERCENT: 50,     // Alert if error rate exceeds this
} as const;

/**
 * Validate Facebook configuration
 * Throws if required environment variables are missing
 */
export function validateFacebookConfig(): void {
  const missing: string[] = [];
  
  if (!FACEBOOK_CONFIG.APP_ID) {
    missing.push('FACEBOOK_APP_ID');
  }
  
  if (!FACEBOOK_CONFIG.APP_SECRET) {
    missing.push('FACEBOOK_APP_SECRET');
  }
  
  if (!FACEBOOK_CONFIG.WEBHOOK_VERIFY_TOKEN) {
    missing.push('FACEBOOK_WEBHOOK_VERIFY_TOKEN');
  }
  
  if (!process.env.FACEBOOK_ENCRYPTION_KEY) {
    missing.push('FACEBOOK_ENCRYPTION_KEY');
  }
  
  if (missing.length > 0) {
    throw new Error(
      `Missing required Facebook configuration:\n${missing.map(v => `  - ${v}`).join('\n')}\n\n` +
      'Please set these in your .env.local file.\n' +
      'Generate FACEBOOK_ENCRYPTION_KEY with: node -e "console.log(crypto.randomBytes(32).toString(\'hex\'))"'
    );
  }
}

