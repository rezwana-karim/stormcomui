/**
 * Facebook Inventory Sync API
 * 
 * Endpoints for syncing inventory levels to Facebook Catalog.
 * Supports both single product and batch updates.
 * 
 * POST /api/facebook/inventory/sync - Sync inventory for products
 * 
 * @module api/facebook/inventory/sync
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { FacebookGraphAPI, logFacebookSync } from '@/lib/facebook/graph-api';
import { decryptIfNeeded } from '@/lib/encryption';

/**
 * POST /api/facebook/inventory/sync - Sync inventory to Facebook
 * 
 * Body: { productIds?: string[], syncAll?: boolean }
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { productIds, syncAll = false } = body;

    // Get user's store with Facebook integration
    const store = await prisma.store.findFirst({
      where: {
        organization: {
          memberships: {
            some: { userId: session.user.id },
          },
        },
      },
      include: {
        facebookIntegration: {
          include: {
            products: {
              where: syncAll
                ? {}
                : productIds?.length
                  ? { productId: { in: productIds } }
                  : {},
              include: {
                product: {
                  select: {
                    id: true,
                    name: true,
                    inventoryQty: true,
                    lowStockThreshold: true,
                    status: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!store) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 });
    }

    if (!store.facebookIntegration?.isActive) {
      return NextResponse.json({ error: 'Facebook integration not active' }, { status: 400 });
    }

    const accessToken = decryptIfNeeded(store.facebookIntegration.pageAccessToken);
    const fbApi = new FacebookGraphAPI({
      accessToken,
      pageId: store.facebookIntegration.pageId,
    });

    const results = {
      updated: [] as string[],
      failed: [] as { id: string; error: string }[],
    };

    // Build batch update requests
    const batchRequests = store.facebookIntegration.products
      .filter((fp: typeof store.facebookIntegration.products[0]) => fp.facebookProductId && fp.product.status === 'ACTIVE')
      .map((fbProduct: typeof store.facebookIntegration.products[0]) => {
        const quantity = fbProduct.product.inventoryQty;
        const lowStock = fbProduct.product.lowStockThreshold || 5;
        
        let availability: string;
        if (quantity <= 0) {
          availability = 'out of stock';
        } else if (quantity <= lowStock) {
          availability = 'available for order'; // Limited quantity
        } else {
          availability = 'in stock';
        }

        return {
          productId: fbProduct.productId,
          facebookProductId: fbProduct.facebookProductId,
          updates: {
            inventory: quantity,
            availability,
          },
        };
      });

    // Batch update in groups of 50 (Facebook limit)
    const batchSize = 50;
    for (let i = 0; i < batchRequests.length; i += batchSize) {
      const batch = batchRequests.slice(i, i + batchSize);
      
      try {
        const batchPayload = batch.map((item: typeof batch[0]) => ({
          method: 'POST' as const,
          relative_url: `/${item.facebookProductId}`,
          body: `inventory=${item.updates.inventory}&availability=${encodeURIComponent(item.updates.availability)}`,
        }));

        await fbApi.batchUpdateProducts(batchPayload);

        // Update local records
        for (const item of batch) {
          await prisma.facebookProduct.update({
            where: {
              integrationId_productId: {
                integrationId: store.facebookIntegration!.id,
                productId: item.productId,
              },
            },
            data: {
              availabilityStatus: item.updates.availability,
              lastSyncedAt: new Date(),
              syncStatus: 'SYNCED',
            },
          });
          results.updated.push(item.productId);
        }

        // Log successful batch sync
        await logFacebookSync({
          integrationId: store.facebookIntegration!.id,
          operation: 'SYNC_INVENTORY_BATCH',
          entityType: 'INVENTORY',
          status: 'SUCCESS',
          requestData: { count: batch.length, batchIndex: Math.floor(i / batchSize) },
        });
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Batch update failed';
        
        for (const item of batch) {
          results.failed.push({ id: item.productId, error: errorMessage });
        }

        await logFacebookSync({
          integrationId: store.facebookIntegration!.id,
          operation: 'SYNC_INVENTORY_BATCH',
          entityType: 'INVENTORY',
          status: 'FAILED',
          errorMessage,
        });
      }
    }

    // Update last sync timestamp
    await prisma.facebookIntegration.update({
      where: { id: store.facebookIntegration.id },
      data: { lastSyncAt: new Date() },
    });

    return NextResponse.json({
      success: true,
      updatedCount: results.updated.length,
      failedCount: results.failed.length,
      updated: results.updated,
      failed: results.failed,
    });
  } catch (error) {
    console.error('Facebook inventory sync error:', error);
    return NextResponse.json(
      { error: 'Failed to sync inventory' },
      { status: 500 }
    );
  }
}
