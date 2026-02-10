/**
 * Meta Catalog Manager
 *
 * Comprehensive class for managing Facebook/Meta Catalog operations
 * using the Graph API v24.0 Batch API.
 *
 * Features:
 * - Batch operations (create, update, delete) up to 5000 items per request
 * - Real-time inventory and price updates
 * - Async batch status checking
 * - Product retrieval and listing with pagination
 * - Catalog creation
 * - appsecret_proof security for all requests
 * - Error handling with retry logic
 *
 * @module lib/integrations/facebook/catalog-manager
 * @see https://developers.facebook.com/docs/marketing-api/catalog
 */

import crypto from 'crypto';

// =============================================================================
// CONSTANTS
// =============================================================================

/** Graph API version for all requests */
const GRAPH_API_VERSION = 'v24.0';

/** Base URL for Graph API requests */
const GRAPH_API_BASE_URL = `https://graph.facebook.com/${GRAPH_API_VERSION}`;

/** Maximum items per batch request (Meta API limit) */
const MAX_BATCH_SIZE = 5000;

/** Default retry count for failed requests */
const DEFAULT_RETRIES = 3;

/** Default timeout for requests in milliseconds */
const DEFAULT_TIMEOUT = 30000;

// =============================================================================
// INTERFACES - Product Data Types
// =============================================================================

/**
 * Availability status for catalog products
 */
export type ProductAvailability =
  | 'in stock'
  | 'out of stock'
  | 'preorder'
  | 'available for order'
  | 'discontinued';

/**
 * Product condition
 */
export type ProductCondition = 'new' | 'refurbished' | 'used';

/**
 * Catalog vertical types
 */
export type CatalogVertical =
  | 'commerce'
  | 'hotels'
  | 'flights'
  | 'destinations'
  | 'home_listings';

/**
 * Product data for catalog operations
 *
 * @example
 * ```typescript
 * const product: CatalogProduct = {
 *   retailerId: 'SKU-12345',
 *   title: 'Blue T-Shirt',
 *   description: 'Comfortable 100% cotton t-shirt',
 *   availability: 'in stock',
 *   condition: 'new',
 *   price: 29.99,
 *   currency: 'USD',
 *   link: 'https://store.example.com/products/blue-tshirt',
 *   imageLink: 'https://store.example.com/images/blue-tshirt.jpg',
 *   brand: 'Example Brand',
 *   quantity: 50,
 * };
 * ```
 */
export interface CatalogProduct {
  /** Unique product identifier (SKU) - used as retailer_id in Meta */
  retailerId: string;
  /** Product title/name */
  title: string;
  /** Product description */
  description: string;
  /** Stock availability status */
  availability: ProductAvailability;
  /** Product condition */
  condition: ProductCondition;
  /** Product price (numeric value) */
  price: number;
  /** Currency code (ISO 4217) */
  currency: string;
  /** URL to product page on your website */
  link: string;
  /** URL to primary product image (minimum 500x500 pixels) */
  imageLink: string;
  /** Product brand name */
  brand: string;
  /** Available quantity for sale on Facebook */
  quantity?: number;
  /** Sale/discounted price */
  salePrice?: number;
  /** Sale price effective date range (ISO 8601: start/end) */
  salePriceEffectiveDate?: string;
  /** Google Product Category for tax calculation */
  googleProductCategory?: string;
  /** Meta's product category ID */
  fbProductCategory?: string;
  /** Groups product variants together */
  itemGroupId?: string;
  /** Size variant */
  size?: string;
  /** Color variant */
  color?: string;
  /** Gender target: male, female, unisex */
  gender?: 'male' | 'female' | 'unisex';
  /** Age group: adult, all ages, teen, kids, toddler, infant, newborn */
  ageGroup?: string;
  /** Material composition */
  material?: string;
  /** Pattern type */
  pattern?: string;
  /** Product type/category path */
  productType?: string;
  /** Custom label 0 for product sets */
  customLabel0?: string;
  /** Custom label 1 for product sets */
  customLabel1?: string;
  /** Custom label 2 for product sets */
  customLabel2?: string;
  /** Custom label 3 for product sets */
  customLabel3?: string;
  /** Custom label 4 for product sets */
  customLabel4?: string;
  /** Additional image URLs (up to 10) */
  additionalImageLinks?: string[];
  /** Shipping weight value */
  shippingWeight?: number;
  /** Shipping weight unit: lb, oz, g, kg */
  shippingWeightUnit?: 'lb' | 'oz' | 'g' | 'kg';
  /** GTIN (Global Trade Item Number) */
  gtin?: string;
  /** MPN (Manufacturer Part Number) */
  mpn?: string;
}

