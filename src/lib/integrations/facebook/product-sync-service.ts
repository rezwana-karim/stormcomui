/**
 * Facebook Product Sync Service
 * 
 * Handles syncing products from StormCom to Facebook catalog.
 * Supports both individual product updates and batch operations.
 */

import { prisma } from '@/lib/prisma';
import { FacebookGraphAPIClient } from './graph-api-client';
import { SYNC_CONFIG } from './constants';
import { decrypt } from './encryption';

/**
 * Product data for Facebook catalog
 */
export interface FacebookProductData {
  id: string;
  retailer_id: string;
  name: string;
  description: string;
  url: string;
  image_url: string;
  brand?: string;
  price: number;
  currency: string;
  availability: 'in stock' | 'out of stock' | 'preorder' | 'available for order' | 'discontinued';
  condition: 'new' | 'refurbished' | 'used';
  google_product_category?: string;
  product_type?: string;
  sale_price?: number;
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
      const product = await prisma.product.findUnique({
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

      if (facebookProduct?.facebookProductId) {
        // Update existing product
        await this.client.post(
          `/${this.catalogId}/products`,
          productData as unknown as Record<string, unknown>
        );
        facebookProductId = facebookProduct.facebookProductId;
      } else {
        // Create new product
        const response = await this.client.post<{ id: string }>(
          `/${this.catalogId}/products`,
          productData as unknown as Record<string, unknown>
        );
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
      console.error(`Failed to sync product ${productId}:`, error);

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
          facebookProductId: '',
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
    const products = await prisma.product.findMany({
      where: { storeId },
      select: { id: true },
    });

    const productIds = products.map(p => p.id);
    return this.syncProductsBatch(productIds);
  }

  /**
   * Map StormCom product to Facebook product format
   */
  private mapProductToFacebookFormat(product: Record<string, unknown>): FacebookProductData {
    const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
    const productUrl = `${baseUrl}/products/${(product.slug as string) || (product.id as string)}`;
    
    // Determine availability based on inventory
    let availability: FacebookProductData['availability'] = 'in stock';
    if (product.stock !== undefined && product.stock !== null) {
      availability = (product.stock as number) > 0 ? 'in stock' : 'out of stock';
    }

    const result: FacebookProductData = {
      id: product.id as string,
      retailer_id: (product.sku as string) || (product.id as string),
      name: product.name as string,
      description: (product.description as string) || (product.name as string),
      url: productUrl,
      image_url: ((product.images as string[])?.[0]) || (product.image as string) || `${baseUrl}/placeholder.jpg`,
      brand: (product.brand as string) || ((product.store as Record<string, unknown>)?.name as string) || 'StormCom',
      price: (product.price as number) * 100, // Convert to cents
      currency: ((product.store as Record<string, unknown>)?.currency as string) || 'USD', // Use store currency if available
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
