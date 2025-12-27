/**
 * Facebook Batch Product Sync API
 * 
 * Optimized endpoint for batch syncing products to Facebook Catalog.
 * Uses Facebook Batch API for better performance (500 products per batch).
 * 
 * POST /api/facebook/products/batch-sync - Batch sync products
 * 
 * @module api/facebook/products/batch-sync
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { FacebookProductData, logFacebookSync } from '@/lib/facebook/graph-api';
import { decryptIfNeeded } from '@/lib/encryption';

const FACEBOOK_GRAPH_API_BASE = 'https://graph.facebook.com/v21.0';
const BATCH_SIZE = 500; // Optimal batch size per research
const MAX_BATCHES_PER_REQUEST = 10; // Limit to prevent timeout

interface BatchItem {
  method: 'POST' | 'DELETE';
  relative_url: string;
  body?: string;
}

interface BatchResult {
  code: number;
  body: string;
}

/**
 * POST /api/facebook/products/batch-sync
 * 
 * Sync products in batches for better performance.
 * 
 * Body:
 * - productIds?: string[] - Specific products to sync (all if omitted)
 * - syncAll?: boolean - Sync all active products
 * - deleteRemoved?: boolean - Delete products from FB that are no longer in store
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { productIds, syncAll = false, deleteRemoved = false } = body;

    // Get store with Facebook integration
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
            products: true,
          },
        },
        products: {
          where: syncAll
            ? { status: 'ACTIVE', deletedAt: null }
            : productIds?.length
              ? { id: { in: productIds }, status: 'ACTIVE', deletedAt: null }
              : { id: 'NONE' }, // No products if neither specified
          include: {
            category: true,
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

    if (!store.facebookIntegration.catalogId) {
      return NextResponse.json({ error: 'Facebook catalog not configured' }, { status: 400 });
    }

    const accessToken = decryptIfNeeded(store.facebookIntegration.pageAccessToken);
    const catalogId = store.facebookIntegration.catalogId;
    const integrationId = store.facebookIntegration.id;

    const results = {
      synced: [] as string[],
      updated: [] as string[],
      deleted: [] as string[],
      failed: [] as { id: string; error: string }[],
      batches: 0,
    };

    // Get existing FB products for comparison
    const existingFbProducts = new Map(
      store.facebookIntegration.products.map(p => [p.productId, p])
    );

    // Prepare batch items
    const batchItems: { productId: string; item: BatchItem }[] = [];

    for (const product of store.products) {
      // Parse images
      let images: string[] = [];
      try {
        images = typeof product.images === 'string' 
          ? JSON.parse(product.images) 
          : (product.images || []);
      } catch {
        images = [];
      }

      // Build Facebook product data
      const fbProductData: FacebookProductData = {
        retailer_id: `stormcom_${product.id}`,
        name: product.name,
        description: product.description || product.name,
        price: `${Math.round(Number(product.price) * 100)}`,
        currency: 'BDT',
        availability: product.inventoryQty > 0 ? 'in stock' : 'out of stock',
        condition: 'new',
        url: `${process.env.NEXT_PUBLIC_APP_URL}/store/${store.slug}/products/${product.slug}`,
        image_url: images[0] || `${process.env.NEXT_PUBLIC_APP_URL}/placeholder.jpg`,
        inventory: product.inventoryQty,
        brand: store.name,
        category: product.category?.name || 'General',
        sku: product.sku || product.id,
      };

      if (images.length > 1) {
        fbProductData.additional_image_urls = images.slice(1, 10);
      }

      const existingFb = existingFbProducts.get(product.id);

      if (existingFb?.facebookProductId) {
        // Update existing product
        batchItems.push({
          productId: product.id,
          item: {
            method: 'POST',
            relative_url: existingFb.facebookProductId,
            body: new URLSearchParams(
              Object.entries(fbProductData).reduce((acc, [k, v]) => {
                if (v !== undefined && v !== null) {
                  acc[k] = typeof v === 'object' ? JSON.stringify(v) : String(v);
                }
                return acc;
              }, {} as Record<string, string>)
            ).toString(),
          },
        });
      } else {
        // Create new product
        batchItems.push({
          productId: product.id,
          item: {
            method: 'POST',
            relative_url: `${catalogId}/products`,
            body: new URLSearchParams(
              Object.entries(fbProductData).reduce((acc, [k, v]) => {
                if (v !== undefined && v !== null) {
                  acc[k] = typeof v === 'object' ? JSON.stringify(v) : String(v);
                }
                return acc;
              }, {} as Record<string, string>)
            ).toString(),
          },
        });
      }
    }

    // Handle deleted products if requested
    if (deleteRemoved) {
      const activeProductIds = new Set(store.products.map(p => p.id));
      for (const [productId, fbProduct] of existingFbProducts) {
        if (!activeProductIds.has(productId) && fbProduct.facebookProductId) {
          batchItems.push({
            productId,
            item: {
              method: 'DELETE',
              relative_url: fbProduct.facebookProductId,
            },
          });
        }
      }
    }

    // Process in batches
    const totalBatches = Math.min(
      Math.ceil(batchItems.length / BATCH_SIZE),
      MAX_BATCHES_PER_REQUEST
    );

    for (let i = 0; i < totalBatches; i++) {
      const startIdx = i * BATCH_SIZE;
      const batchSlice = batchItems.slice(startIdx, startIdx + BATCH_SIZE);
      const startTime = Date.now();

      try {
        // Execute batch request
        const batchUrl = new URL(FACEBOOK_GRAPH_API_BASE);
        batchUrl.searchParams.append('access_token', accessToken);

        const response = await fetch(batchUrl.toString(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            batch: batchSlice.map(b => b.item),
          }),
        });

        if (!response.ok) {
          throw new Error(`Batch request failed: ${response.status}`);
        }

        const batchResults: BatchResult[] = await response.json();

        // Process results
        for (let j = 0; j < batchResults.length; j++) {
          const result = batchResults[j];
          const { productId, item } = batchSlice[j];
          const isDelete = item.method === 'DELETE';
          const isUpdate = !isDelete && existingFbProducts.has(productId);

          if (result.code >= 200 && result.code < 300) {
            if (isDelete) {
              results.deleted.push(productId);
              // Remove from database
              await prisma.facebookProduct.deleteMany({
                where: { integrationId, productId },
              });
            } else {
              const responseBody = JSON.parse(result.body);
              const facebookProductId = responseBody.id || existingFbProducts.get(productId)?.facebookProductId;

              // Update database record
              await prisma.facebookProduct.upsert({
                where: {
                  integrationId_productId: { integrationId, productId },
                },
                update: {
                  facebookProductId,
                  syncStatus: 'SYNCED',
                  lastSyncedAt: new Date(),
                  syncError: null,
                },
                create: {
                  integrationId,
                  productId,
                  facebookProductId: facebookProductId || '',
                  retailerId: `stormcom_${productId}`,
                  syncStatus: 'SYNCED',
                  lastSyncedAt: new Date(),
                  condition: 'new',
                },
              });

              if (isUpdate) {
                results.updated.push(productId);
              } else {
                results.synced.push(productId);
              }
            }
          } else {
            const errorBody = JSON.parse(result.body);
            const errorMessage = errorBody.error?.message || 'Unknown error';
            results.failed.push({ id: productId, error: errorMessage });

            // Update sync status to failed
            if (!isDelete) {
              await prisma.facebookProduct.upsert({
                where: {
                  integrationId_productId: { integrationId, productId },
                },
                update: {
                  syncStatus: 'FAILED',
                  syncError: errorMessage,
                },
                create: {
                  integrationId,
                  productId,
                  facebookProductId: '',
                  retailerId: `stormcom_${productId}`,
                  syncStatus: 'FAILED',
                  syncError: errorMessage,
                  condition: 'new',
                },
              });
            }
          }
        }

        // Log batch sync
        await logFacebookSync({
          integrationId,
          operation: 'BATCH_SYNC',
          entityType: 'PRODUCT_BATCH',
          status: 'SUCCESS',
          duration: Date.now() - startTime,
          requestData: { batchNumber: i + 1, itemCount: batchSlice.length },
        });

        results.batches++;
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Batch request failed';
        
        // Mark all items in failed batch
        for (const { productId } of batchSlice) {
          results.failed.push({ id: productId, error: errorMessage });
        }

        await logFacebookSync({
          integrationId,
          operation: 'BATCH_SYNC',
          entityType: 'PRODUCT_BATCH',
          status: 'FAILED',
          errorMessage,
          duration: Date.now() - startTime,
        });
      }
    }

    // Update last sync timestamp
    await prisma.facebookIntegration.update({
      where: { id: integrationId },
      data: { lastSyncAt: new Date() },
    });

    const hasMore = batchItems.length > totalBatches * BATCH_SIZE;

    return NextResponse.json({
      success: results.failed.length === 0,
      synced: results.synced.length,
      updated: results.updated.length,
      deleted: results.deleted.length,
      failed: results.failed.length,
      batchesProcessed: results.batches,
      hasMore,
      remainingProducts: hasMore ? batchItems.length - (totalBatches * BATCH_SIZE) : 0,
      details: {
        synced: results.synced,
        updated: results.updated,
        deleted: results.deleted,
        failed: results.failed,
      },
    });
  } catch (error) {
    console.error('Facebook batch sync error:', error);
    return NextResponse.json(
      { error: 'Failed to batch sync products' },
      { status: 500 }
    );
  }
}