/**
 * Inventory update payload for quick inventory sync
 */
export interface InventoryUpdate {
  /** Product retailer ID */
  retailerId: string;
  /** New quantity */
  quantity: number;
  /** Optional availability override */
  availability?: ProductAvailability;
}

/**
 * Price update payload for quick price sync
 */
export interface PriceUpdate {
  /** Product retailer ID */
  retailerId: string;
  /** New price */
  price: number;
  /** Optional sale price */
  salePrice?: number;
  /** Currency code */
  currency: string;
  /** Optional sale price effective date range */
  salePriceEffectiveDate?: string;
}

// =============================================================================
// INTERFACES - Batch API Types
// =============================================================================

/**
 * Batch request method types
 */
export type BatchMethod = 'CREATE' | 'UPDATE' | 'DELETE';

/**
 * Individual batch request item
 */
export interface BatchRequest {
  /** Operation type */
  method: BatchMethod;
  /** Product retailer ID */
  retailer_id: string;
  /** Product data (not required for DELETE) */
  data?: Record<string, unknown>;
}

/**
 * Validation error/warning for a product
 */
export interface ValidationItem {
  /** Product retailer ID */
  retailer_id: string;
  /** Validation errors */
  errors: Array<{ message: string; code?: number }>;
  /** Validation warnings */
  warnings: Array<{ message: string; code?: number }>;
}

/**
 * Response from batch API operations
 */
export interface BatchResponse {
  /** Batch handles for async status checking */
  handles: string[];
  /** Validation status for each item (if available) */
  validationStatus?: ValidationItem[];
  /** Number of items successfully queued */
  numReceived?: number;
  /** Number of items with errors */
  numInvalid?: number;
}

/**
 * Batch processing status
 */
export type BatchStatus = 'in_progress' | 'finished' | 'error';

/**
 * Batch status check result
 */
export interface BatchStatusResult {
  /** Current processing status */
  status: BatchStatus;
  /** Number of items processed */
  numProcessed: number;
  /** Total number of items */
  numTotal: number;
  /** Errors encountered during processing */
  errors?: Array<{
    /** Error message */
    message: string;
    /** Affected product retailer ID */
    retailer_id: string;
    /** Error code */
    code?: number;
  }>;
  /** Warnings encountered during processing */
  warnings?: Array<{
    /** Warning message */
    message: string;
    /** Affected product retailer ID */
    retailer_id: string;
  }>;
}

// =============================================================================
// INTERFACES - Product Retrieval Types
// =============================================================================

/**
 * Product data returned from catalog
 */
export interface CatalogProductResponse {
  /** Meta product ID */
  id: string;
  /** Retailer product ID */
  retailer_id: string;
  /** Product name */
  name: string;
  /** Product description */
  description?: string;
  /** Availability status */
  availability: ProductAvailability;
  /** Price string with currency */
  price: string;
  /** Product URL */
  url: string;
  /** Image URL */
  image_url: string;
  /** Brand name */
  brand?: string;
  /** Inventory quantity */
  inventory?: number;
  /** Sale price */
  sale_price?: string;
  /** Product condition */
  condition?: ProductCondition;
  /** Item group ID for variants */
  item_group_id?: string;
}

/**
 * Paginated product list response
 */
export interface ProductListResponse {
  /** Array of products */
  products: CatalogProductResponse[];
  /** Pagination info */
  paging?: {
    /** Cursor for pagination */
    cursors?: {
      /** Cursor to previous page */
      before?: string;
      /** Cursor to next page */
      after?: string;
    };
    /** URL to next page */
    next?: string;
    /** URL to previous page */
    previous?: string;
  };
  /** Summary of total count (if requested) */
  summary?: {
    total_count: number;
  };
}

// =============================================================================
// INTERFACES - Catalog Types
// =============================================================================

/**
 * Catalog creation result
 */
export interface CreateCatalogResult {
  /** Created catalog ID */
  id: string;
  /** Catalog name */
  name?: string;
}

/**
 * Catalog information
 */
export interface CatalogInfo {
  /** Catalog ID */
  id: string;
  /** Catalog name */
  name: string;
  /** Catalog vertical */
  vertical: CatalogVertical;
  /** Product count */
  product_count?: number;
  /** Business ID that owns the catalog */
  business?: {
    id: string;
    name: string;
  };
}

// =============================================================================
// INTERFACES - Configuration & Error Types
// =============================================================================

/**
 * Configuration options for MetaCatalogManager
 */
