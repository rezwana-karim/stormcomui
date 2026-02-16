/**
 * Cart Sync API
 * 
 * Syncs localStorage cart data with the database for abandonment tracking.
 * Creates or updates cart record when frontend cart changes.
 * 
 * @module api/cart/sync/route
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { CartItem as ZustandCartItem } from '@/lib/stores/cart-store';

// ============================================================================
// Types
// ============================================================================

interface SyncCartRequest {
  sessionId: string;
  storeSlug: string;
  items: ZustandCartItem[];
}

// ============================================================================
// API Handler
// ============================================================================

/**
 * POST /api/cart/sync
 * Sync localStorage cart with database
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const session = await getServerSession(authOptions);
    const body: SyncCartRequest = await request.json();

    const { sessionId, storeSlug, items } = body;

    // Validate input
    if (!sessionId) {
      return NextResponse.json(
        { success: false, error: 'Session ID is required' },
        { status: 400 }
      );
    }

    if (!storeSlug) {
      return NextResponse.json(
        { success: false, error: 'Store slug is required' },
        { status: 400 }
      );
    }

    if (!Array.isArray(items)) {
      return NextResponse.json(
        { success: false, error: 'Items must be an array' },
        { status: 400 }
      );
    }

    // Get store ID from slug
    const store = await prisma.store.findUnique({
      where: { slug: storeSlug },
      select: { id: true, currency: true },
    });

    if (!store) {
      return NextResponse.json(
        { success: false, error: 'Store not found' },
        { status: 404 }
      );
    }

    // Find or create cart
    let cart = await prisma.cart.findFirst({
      where: {
        sessionId,
        status: 'ACTIVE',
      },
    });

    // Calculate totals
    const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const totalValue = subtotal; // Add shipping/tax calculation if needed

    // Prepare user agent and IP
    const ipAddress = request.headers.get('x-forwarded-for') || 
                      request.headers.get('x-real-ip') || 
                      undefined;
    const userAgent = request.headers.get('user-agent') || undefined;

    if (cart) {
      // Update existing cart
      cart = await prisma.cart.update({
        where: { id: cart.id },
        data: {
          storeId: store.id,
          userId: session?.user?.id || null,
          currency: store.currency,
          subtotal,
          totalValue,
          ipAddress,
          userAgent,
          updatedAt: new Date(),
        },
      });

      // Delete existing items
      await prisma.cartItem.deleteMany({
        where: { cartId: cart.id },
      });
    } else {
      // Create new cart
      cart = await prisma.cart.create({
        data: {
          sessionId,
          storeId: store.id,
          userId: session?.user?.id || null,
          status: 'ACTIVE',
          currency: store.currency,
          subtotal,
          totalValue,
          ipAddress,
          userAgent,
          source: 'web',
        },
      });

      logger.info('Cart created for sync', { 
        cartId: cart.id, 
        sessionId,
        itemCount: items.length,
      });
    }

    // Add cart items
    if (items.length > 0) {
      // Fetch product details for items
      const productIds = items.map(item => item.productId);
      const products = await prisma.product.findMany({
        where: { id: { in: productIds } },
        select: { 
          id: true, 
          name: true, 
          sku: true, 
          images: true,
          storeId: true,
        },
      });

      const productMap = new Map(products.map(p => [p.id, p]));

      // Create cart items
      const cartItemsData = items.map(item => {
        const product = productMap.get(item.productId);
        const imageUrl = product?.images && typeof product.images === 'object' && Array.isArray(product.images)
          ? (product.images[0] as string)
          : null;

        return {
          cartId: cart.id,
          productId: item.productId,
          variantId: item.variantId || null,
          storeId: product?.storeId || store.id,
          productName: product?.name || item.productName || 'Unknown Product',
          variantName: item.variantSku || null,
          sku: product?.sku || item.variantSku || 'N/A',
          image: imageUrl || item.thumbnailUrl || null,
          price: item.price,
          compareAtPrice: null,
          quantity: item.quantity,
          subtotal: item.price * item.quantity,
          options: item.variantId ? JSON.stringify({ variantId: item.variantId }) : null,
        };
      });

      await prisma.cartItem.createMany({
        data: cartItemsData,
      });

      logger.info('Cart items synced', { 
        cartId: cart.id, 
        itemCount: items.length,
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Cart synced successfully',
      cart: {
        id: cart.id,
        itemCount: items.length,
        totalValue: cart.totalValue,
      },
    });
  } catch (error) {
    logger.error('Cart sync failed', { error });
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to sync cart',
      },
      { status: 500 }
    );
  }
}
