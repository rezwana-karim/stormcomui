/**
 * Facebook Inventory Sync Service
 * 
 * Handles real-time inventory synchronization between StormCom and Facebook catalog.
 */

import { prisma } from '@/lib/prisma';
import { FacebookGraphAPIClient } from './graph-api-client';
import { decrypt } from './encryption';

/**
 * Inventory update data
 */
export interface InventoryUpdate {
  productId: string;
  quantity: number;
  availability: 'in stock' | 'out of stock' | 'preorder' | 'available for order' | 'discontinued';
}

/**
 * Inventory sync result
 */
export interface InventorySyncResult {
  success: boolean;
  productId: string;
  error?: string;
}

/**
 * Inventory sync service
 */
export class InventorySyncService {
  private client: FacebookGraphAPIClient;
  private integrationId: string;
  private catalogId: string;

  constructor(integrationId: string, catalogId: string, pageAccessToken: string) {
    this.integrationId = integrationId;
    this.catalogId = catalogId;
    this.client = new FacebookGraphAPIClient({ 
      accessToken: pageAccessToken,
      appSecret: process.env.FACEBOOK_APP_SECRET 
    });
  }

  /**
   * Update inventory for a single product
   */
  async updateInventory(update: InventoryUpdate): Promise<InventorySyncResult> {
    try {
      // Get Facebook product mapping
      const facebookProduct = await prisma.facebookProduct.findUnique({
        where: {
          integrationId_productId: {
            integrationId: this.integrationId,
            productId: update.productId,
          },
        },
      });

      if (!facebookProduct?.facebookProductId) {
        return {
          success: false,
          productId: update.productId,
          error: 'Product not synced to Facebook',
        };
      }

      // Get product details for retailer_id
      const product = await prisma.Product.findUnique({
        where: { id: update.productId },
        select: { sku: true, id: true },
      });

      if (!product) {
        return {
          success: false,
          productId: update.productId,
          error: 'Product not found',
        };
      }

      // Update inventory in Facebook catalog
      await this.client.post(
        `/${this.catalogId}/products`,
        {
          retailer_id: product.sku || product.id,
          inventory: update.quantity,
          availability: update.availability,
        }
      );

      // Update inventory snapshot
      await prisma.facebookInventorySnapshot.upsert({
        where: {
          integrationId_productId: {
            integrationId: this.integrationId,
            productId: update.productId,
          },
        },
        create: {
          integrationId: this.integrationId,
          productId: update.productId,
          facebookProductId: update.productId,
          quantity: update.quantity,
          lastSyncAt: new Date(),
          pendingSync: false,
        },
        update: {
          quantity: update.quantity,
          lastSyncAt: new Date(),
          pendingSync: false,
          lastSyncError: null,
        },
      });

      return {
        success: true,
        productId: update.productId,
      };
    } catch (error: unknown) {
      console.error(`Failed to update inventory for product ${update.productId}:`, error);

      const errorMessage = error instanceof Error ? error.message : 'Sync failed';

      // Update error status
      await prisma.facebookInventorySnapshot.upsert({
        where: {
          integrationId_productId: {
            integrationId: this.integrationId,
            productId: update.productId,
          },
        },
        create: {
          integrationId: this.integrationId,
          productId: update.productId,
          facebookProductId: update.productId,
          quantity: update.quantity,
          lastSyncAt: new Date(),
          pendingSync: true,
          lastSyncError: errorMessage,
        },
        update: {
          lastSyncAt: new Date(),
          pendingSync: true,
          lastSyncError: errorMessage,
        },
      });

      return {
        success: false,
        productId: update.productId,
        error: errorMessage,
      };
    }
  }

  /**
   * Update inventory for multiple products
   */
  async updateInventoryBatch(updates: InventoryUpdate[]): Promise<InventorySyncResult[]> {
    return Promise.all(
      updates.map(update => this.updateInventory(update))
    );
  }

  /**
   * Sync all product inventory
   */
  async syncAllInventory(storeId: string): Promise<InventorySyncResult[]> {
    const products = await prisma.Product.findMany({
      where: { storeId },
      select: {
        id: true,
        inventoryQty: true,
      },
    });

    const updates: InventoryUpdate[] = products.map(product => ({
      productId: product.id,
      quantity: product.inventoryQty ?? 0,
      availability: (product.inventoryQty ?? 0) > 0 ? 'in stock' : 'out of stock',
    }));

    return this.updateInventoryBatch(updates);
  }
}

/**
 * Get inventory sync service for a store
 */
export async function getInventorySyncService(
  storeId: string
): Promise<InventorySyncService | null> {
  const integration = await prisma.facebookIntegration.findUnique({
    where: { storeId },
  });

  if (!integration || !integration.isActive) {
    return null;
  }

  if (!integration.catalogId) {
    throw new Error('No catalog configured. Create a catalog first.');
  }

  if (!integration.inventorySyncEnabled) {
    return null;
  }

  const pageAccessToken = decrypt(integration.accessToken);

  return new InventorySyncService(
    integration.id,
    integration.catalogId,
    pageAccessToken
  );
}

/**
 * Queue inventory update for later sync
 * Useful for handling updates when sync service is temporarily unavailable
 */
export async function queueInventoryUpdate(
  storeId: string,
  productId: string,
  quantity: number
): Promise<void> {
  const integration = await prisma.facebookIntegration.findUnique({
    where: { storeId },
    select: { id: true },
  });

  if (!integration) {
    return;
  }

  await prisma.facebookInventorySnapshot.upsert({
    where: {
      integrationId_productId: {
        integrationId: integration.id,
        productId,
      },
    },
    create: {
      integrationId: integration.id,
      productId,
      facebookProductId: productId,
      quantity,
      pendingSync: true,
    },
    update: {
      quantity,
      pendingSync: true,
    },
  });
}