export interface CatalogManagerConfig {
  /** Meta access token */
  accessToken: string;
  /** Catalog ID for operations */
  catalogId: string;
  /** Facebook App Secret for appsecret_proof */
  appSecret?: string;
  /** Number of retries for failed requests */
  retries?: number;
  /** Request timeout in milliseconds */
  timeout?: number;
}

/**
 * Meta Graph API error response
 */
export interface MetaAPIError {
  /** Error message */
  message: string;
  /** Error type */
  type: string;
  /** Error code */
  code: number;
  /** Error subcode */
  error_subcode?: number;
  /** Trace ID for debugging */
  fbtrace_id?: string;
}

/**
 * Custom error class for Meta API errors
 */
export class MetaCatalogError extends Error {
  /** Error type from Meta API */
  public readonly type: string;
  /** Error code from Meta API */
  public readonly code: number;
  /** Error subcode from Meta API */
  public readonly subcode?: number;
  /** Trace ID for Meta support */
  public readonly traceId?: string;

  constructor(error: MetaAPIError) {
    super(error.message);
    this.name = 'MetaCatalogError';
    this.type = error.type;
    this.code = error.code;
    this.subcode = error.error_subcode;
    this.traceId = error.fbtrace_id;
  }

  /**
   * Check if error is a rate limit error
   * Common rate limit codes: 4, 17, 32, 613
   */
  isRateLimitError(): boolean {
    return this.code === 4 || this.code === 17 || this.code === 32 || this.code === 613;
  }

  /**
   * Check if error is a token expired error
   * Code 190 with subcodes 463 or 467 indicates expired/invalid token
   */
  isTokenExpiredError(): boolean {
    return this.code === 190 && (this.subcode === 463 || this.subcode === 467);
  }

  /**
   * Check if error is a permission error
   * Codes 200 and 10 indicate permission issues
   */
  isPermissionError(): boolean {
    return this.code === 200 || this.code === 10;
  }

  /**
   * Check if error is retryable
   */
  isRetryable(): boolean {
    // Rate limits and transient errors are retryable
    return this.isRateLimitError() || this.code === 1 || this.code === 2;
  }
}

// =============================================================================
// META CATALOG MANAGER CLASS
// =============================================================================

/**
 * Meta Catalog Manager
 *
 * Manages Facebook/Meta Product Catalog operations including:
 * - Batch create, update, delete operations
 * - Real-time inventory and price updates
 * - Product retrieval and listing
 * - Batch status monitoring
 * - Catalog creation
 *
 * @example
 * ```typescript
 * const catalog = new MetaCatalogManager({
 *   accessToken: process.env.META_ACCESS_TOKEN!,
 *   catalogId: process.env.META_CATALOG_ID!,
 *   appSecret: process.env.FACEBOOK_APP_SECRET,
 * });
 *
 * // Batch update products
 * const result = await catalog.batchUpdate(products);
 *
 * // Check status
 * const status = await catalog.checkBatchStatus(result.handles[0]);
 *
 * // Quick inventory update
 * await catalog.updateInventory([
 *   { retailerId: 'SKU-001', quantity: 45 },
 *   { retailerId: 'SKU-002', quantity: 0 },
 * ]);
 * ```
 */
export class MetaCatalogManager {
  private readonly accessToken: string;
  private readonly catalogId: string;
  private readonly appSecret?: string;
  private readonly retries: number;
  private readonly timeout: number;

  /**
   * Create a new MetaCatalogManager instance
   *
   * @param config - Configuration options
   * @throws Error if accessToken or catalogId is missing
   */
  constructor(config: CatalogManagerConfig) {
    if (!config.accessToken) {
      throw new Error('accessToken is required');
    }
    if (!config.catalogId) {
      throw new Error('catalogId is required');
    }

    this.accessToken = config.accessToken;
    this.catalogId = config.catalogId;
    this.appSecret = config.appSecret;
    this.retries = config.retries ?? DEFAULT_RETRIES;
    this.timeout = config.timeout ?? DEFAULT_TIMEOUT;
  }

  // ===========================================================================
  // BATCH OPERATIONS
  // ===========================================================================

