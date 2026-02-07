/**
 * Facebook Product Sync Service
 * 
 * Handles syncing products from StormCom to Facebook catalog.
 * Supports both individual product updates and batch operations.
 */

import { prisma } from '@/lib/prisma';
import { FacebookGraphAPIClient, FacebookAPIError } from './graph-api-client';
import { SYNC_CONFIG } from './constants';
import { decrypt } from './encryption';

/**
 * Product data for Facebook catalog
 * Note: No 'id' field - Facebook generates product IDs internally.
 * Use 'retailer_id' as your unique identifier.
 * 
 * CRITICAL: Price format must be in CENTS with currency included
 * Example: "$25.00" → "2500 USD"
 * Facebook API error if wrong: "(#100) Param price must be an integer"
 */
export interface FacebookProductData {
  retailer_id: string;
  name: string;
  description: string;
  url: string;
  image_url: string; // Facebook requires image_url field
  brand?: string;
  price: number; // Integer cents (e.g., 2500 for $25.00) - MUST be number type!
  currency: string; // Required separate field: "USD", "EUR", etc.
  availability: 'in stock' | 'out of stock' | 'preorder' | 'available for order' | 'discontinued';
  condition: 'new' | 'refurbished' | 'used';
  google_product_category?: string;
  product_type?: string;
  sale_price?: string; // Format: "2000 USD" (cents + space + currency code)
  sale_price_effective_date?: string;
  inventory?: number;
}

/**
 * Product sync result
 */
export interface SyncResult {
  success: boolean;
  productId: string;
  facebookProductId?: string;
  error?: string;
}

/**
 * Batch sync result
 */
export interface BatchSyncResult {
  totalProducts: number;
  successCount: number;
  errorCount: number;
  results: SyncResult[];
  catalogId?: string;
}

/**
 * Product sync service
 */
export class ProductSyncService {
  private client: FacebookGraphAPIClient;
  private integrationId: string;
  private catalogId: string;
  private pageAccessToken: string;

  constructor(integrationId: string, catalogId: string, pageAccessToken: string) {
    this.integrationId = integrationId;
    this.catalogId = catalogId;
    this.pageAccessToken = pageAccessToken;
    this.client = new FacebookGraphAPIClient({ 
      accessToken: pageAccessToken,
      appSecret: process.env.FACEBOOK_APP_SECRET 
    });
  }

  /**
   * Create a product catalog
   */
  static async createCatalog(
    integrationId: string,
    businessId: string,
    catalogName: string,
    pageAccessToken: string
  ): Promise<{ catalogId: string; error?: string }> {
    try {
      const client = new FacebookGraphAPIClient({ 
        accessToken: pageAccessToken,
        appSecret: process.env.FACEBOOK_APP_SECRET 
      });
      
      const response = await client.post<{ id: string }>(
        `/${businessId}/owned_product_catalogs`,
        {
          name: catalogName,
          vertical: 'commerce',
        }
      );

      const catalogId = response.id;

      // Update integration with catalog ID
      await prisma.facebookIntegration.update({
        where: { id: integrationId },
        data: {
          catalogId,
          catalogName,
          updatedAt: new Date(),
        },
      });

      return { catalogId };
    } catch (error: unknown) {
      console.error('Failed to create catalog:', error);
      return {
        catalogId: '',
        error: error instanceof Error ? error.message : 'Failed to create catalog',
      };
    }
  }

