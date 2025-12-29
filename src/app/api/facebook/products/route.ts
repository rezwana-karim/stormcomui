/**
 * Facebook Product Sync API
 * 
 * Endpoints for syncing products to Facebook Catalog.
 * 
 * POST /api/facebook/products/sync - Sync selected products
 * GET /api/facebook/products - Get product sync status
 * 
 * @module api/facebook/products/sync
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { FacebookGraphAPI, logFacebookSync, FacebookProductData } from '@/lib/facebook/graph-api';
import { decryptIfNeeded } from '@/lib/encryption';

/**
 * GET /api/facebook/products - Get product sync status
 */
export async function GET(_req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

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
              include: {
                product: {
                  select: {
                    id: true,
                    name: true,
                    sku: true,
                    images: true,
                    price: true,
                  },
                },
              },
            },
          },
        },
        products: {
          select: {
            id: true,
            name: true,
            sku: true,
            images: true,
            price: true,
            status: true,
          },
          where: { status: 'ACTIVE', deletedAt: null },
        },
      },
    });

    if (!store) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 });
    }

    if (!store.facebookIntegration) {
      return NextResponse.json({ error: 'Facebook integration not connected' }, { status: 400 });
    }

    // Map products with their sync status
    const productsWithStatus = store.products.map((product: typeof store.products[0]) => {
      const fbProduct = store.facebookIntegration?.products.find(
        (fp: typeof store.facebookIntegration.products[0]) => fp.productId === product.id
      );

      return {
        id: product.id,
        name: product.name,
        sku: product.sku || '',
        thumbnail: product.images?.[0] || null,
        price: product.price,
        facebookSyncStatus: fbProduct?.syncStatus?.toLowerCase() || 'not_synced',
        lastSyncedAt: fbProduct?.lastSyncedAt?.toISOString() || null,
        facebookProductId: fbProduct?.facebookProductId || null,
        retailerId: fbProduct?.retailerId || null,
      };
    });

    return NextResponse.json({
      products: productsWithStatus,
      integration: {
        isActive: store.facebookIntegration.isActive,
        catalogId: store.facebookIntegration.catalogId,
        lastSyncAt: store.facebookIntegration.lastSyncAt,
      },
    });
  } catch (error) {
    console.error('Get Facebook products error:', error);
    return NextResponse.json(
      { error: 'Failed to get product sync status' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/facebook/products/sync - Sync products to Facebook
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
        facebookIntegration: true,
        products: {
          where: syncAll
            ? { status: 'ACTIVE', deletedAt: null }
            : { id: { in: productIds }, status: 'ACTIVE', deletedAt: null },
          include: {
            category: true,
          },
        },
      },
    });

    if (!store) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 });
    }

    if (!store.facebookIntegration || !store.facebookIntegration.isActive) {
      return NextResponse.json({ error: 'Facebook integration not active' }, { status: 400 });
    }

    if (!store.facebookIntegration.catalogId) {
      return NextResponse.json({ error: 'Facebook catalog not configured' }, { status: 400 });
    }

    // Decrypt access token
    const accessToken = decryptIfNeeded(store.facebookIntegration.pageAccessToken);

    // Initialize Facebook API client
    const fbApi = new FacebookGraphAPI({
      accessToken,
      pageId: store.facebookIntegration.pageId,
    });

    const results = {
      synced: [] as string[],
      failed: [] as { id: string; error: string }[],
    };

    // Sync each product
    for (const product of store.products) {
      const startTime = Date.now();
      
      try {
        // Parse images JSON
        let images: string[] = [];
        try {
          images = typeof product.images === 'string' ? JSON.parse(product.images) : (product.images || []);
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

        // Add additional images if available
        if (images.length > 1) {
          fbProductData.additional_image_urls = images.slice(1, 10);
        }

        // Check if product already synced
        const existingFbProduct = await prisma.facebookProduct.findUnique({
          where: {
            integrationId_productId: {
              integrationId: store.facebookIntegration.id,
              productId: product.id,
            },
          },
        });

        let facebookProductId: string;

        if (existingFbProduct?.facebookProductId) {
          // Update existing product
          await fbApi.updateProduct(existingFbProduct.facebookProductId, fbProductData);
          facebookProductId = existingFbProduct.facebookProductId;
        } else {
          // Create new product
          const result = await fbApi.createProduct(
            store.facebookIntegration.catalogId!,
            fbProductData
          );
          facebookProductId = result.id;
        }

        // Update or create FacebookProduct record
        await prisma.facebookProduct.upsert({
          where: {
            integrationId_productId: {
              integrationId: store.facebookIntegration.id,
              productId: product.id,
            },
          },
          update: {
            facebookProductId,
            syncStatus: 'SYNCED',
            lastSyncedAt: new Date(),
            syncError: null,
            availabilityStatus: fbProductData.availability,
          },
          create: {
            integrationId: store.facebookIntegration.id,
            productId: product.id,
            facebookProductId,
            retailerId: fbProductData.retailer_id,
            syncStatus: 'SYNCED',
            lastSyncedAt: new Date(),
            availabilityStatus: fbProductData.availability,
            condition: 'new',
          },
        });

        // Log successful sync
        await logFacebookSync({
          integrationId: store.facebookIntegration.id,
          operation: existingFbProduct ? 'UPDATE_PRODUCT' : 'CREATE_PRODUCT',
          entityType: 'PRODUCT',
          entityId: product.id,
          externalId: facebookProductId,
          status: 'SUCCESS',
          duration: Date.now() - startTime,
        });

        results.synced.push(product.id);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        
        // Update sync status to failed
        await prisma.facebookProduct.upsert({
          where: {
            integrationId_productId: {
              integrationId: store.facebookIntegration!.id,
              productId: product.id,
            },
          },
          update: {
            syncStatus: 'FAILED',
            syncError: errorMessage,
          },
          create: {
            integrationId: store.facebookIntegration!.id,
            productId: product.id,
            facebookProductId: '',
            retailerId: `stormcom_${product.id}`,
            syncStatus: 'FAILED',
            syncError: errorMessage,
            condition: 'new',
          },
        });

        // Log failed sync
        await logFacebookSync({
          integrationId: store.facebookIntegration!.id,
          operation: 'SYNC_PRODUCT',
          entityType: 'PRODUCT',
          entityId: product.id,
          status: 'FAILED',
          errorMessage,
          duration: Date.now() - startTime,
        });

        results.failed.push({ id: product.id, error: errorMessage });
      }
    }

    // Update last sync timestamp
    await prisma.facebookIntegration.update({
      where: { id: store.facebookIntegration.id },
      data: { lastSyncAt: new Date() },
    });

    return NextResponse.json({
      success: true,
      syncedCount: results.synced.length,
      failedCount: results.failed.length,
      synced: results.synced,
      failed: results.failed,
    });
  } catch (error) {
    console.error('Facebook product sync error:', error);
    return NextResponse.json(
      { error: 'Failed to sync products' },
      { status: 500 }
    );
  }
}