  /**
   * Batch update existing products in the catalog
   *
   * Updates up to 5000 products per request. For larger batches,
   * products are automatically chunked into multiple requests.
   *
   * @param products - Array of products to update
   * @returns Batch response with handles for status checking
   *
   * @example
   * ```typescript
   * const result = await catalog.batchUpdate([
   *   {
   *     retailerId: 'SKU-001',
   *     title: 'Updated Product Name',
   *     price: 39.99,
   *     currency: 'USD',
   *     // ... other fields
   *   },
   * ]);
   * console.log('Batch handles:', result.handles);
   * ```
   */
  async batchUpdate(products: CatalogProduct[]): Promise<BatchResponse> {
    const requests: BatchRequest[] = products.map((product) => ({
      method: 'UPDATE' as const,
      retailer_id: product.retailerId,
      data: this.formatProductData(product),
    }));

    return this.sendBatch(requests);
  }

  /**
   * Batch create new products in the catalog
   *
   * Creates up to 5000 products per request. For larger batches,
   * products are automatically chunked into multiple requests.
   *
   * @param products - Array of products to create
   * @returns Batch response with handles for status checking
   *
   * @example
   * ```typescript
   * const result = await catalog.batchCreate([
   *   {
   *     retailerId: 'SKU-NEW-001',
   *     title: 'New Product',
   *     description: 'Product description',
   *     availability: 'in stock',
   *     condition: 'new',
   *     price: 29.99,
   *     currency: 'USD',
   *     link: 'https://store.example.com/products/new-product',
   *     imageLink: 'https://store.example.com/images/new-product.jpg',
   *     brand: 'Brand Name',
   *   },
   * ]);
   * ```
   */
  async batchCreate(products: CatalogProduct[]): Promise<BatchResponse> {
    const requests: BatchRequest[] = products.map((product) => ({
      method: 'CREATE' as const,
      retailer_id: product.retailerId,
      data: this.formatProductData(product),
    }));

    return this.sendBatch(requests);
  }

  /**
   * Batch delete products from the catalog
   *
   * Deletes up to 5000 products per request. For larger batches,
   * IDs are automatically chunked into multiple requests.
   *
   * @param retailerIds - Array of product retailer IDs to delete
   * @returns Batch response with handles for status checking
   *
   * @example
   * ```typescript
   * const result = await catalog.batchDelete([
   *   'SKU-OLD-001',
   *   'SKU-OLD-002',
   *   'SKU-OLD-003',
   * ]);
   * ```
   */
  async batchDelete(retailerIds: string[]): Promise<BatchResponse> {
    const requests: BatchRequest[] = retailerIds.map((id) => ({
      method: 'DELETE' as const,
      retailer_id: id,
    }));

    return this.sendBatch(requests);
  }

  // ===========================================================================
  // QUICK UPDATE OPERATIONS
  // ===========================================================================

  /**
   * Update inventory quantities (optimized for frequent updates)
   *
   * Use this method for real-time inventory sync. Only inventory-related
   * fields are sent, minimizing payload size and processing time.
   *
   * @param updates - Array of inventory updates
   * @returns Batch response with handles
   *
   * @example
   * ```typescript
   * await catalog.updateInventory([
   *   { retailerId: 'SKU-001', quantity: 50 },
   *   { retailerId: 'SKU-002', quantity: 0 }, // Will set to 'out of stock'
   *   { retailerId: 'SKU-003', quantity: 10, availability: 'preorder' },
   * ]);
   * ```
   */
  async updateInventory(updates: InventoryUpdate[]): Promise<BatchResponse> {
    const requests: BatchRequest[] = updates.map((update) => ({
      method: 'UPDATE' as const,
      retailer_id: update.retailerId,
      data: {
        quantity_to_sell_on_facebook: update.quantity,
        availability:
          update.availability || (update.quantity > 0 ? 'in stock' : 'out of stock'),
      },
    }));

    return this.sendBatch(requests);
  }

  /**
   * Update product prices (optimized for price sync)
   *
   * Use this method for price updates. Only price-related fields are sent.
   *
   * @param updates - Array of price updates
   * @returns Batch response with handles
   *
   * @example
   * ```typescript
   * await catalog.updatePrices([
   *   { retailerId: 'SKU-001', price: 39.99, currency: 'USD' },
   *   {
   *     retailerId: 'SKU-002',
   *     price: 49.99,
   *     salePrice: 39.99,
   *     currency: 'USD',
   *     salePriceEffectiveDate: '2026-01-01T00:00:00/2026-01-31T23:59:59',
   *   },
   * ]);
   * ```
   */
  async updatePrices(updates: PriceUpdate[]): Promise<BatchResponse> {
    const requests: BatchRequest[] = updates.map((update) => {
      const data: Record<string, unknown> = {
        price: `${update.price} ${update.currency}`,
      };

      if (update.salePrice !== undefined) {
        data.sale_price = `${update.salePrice} ${update.currency}`;
      }

      if (update.salePriceEffectiveDate) {
        data.sale_price_effective_date = update.salePriceEffectiveDate;
      }

      return {
        method: 'UPDATE' as const,
        retailer_id: update.retailerId,
        data,
      };
    });

    return this.sendBatch(requests);
  }