  /**
   * Sync a single product to Facebook
   */
  async syncProduct(productId: string): Promise<SyncResult> {
    try {
      // Get product from database
      const product = await prisma.Product.findUnique({
        where: { id: productId },
        include: {
          store: true,
        },
      });

      if (!product) {
        return {
          success: false,
          productId,
          error: 'Product not found',
        };
      }

      // Get existing Facebook product mapping
      const facebookProduct = await prisma.facebookProduct.findUnique({
        where: {
          integrationId_productId: {
            integrationId: this.integrationId,
            productId,
          },
        },
      });

      // Map product data to Facebook format
      const productData = this.mapProductToFacebookFormat(product);

      let facebookProductId: string;

      // DEBUG: Log the product data being sent
      console.log(`[ProductSync] Syncing product ${productId} to catalog ${this.catalogId}`);
      console.log('[ProductSync] Product data:', JSON.stringify(productData, null, 2));
      
      // Warn if using localhost URLs (won't work with Facebook)
      // Sanitize URL to remove trailing whitespace, CRLF characters, or slashes
      const rawBaseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
      const baseUrl = rawBaseUrl.trim().replace(/[\r\n]+/g, '').replace(/\/+$/, '');
      if (baseUrl.includes('localhost')) {
        console.warn('[ProductSync] WARNING: Using localhost URLs. Facebook requires publicly accessible HTTPS URLs.');
        console.warn('[ProductSync] SOLUTION: Use ngrok (https://ngrok.com) or deploy to a staging server with HTTPS.');
        console.warn('[ProductSync] Example: ngrok http 3000, then set NEXTAUTH_URL=https://your-ngrok-url.ngrok.io');
      }

      if (facebookProduct?.facebookProductId) {
        // Update existing product
        console.log(`[ProductSync] Updating existing product: ${facebookProduct.facebookProductId}`);
        await this.client.post(
          `/${this.catalogId}/products`,
          productData as unknown as Record<string, unknown>
        );
        facebookProductId = facebookProduct.facebookProductId;
      } else {
        // Create new product
        console.log(`[ProductSync] Creating new product in catalog`);
        const response = await this.client.post<{ id: string }>(
          `/${this.catalogId}/products`,
          productData as unknown as Record<string, unknown>
        );
        console.log(`[ProductSync] Created product with ID: ${response.id}`);
        facebookProductId = response.id;
      }

      // Update or create Facebook product mapping
      await prisma.facebookProduct.upsert({
        where: {
          integrationId_productId: {
            integrationId: this.integrationId,
            productId,
          },
        },
        create: {
          integrationId: this.integrationId,
          productId,
          facebookProductId,
          catalogId: this.catalogId,
          syncStatus: 'synced',
          lastSyncAt: new Date(),
          lastSyncedData: JSON.stringify(productData),
        },
        update: {
          facebookProductId,
          syncStatus: 'synced',
          lastSyncAt: new Date(),
          lastSyncError: null,
          syncAttempts: 0,
          lastSyncedData: JSON.stringify(productData),
        },
      });

      return {
        success: true,
        productId,
        facebookProductId,
      };
    } catch (error: unknown) {
      // Log detailed error information
      if (error instanceof FacebookAPIError) {
        console.error(`Failed to sync product ${productId}:`, {
          message: error.message,
          type: error.type,
          code: error.code,
          subcode: error.subcode,
          traceId: error.traceId,
        });
      } else {
        console.error(`Failed to sync product ${productId}:`, error);
      }

      const errorMessage = error instanceof Error ? error.message : 'Sync failed';

      // Update error status
      await prisma.facebookProduct.upsert({
        where: {
          integrationId_productId: {
            integrationId: this.integrationId,
            productId,
          },
        },
        create: {
          integrationId: this.integrationId,
          productId,
          facebookProductId: null,
          catalogId: this.catalogId,
          syncStatus: 'error',
          lastSyncAt: new Date(),
          lastSyncError: errorMessage,
          syncAttempts: 1,
        },
        update: {
          syncStatus: 'error',
          lastSyncAt: new Date(),
          lastSyncError: errorMessage,
          syncAttempts: {
            increment: 1,
          },
        },
      });

      return {
        success: false,
        productId,
        error: errorMessage,
      };
    }
  }

