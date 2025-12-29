/**
 * Facebook Inventory Sync Utilities
 * 
 * Real-time inventory sync functions for Facebook Catalog.
 * Can be called from order completion, manual stock updates, etc.
 * 
 * @module lib/facebook/inventory-sync
 */

import { prisma } from '@/lib/prisma';
import { FacebookGraphAPI, logFacebookSync } from './graph-api';
import { decryptIfNeeded } from '@/lib/encryption';

/**
 * Sync a single product's inventory to Facebook
 * 
 * @param productId - StormCom product ID
 * @param newQuantity - New stock quantity
 */
export async function syncProductInventoryToFacebook(
  productId: string,
  newQuantity: number
): Promise<{ success: boolean; error?: string }> {
  try {
    // Get Facebook product mapping
    const fbProduct = await prisma.facebookProduct.findFirst({
      where: { productId },
      include: {
        integration: true,
        product: {
          select: { lowStockThreshold: true },
        },
      },
    });

    if (!fbProduct || !fbProduct.facebookProductId) {
      return { success: false, error: 'Product not synced to Facebook' };
    }

    if (!fbProduct.integration.isActive) {
      return { success: false, error: 'Facebook integration not active' };
    }

    const accessToken = decryptIfNeeded(fbProduct.integration.pageAccessToken);
    const fbApi = new FacebookGraphAPI({
      accessToken,
      pageId: fbProduct.integration.pageId,
    });

    // Determine availability status
    const lowStock = fbProduct.product.lowStockThreshold || 5;
    let availability: string;
    if (newQuantity <= 0) {
      availability = 'out of stock';
    } else if (newQuantity <= lowStock) {
      availability = 'available for order';
    } else {
      availability = 'in stock';
    }

    // Update Facebook product
    await fbApi.updateProduct(fbProduct.facebookProductId, {
      inventory: newQuantity,
      availability: availability as 'in stock' | 'out of stock' | 'preorder' | 'available for order' | 'discontinued',
    });

    // Update local record
    await prisma.facebookProduct.update({
      where: { id: fbProduct.id },
      data: {
        availabilityStatus: availability,
        lastSyncedAt: new Date(),
        syncStatus: 'SYNCED',
      },
    });

    // Log sync
    await logFacebookSync({
      integrationId: fbProduct.integrationId,
      operation: 'SYNC_INVENTORY',
      entityType: 'INVENTORY',
      entityId: productId,
      externalId: fbProduct.facebookProductId,
      status: 'SUCCESS',
    });

    return { success: true };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error(`[Facebook Inventory Sync] Error syncing product ${productId}:`, error);

    // Try to log the error
    try {
      const fbProduct = await prisma.facebookProduct.findFirst({
        where: { productId },
      });
      if (fbProduct) {
        await logFacebookSync({
          integrationId: fbProduct.integrationId,
          operation: 'SYNC_INVENTORY',
          entityType: 'INVENTORY',
          entityId: productId,
          status: 'FAILED',
          errorMessage: `Product ${productId}: ${errorMessage}`,
        });
      }
    } catch (logError) {
      console.error('[Facebook Inventory Sync] Failed to log sync error:', logError);
    }

    return { success: false, error: `Product ${productId}: ${errorMessage}` };
  }
}

/**
 * Sync multiple products' inventory to Facebook (batch)
 * 
 * @param products - Array of { productId, quantity }
 */
export async function syncBatchInventoryToFacebook(
  products: Array<{ productId: string; quantity: number }>
): Promise<{ success: boolean; synced: string[]; failed: string[] }> {
  const synced: string[] = [];
  const failed: string[] = [];

  for (const product of products) {
    const result = await syncProductInventoryToFacebook(
      product.productId,
      product.quantity
    );

    if (result.success) {
      synced.push(product.productId);
    } else {
      failed.push(product.productId);
    }
  }

  return {
    success: failed.length === 0,
    synced,
    failed,
  };
}

/**
 * Hook to be called after order completion to sync inventory
 * 
 * @param orderItems - Order items with productId and quantity
 */
export async function onOrderCompletedSyncInventory(
  orderItems: Array<{ productId: string; quantity: number }>
): Promise<void> {
  // Get current stock for each product
  const productIds = orderItems.map((item) => item.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    select: { id: true, inventoryQty: true },
  });

  const updates = products.map((product) => ({
    productId: product.id,
    quantity: product.inventoryQty,
  }));

  // Fire and forget - don't block order completion
  syncBatchInventoryToFacebook(updates).catch((error) => {
    console.error('Background inventory sync failed:', error);
  });
}