  // ===========================================================================
  // BATCH STATUS
  // ===========================================================================

  /**
   * Check the processing status of a batch operation
   *
   * After submitting a batch request, use this method to poll for completion.
   * Batch processing is asynchronous and may take time for large batches.
   *
   * @param handle - Batch handle from batch operation response
   * @returns Batch status including progress and any errors
   *
   * @example
   * ```typescript
   * const result = await catalog.batchUpdate(products);
   *
   * // Poll for completion
   * let status;
   * do {
   *   await new Promise(r => setTimeout(r, 5000)); // Wait 5 seconds
   *   status = await catalog.checkBatchStatus(result.handles[0]);
   *   console.log(`Progress: ${status.numProcessed}/${status.numTotal}`);
   * } while (status.status === 'in_progress');
   *
   * if (status.errors?.length) {
   *   console.error('Batch errors:', status.errors);
   * }
   * ```
   */
  async checkBatchStatus(handle: string): Promise<BatchStatusResult> {
    const url = this.buildUrl(
      `${this.catalogId}/check_batch_request_status`,
      { handle }
    );

    const response = await this.makeRequest<{
      data?: Array<{
        status: BatchStatus;
        num_processed: number;
        num_total: number;
        errors?: Array<{ message: string; retailer_id: string; code?: number }>;
        warnings?: Array<{ message: string; retailer_id: string }>;
      }>;
    }>(url);

    const statusData = response.data?.[0];

    return {
      status: statusData?.status || 'error',
      numProcessed: statusData?.num_processed || 0,
      numTotal: statusData?.num_total || 0,
      errors: statusData?.errors,
      warnings: statusData?.warnings,
    };
  }

  /**
   * Wait for batch processing to complete
   *
   * Polls batch status until completion or timeout.
   *
   * @param handle - Batch handle from batch operation response
   * @param pollInterval - Interval between status checks in ms (default: 5000)
   * @param maxWaitTime - Maximum wait time in ms (default: 300000 = 5 minutes)
   * @returns Final batch status
   * @throws Error if timeout exceeded
   *
   * @example
   * ```typescript
   * const result = await catalog.batchUpdate(products);
   * const finalStatus = await catalog.waitForBatchCompletion(result.handles[0]);
   * console.log('Batch completed:', finalStatus);
   * ```
   */
  async waitForBatchCompletion(
    handle: string,
    pollInterval: number = 5000,
    maxWaitTime: number = 300000
  ): Promise<BatchStatusResult> {
    const startTime = Date.now();

    while (Date.now() - startTime < maxWaitTime) {
      const status = await this.checkBatchStatus(handle);

      if (status.status !== 'in_progress') {
        return status;
      }

      await this.sleep(pollInterval);
    }

    throw new Error(`Batch processing timeout after ${maxWaitTime}ms`);
  }

  // ===========================================================================
  // PRODUCT RETRIEVAL
  // ===========================================================================

  /**
   * Get a single product from the catalog by retailer ID
   *
   * @param retailerId - Product retailer ID (SKU)
   * @returns Product data or null if not found
   *
   * @example
   * ```typescript
   * const product = await catalog.getProduct('SKU-12345');
   * if (product) {
   *   console.log('Product:', product.name, product.price);
   * }
   * ```
   */
  async getProduct(retailerId: string): Promise<CatalogProductResponse | null> {
    const filter = JSON.stringify({ retailer_id: { eq: retailerId } });
    const fields = [
      'id',
      'retailer_id',
      'name',
      'description',
      'availability',
      'price',
      'url',
      'image_url',
      'brand',
      'inventory',
      'sale_price',
      'condition',
      'item_group_id',
    ].join(',');

    const url = this.buildUrl(`${this.catalogId}/products`, {
      filter,
      fields,
    });

    const response = await this.makeRequest<{
      data?: CatalogProductResponse[];
    }>(url);

    return response.data?.[0] || null;
  }