  /**
   * Sync multiple products in batch
   */
  async syncProductsBatch(productIds: string[]): Promise<BatchSyncResult> {
    const results: SyncResult[] = [];
    let successCount = 0;
    let errorCount = 0;

    // Create batch job record
    const batchJob = await prisma.facebookBatchJob.create({
      data: {
        storeId: await this.getStoreId(),
        totalItems: productIds.length,
        status: 'in_progress',
      },
    });

    // Process in chunks to avoid overwhelming the API
    const chunkSize = SYNC_CONFIG.BATCH_SIZE;
    
    for (let i = 0; i < productIds.length; i += chunkSize) {
      const chunk = productIds.slice(i, i + chunkSize);
      
      // Sync products in parallel within each chunk
      const chunkResults = await Promise.all(
        chunk.map(productId => this.syncProduct(productId))
      );

      results.push(...chunkResults);
      successCount += chunkResults.filter(r => r.success).length;
      errorCount += chunkResults.filter(r => !r.success).length;

      // Update batch job progress
      await prisma.facebookBatchJob.update({
        where: { id: batchJob.id },
        data: {
          successCount,
          errorCount,
          errors: errorCount > 0 
            ? JSON.stringify(chunkResults.filter(r => !r.success).map(r => ({
                productId: r.productId,
                error: r.error,
              })))
            : null,
        },
      });

      // Small delay between chunks to respect rate limits
      if (i + chunkSize < productIds.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    // Mark batch job as completed
    await prisma.facebookBatchJob.update({
      where: { id: batchJob.id },
      data: {
        status: errorCount === productIds.length ? 'failed' : 'completed',
        completedAt: new Date(),
      },
    });

    // Update integration sync stats
    await prisma.facebookIntegration.update({
      where: { id: this.integrationId },
      data: {
        lastSyncAt: new Date(),
        updatedAt: new Date(),
      },
    });

    return {
      totalProducts: productIds.length,
      successCount,
      errorCount,
      results,
      catalogId: this.catalogId,
    };
  }

  /**
   * Check batch job status by ID
   */
  async checkBatchStatus(batchJobId: string): Promise<{
    status: string;
    totalItems: number;
    successCount: number;
    errorCount: number;
    errors?: Array<{ productId: string; error: string }>;
    progress: number;
  }> {
    const batchJob = await prisma.facebookBatchJob.findUnique({
      where: { id: batchJobId },
    });

    if (!batchJob) {
      throw new Error(`Batch job ${batchJobId} not found`);
    }

    const progress = batchJob.totalItems > 0 
      ? ((batchJob.successCount + batchJob.errorCount) / batchJob.totalItems) * 100 
      : 0;

    return {
      status: batchJob.status,
      totalItems: batchJob.totalItems,
      successCount: batchJob.successCount,
      errorCount: batchJob.errorCount,
      errors: batchJob.errors ? JSON.parse(batchJob.errors) : undefined,
      progress: Math.round(progress),
    };
  }

  /**
   * Poll batch job until completion with exponential backoff
   */
  async pollBatchStatus(
    batchJobId: string,
    options: {
      maxAttempts?: number;
      initialDelay?: number;
      maxDelay?: number;
      onProgress?: (progress: number) => void;
    } = {}
  ): Promise<{
    status: string;
    totalItems: number;
    successCount: number;
    errorCount: number;
    errors?: Array<{ productId: string; error: string }>;
  }> {
    const {
      maxAttempts = 60,
      initialDelay = 1000,
      maxDelay = 30000,
      onProgress,
    } = options;

    let attempts = 0;
    let delay = initialDelay;

    while (attempts < maxAttempts) {
      const status = await this.checkBatchStatus(batchJobId);

      // Report progress if callback provided
      if (onProgress) {
        onProgress(status.progress);
      }

      // Check if batch job is complete
      if (status.status === 'completed' || status.status === 'failed') {
        return status;
      }

      // Wait before next poll with exponential backoff
      await new Promise(resolve => setTimeout(resolve, delay));
      
      // Increase delay for next attempt (exponential backoff)
      delay = Math.min(delay * 1.5, maxDelay);
      attempts++;
    }

    throw new Error('Batch job polling timeout');
  }

  /**
   * Get store ID from integration
   */
  private async getStoreId(): Promise<string> {
    const integration = await prisma.facebookIntegration.findUnique({
      where: { id: this.integrationId },
      select: { storeId: true },
    });

    if (!integration) {
      throw new Error('Integration not found');
    }

    return integration.storeId;
  }

  /**
   * Sync all products for a store
   */
  async syncAllProducts(storeId: string): Promise<BatchSyncResult> {
    const products = await prisma.Product.findMany({
      where: { storeId },
      select: { id: true },
    });

    const productIds = products.map(p => p.id);
    return this.syncProductsBatch(productIds);
  }

  /**
   * Map StormCom product to Facebook product format
   * 
   * Facebook Catalog API requires:
   * - retailer_id: your unique identifier
   * - price: format "10.00" (amount ONLY, no currency)
   * - currency: separate field with ISO 4217 code ("USD", "EUR", etc.)
   * - image_link: FULLY QUALIFIED URL to product image
   * - url: FULLY QUALIFIED link to product page
   */
  private mapProductToFacebookFormat(product: Record<string, unknown>): FacebookProductData {
    // IMPORTANT: Facebook requires HTTPS URLs, not HTTP
    // For development, use a publicly accessible HTTPS URL or ngrok tunnel
    // Sanitize URL to remove trailing whitespace, CRLF characters, or slashes
    const rawBaseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
    let baseUrl = rawBaseUrl.trim().replace(/[\r\n]+/g, '').replace(/\/+$/, '');
    
    // Force HTTPS for Facebook (required by their API)
    // In development, you should use ngrok or deploy to a staging server
    if (baseUrl.startsWith('http://localhost')) {
      // For local development, use a placeholder public URL
      // TODO: Replace with ngrok URL or staging URL
      baseUrl = 'https://example.com'; // Facebook requires publicly accessible HTTPS URLs
    } else if (baseUrl.startsWith('http://')) {
      baseUrl = baseUrl.replace('http://', 'https://');
    }
    
    const productUrl = `${baseUrl}/products/${(product.slug as string) || (product.id as string)}`;
    
    // Determine availability based on inventory
    let availability: FacebookProductData['availability'] = 'in stock';
    if (product.stock !== undefined && product.stock !== null) {
      availability = (product.stock as number) > 0 ? 'in stock' : 'out of stock';
    }

    // Get currency from store or default to USD
    const currency = ((product.store as Record<string, unknown>)?.currency as string) || 'USD';
    
    // Format price in CENTS as NUMBER (e.g., 2500 for $25.00)
    // Facebook requires: price as integer (number type) + separate currency string
    const priceValue = (product.price as number) || 0;
    const priceInCents = Math.round(priceValue * 100); // Convert to cents as number

    // Extract image URL - handle both JSON string and array formats
    // Facebook requires HTTPS and publicly accessible URLs
    // Using placeholder.com as a reliable publicly accessible image service
    let imageUrl = 'https://via.placeholder.com/800x800.png?text=Product+Image';
    const imagesField = product.images;
    const imageField = product.image;
    
    if (imagesField) {
      // Handle JSON string format (stored as "[\"url1\", \"url2\"]")
      if (typeof imagesField === 'string') {
        try {
          const parsed = JSON.parse(imagesField);
          if (Array.isArray(parsed) && parsed.length > 0) {
            imageUrl = parsed[0];
          }
        } catch {
          // If not valid JSON, use as-is if it looks like a URL
          if (imagesField.startsWith('http')) {
            imageUrl = imagesField;
          }
        }
      } else if (Array.isArray(imagesField) && imagesField.length > 0) {
        // Handle actual array format
        imageUrl = imagesField[0] as string;
      }
    } else if (imageField && typeof imageField === 'string' && imageField.startsWith('http')) {
      imageUrl = imageField;
    }

    // Ensure image URL is fully qualified and uses HTTPS
    if (!imageUrl.startsWith('http')) {
      imageUrl = `${baseUrl}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
    }
    
    // Facebook requires HTTPS URLs - enforce this
    if (imageUrl.startsWith('http://')) {
      // Convert HTTP to HTTPS or use placeholder if localhost
      if (imageUrl.includes('localhost')) {
        imageUrl = 'https://via.placeholder.com/800x800.png?text=Product+Image';
      } else {
        imageUrl = imageUrl.replace('http://', 'https://');
      }
    }

    const result: FacebookProductData = {
      retailer_id: (product.sku as string) || (product.id as string),
      name: product.name as string,
      description: (product.description as string) || (product.name as string),
      url: productUrl,
      image_url: imageUrl,
      brand: (product.brand as string) || ((product.store as Record<string, unknown>)?.name as string) || 'StormCom',
      price: priceInCents, // Integer cents as number (e.g., 2500 for $25.00)
      currency, // Separate currency field (e.g., "USD")
      availability,
      condition: 'new',
      inventory: (product.stock as number) || 0,
    };
    
    if (product.category) {
      result.product_type = product.category as string;
    }
    
    return result;
  }

  /**
   * Delete a product from Facebook catalog
   */
  async deleteProduct(productId: string): Promise<SyncResult> {
    try {
      const facebookProduct = await prisma.facebookProduct.findUnique({
        where: {
          integrationId_productId: {
            integrationId: this.integrationId,
            productId,
          },
        },
      });

      if (!facebookProduct?.facebookProductId) {
        return {
          success: false,
          productId,
          error: 'Product not found in Facebook catalog',
        };
      }

      // Delete from Facebook
      await this.client.delete(`/${facebookProduct.facebookProductId}`);

      // Delete mapping
      await prisma.facebookProduct.delete({
        where: {
          integrationId_productId: {
            integrationId: this.integrationId,
            productId,
          },
        },
      });

      return {
        success: true,
        productId,
      };
    } catch (error: unknown) {
      console.error(`Failed to delete product ${productId}:`, error);
      return {
        success: false,
        productId,
        error: error instanceof Error ? error.message : 'Delete failed',
      };
    }
  }
}

/**
 * Get product sync service for a store
 */
export async function getProductSyncService(
  storeId: string
): Promise<ProductSyncService | null> {
  const integration = await prisma.facebookIntegration.findUnique({
    where: { storeId },
  });

  if (!integration || !integration.isActive) {
    return null;
  }

  if (!integration.catalogId) {
    throw new Error('No catalog configured. Create a catalog first.');
  }

  // Decrypt access token with error handling
  let pageAccessToken: string;
  try {
    pageAccessToken = decrypt(integration.accessToken);
  } catch (error) {
    console.error('[ProductSyncService] Failed to decrypt access token:', error);
    throw new Error('Invalid or corrupted access token. Please reconnect your Facebook integration.');
  }

  return new ProductSyncService(
    integration.id,
    integration.catalogId,
    pageAccessToken
  );
}