  /**
   * List products in the catalog with pagination
   *
   * @param limit - Maximum number of products to return (default: 100, max: 500)
   * @param cursor - Pagination cursor from previous response
   * @param fields - Fields to include (optional, uses default set if not provided)
   * @returns Paginated product list
   *
   * @example
   * ```typescript
   * // Get first page
   * const page1 = await catalog.listProducts(100);
   *
   * // Get next page
   * if (page1.paging?.cursors?.after) {
   *   const page2 = await catalog.listProducts(100, page1.paging.cursors.after);
   * }
   *
   * // Iterate through all products
   * let cursor: string | undefined;
   * do {
   *   const page = await catalog.listProducts(100, cursor);
   *   for (const product of page.products) {
   *     console.log(product.retailer_id, product.name);
   *   }
   *   cursor = page.paging?.cursors?.after;
   * } while (cursor);
   * ```
   */
  async listProducts(
    limit: number = 100,
    cursor?: string,
    fields?: string[]
  ): Promise<ProductListResponse> {
    const defaultFields = [
      'id',
      'retailer_id',
      'name',
      'availability',
      'price',
      'inventory',
      'url',
      'image_url',
    ];

    const params: Record<string, string | number> = {
      fields: (fields || defaultFields).join(','),
      limit: Math.min(limit, 500),
    };

    if (cursor) {
      params.after = cursor;
    }

    const url = this.buildUrl(`${this.catalogId}/products`, params);

    const response = await this.makeRequest<{
      data?: CatalogProductResponse[];
      paging?: ProductListResponse['paging'];
      summary?: ProductListResponse['summary'];
    }>(url);

    return {
      products: response.data || [],
      paging: response.paging,
      summary: response.summary,
    };
  }

  /**
   * Get total product count in the catalog
   *
   * @returns Total number of products
   *
   * @example
   * ```typescript
   * const count = await catalog.getProductCount();
   * console.log(`Catalog has ${count} products`);
   * ```
   */
  async getProductCount(): Promise<number> {
    const url = this.buildUrl(`${this.catalogId}/products`, {
      summary: 'true',
      limit: 0,
    });

    const response = await this.makeRequest<{
      summary?: { total_count: number };
    }>(url);

    return response.summary?.total_count || 0;
  }

  // ===========================================================================
  // CATALOG OPERATIONS
  // ===========================================================================

  /**
   * Create a new product catalog
   *
   * @param businessId - Business Manager ID that will own the catalog
   * @param name - Catalog name
   * @param vertical - Catalog vertical type (default: 'commerce')
   * @returns Created catalog info
   *
   * @example
   * ```typescript
   * const newCatalog = await MetaCatalogManager.createCatalog(
   *   accessToken,
   *   'business-123',
   *   'My Store Catalog',
   *   'commerce',
   *   appSecret
   * );
   * console.log('Created catalog:', newCatalog.id);
   * ```
   */
  static async createCatalog(
    accessToken: string,
    businessId: string,
    name: string,
    vertical: CatalogVertical = 'commerce',
    appSecret?: string
  ): Promise<CreateCatalogResult> {
    const url = new URL(
      `${GRAPH_API_BASE_URL}/${businessId}/owned_product_catalogs`
    );

    url.searchParams.set('access_token', accessToken);
    url.searchParams.set('name', name);
    url.searchParams.set('vertical', vertical);

    if (appSecret) {
      const proof = MetaCatalogManager.generateAppSecretProof(
        accessToken,
        appSecret
      );
      url.searchParams.set('appsecret_proof', proof);
    }

    const response = await fetch(url.toString(), { method: 'POST' });
    const data = await response.json();

    if (data.error) {
      throw new MetaCatalogError(data.error);
    }

    return {
      id: data.id,
      name,
    };
  }

  /**
   * Get catalog information
   *
   * @returns Catalog details
   *
   * @example
   * ```typescript
   * const info = await catalog.getCatalogInfo();
   * console.log(`Catalog: ${info.name}, Products: ${info.product_count}`);
   * ```
   */
  async getCatalogInfo(): Promise<CatalogInfo> {
    const url = this.buildUrl(this.catalogId, {
      fields: 'id,name,vertical,product_count,business{id,name}',
    });

    return this.makeRequest<CatalogInfo>(url);
  }

  // ===========================================================================
  // PRIVATE METHODS
  // ===========================================================================

  /**
   * Send batch requests to the catalog API
   *
   * Handles chunking for batches larger than MAX_BATCH_SIZE.
   */
  private async sendBatch(requests: BatchRequest[]): Promise<BatchResponse> {
    if (requests.length === 0) {
      return { handles: [], validationStatus: [] };
    }

    // Split into chunks of MAX_BATCH_SIZE (5000)
    const chunks = this.chunkArray(requests, MAX_BATCH_SIZE);
    const allHandles: string[] = [];
    const allValidation: ValidationItem[] = [];
    let totalReceived = 0;
    let totalInvalid = 0;

    for (const chunk of chunks) {
      const url = this.buildUrl(`${this.catalogId}/batch`);

      const response = await this.makeRequest<{
        handles?: string[];
        validation_status?: ValidationItem[];
        num_received?: number;
        num_invalid?: number;
        error?: MetaAPIError;
      }>(
        url,
        {
          method: 'POST',
          body: JSON.stringify({
            requests: chunk,
          }),
        }
      );

      if (response.handles) {
        allHandles.push(...response.handles);
      }

      if (response.validation_status) {
        allValidation.push(...response.validation_status);
      }

      totalReceived += response.num_received || 0;
      totalInvalid += response.num_invalid || 0;
    }

    return {
      handles: allHandles,
      validationStatus: allValidation.length > 0 ? allValidation : undefined,
      numReceived: totalReceived || undefined,
      numInvalid: totalInvalid || undefined,
    };
  }

  /**
   * Format product data for Meta catalog API
   */
  private formatProductData(product: CatalogProduct): Record<string, unknown> {
    const data: Record<string, unknown> = {
      title: product.title,
      description: product.description,
      availability: product.availability,
      condition: product.condition,
      price: `${product.price} ${product.currency}`,
      link: product.link,
      image_link: product.imageLink,
      brand: product.brand,
    };

    // Optional fields - only include if provided
    if (product.quantity !== undefined) {
      data.quantity_to_sell_on_facebook = product.quantity;
    }

    if (product.salePrice !== undefined) {
      data.sale_price = `${product.salePrice} ${product.currency}`;
    }

    if (product.salePriceEffectiveDate) {
      data.sale_price_effective_date = product.salePriceEffectiveDate;
    }

    if (product.googleProductCategory) {
      data.google_product_category = product.googleProductCategory;
    }

    if (product.fbProductCategory) {
      data.fb_product_category = product.fbProductCategory;
    }

    if (product.itemGroupId) {
      data.item_group_id = product.itemGroupId;
    }

    if (product.size) {
      data.size = product.size;
    }

    if (product.color) {
      data.color = product.color;
    }

    if (product.gender) {
      data.gender = product.gender;
    }

    if (product.ageGroup) {
      data.age_group = product.ageGroup;
    }

    if (product.material) {
      data.material = product.material;
    }

    if (product.pattern) {
      data.pattern = product.pattern;
    }

    if (product.productType) {
      data.product_type = product.productType;
    }

    if (product.gtin) {
      data.gtin = product.gtin;
    }

    if (product.mpn) {
      data.mpn = product.mpn;
    }

    // Custom labels
    if (product.customLabel0) {
      data.custom_label_0 = product.customLabel0;
    }
    if (product.customLabel1) {
      data.custom_label_1 = product.customLabel1;
    }
    if (product.customLabel2) {
      data.custom_label_2 = product.customLabel2;
    }
    if (product.customLabel3) {
      data.custom_label_3 = product.customLabel3;
    }
    if (product.customLabel4) {
      data.custom_label_4 = product.customLabel4;
    }

    // Additional images (up to 10)
    if (product.additionalImageLinks?.length) {
      data.additional_image_link = product.additionalImageLinks
        .slice(0, 10)
        .join(',');
    }

    // Shipping weight
    if (product.shippingWeight !== undefined && product.shippingWeightUnit) {
      data.shipping_weight = `${product.shippingWeight} ${product.shippingWeightUnit}`;
    }

    return data;
  }

  /**
   * Build URL with authentication parameters
   */
  private buildUrl(
    endpoint: string,
    params?: Record<string, string | number | boolean>
  ): string {
    const url = new URL(`${GRAPH_API_BASE_URL}/${endpoint}`);

    // Add access token
    url.searchParams.set('access_token', this.accessToken);

    // Add appsecret_proof if app secret is configured
    if (this.appSecret) {
      const proof = MetaCatalogManager.generateAppSecretProof(
        this.accessToken,
        this.appSecret
      );
      url.searchParams.set('appsecret_proof', proof);
    }

    // Add additional parameters
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null) {
          url.searchParams.set(key, String(value));
        }
      }
    }

    return url.toString();
  }

  /**
   * Make HTTP request with retry logic
   */
  private async makeRequest<T>(
    url: string,
    options: RequestInit = {}
  ): Promise<T> {
    const fetchOptions: RequestInit = {
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= this.retries; attempt++) {
      try {
        // Create abort controller for timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);

        try {
          const response = await fetch(url, {
            ...fetchOptions,
            signal: controller.signal,
          });

          clearTimeout(timeoutId);

          const data = await response.json();

          // Handle Graph API errors
          if (data.error) {
            throw new MetaCatalogError(data.error);
          }

          // Handle HTTP errors
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
          }

          return data as T;
        } finally {
          clearTimeout(timeoutId);
        }
      } catch (error) {
        lastError = error as Error;

        // Don't retry on non-retryable errors
        if (error instanceof MetaCatalogError && !error.isRetryable()) {
          throw error;
        }

        // Exponential backoff before retry
        if (attempt < this.retries) {
          const delay = Math.pow(2, attempt) * 1000;
          await this.sleep(delay);
        }
      }
    }

    throw lastError || new Error('Request failed after retries');
  }

  /**
   * Generate appsecret_proof for API request security
   *
   * Facebook recommends including this with all Graph API requests
   * to prevent token hijacking.
   */
  private static generateAppSecretProof(
    accessToken: string,
    appSecret: string
  ): string {
    return crypto.createHmac('sha256', appSecret).update(accessToken).digest('hex');
  }

  /**
   * Split array into chunks of specified size
   */
  private chunkArray<T>(array: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  }

  /**
   * Sleep utility for delays
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

// =============================================================================
// FACTORY FUNCTION
// =============================================================================

/**
 * Create a MetaCatalogManager instance
 *
 * Factory function for creating catalog manager instances.
 *
 * @param config - Configuration options
 * @returns MetaCatalogManager instance
 *
 * @example
 * ```typescript
 * const catalog = createCatalogManager({
 *   accessToken: process.env.META_ACCESS_TOKEN!,
 *   catalogId: process.env.META_CATALOG_ID!,
 *   appSecret: process.env.FACEBOOK_APP_SECRET,
 * });
 * ```
 */
export function createCatalogManager(
  config: CatalogManagerConfig
): MetaCatalogManager {
  return new MetaCatalogManager(config);
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Validate a CatalogProduct object has all required fields
 *
 * @param product - Product to validate
 * @returns Array of validation errors (empty if valid)
 *
 * @example
 * ```typescript
 * const errors = validateCatalogProduct(product);
 * if (errors.length > 0) {
 *   console.error('Invalid product:', errors);
 * }
 * ```
 */
export function validateCatalogProduct(
  product: Partial<CatalogProduct>
): string[] {
  const errors: string[] = [];
  const required: (keyof CatalogProduct)[] = [
    'retailerId',
    'title',
    'description',
    'availability',
    'condition',
    'price',
    'currency',
    'link',
    'imageLink',
    'brand',
  ];

  for (const field of required) {
    if (!product[field]) {
      errors.push(`Missing required field: ${field}`);
    }
  }

  // Validate URL formats
  if (product.link && !isValidUrl(product.link)) {
    errors.push('Invalid link URL format');
  }

  if (product.imageLink && !isValidUrl(product.imageLink)) {
    errors.push('Invalid imageLink URL format');
  }

  // Validate price
  if (product.price !== undefined && (isNaN(product.price) || product.price < 0)) {
    errors.push('Price must be a non-negative number');
  }

  // Validate currency
  if (product.currency && product.currency.length !== 3) {
    errors.push('Currency must be a 3-letter ISO 4217 code');
  }

  return errors;
}

/**
 * Check if a string is a valid URL
 */
function isValidUrl(string: string): boolean {
  try {
    new URL(string);
    return true;
  } catch {
    return false;
  }
}

/**
 * Convert availability from boolean/number to Meta format
 *
 * @param inStock - Boolean or quantity indicating stock status
 * @returns ProductAvailability string
 *
 * @example
 * ```typescript
 * toMetaAvailability(true);  // 'in stock'
 * toMetaAvailability(false); // 'out of stock'
 * toMetaAvailability(50);    // 'in stock'
 * toMetaAvailability(0);     // 'out of stock'
 * ```
 */
export function toMetaAvailability(
  inStock: boolean | number
): ProductAvailability {
  if (typeof inStock === 'boolean') {
    return inStock ? 'in stock' : 'out of stock';
  }
  return inStock > 0 ? 'in stock' : 'out of stock';
}

/**
 * Format price for Meta catalog (value + currency)
 *
 * @param price - Numeric price value
 * @param currency - ISO 4217 currency code
 * @returns Formatted price string
 *
 * @example
 * ```typescript
 * formatMetaPrice(29.99, 'USD'); // '29.99 USD'
 * ```
 */
export function formatMetaPrice(price: number, currency: string): string {
  return `${price} ${currency.toUpperCase()}`;
}

