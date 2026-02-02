/**
 * Cart API - Production Implementation
 * 
 * Persistent cart operations with abandoned cart recovery support.
 * 
 * @module api/cart/route
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { cartService } from '@/lib/services/cart';
import { cuidSchema } from '@/lib/validation-utils';

// ============================================================================
// Request Validation Schemas
// ============================================================================

const addToCartSchema = z.object({
  productId: cuidSchema,
  variantId: cuidSchema.optional(),
  storeId: cuidSchema,
  quantity: z.number().int().min(1).max(99).default(1),
});

const updateCartSchema = z.object({
  email: z.string().email().optional(),
  phone: z.string().optional(),
  discountCode: z.string().optional(),
});

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get or create session ID from cookies
 */
function getSessionId(request: NextRequest): string {
  const sessionId = request.cookies.get('cart_session_id')?.value;
  
  if (sessionId) {
    return sessionId;
  }

  // Generate new session ID
  const newSessionId = `cs_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
  return newSessionId;
}

/**
 * Create response with session cookie
 */
function createResponseWithSession(
  data: Record<string, unknown>,
  sessionId: string,
  status: number = 200
): NextResponse {
  const response = NextResponse.json(data, { status });
  
  // Set session cookie (7 days)
  response.cookies.set('cart_session_id', sessionId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60,
    path: '/',
  });

  return response;
}

/**
 * Get product details for cart
 */
async function getProductDetails(
  productId: string,
  variantId?: string
): Promise<{
  productName: string;
  variantName?: string;
  sku: string;
  image?: string;
  price: number;
  compareAtPrice?: number;
  storeId: string;
} | null> {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: {
      id: true,
      name: true,
      sku: true,
      price: true,
      compareAtPrice: true,
      thumbnailUrl: true,
      storeId: true,
      status: true,
      variants: variantId
        ? {
            where: { id: variantId },
            select: {
              id: true,
              name: true,
              sku: true,
              price: true,
              compareAtPrice: true,
              image: true,
            },
          }
        : undefined,
    },
  });

  if (!product || product.status !== 'ACTIVE') {
    return null;
  }

  const variant = variantId ? product.variants?.[0] : undefined;

  return {
    productName: product.name,
    variantName: variant?.name,
    sku: variant?.sku || product.sku,
    image: variant?.image || product.thumbnailUrl || undefined,
    price: variant?.price ?? product.price,
    compareAtPrice: variant?.compareAtPrice ?? product.compareAtPrice ?? undefined,
    storeId: product.storeId,
  };
}

// ============================================================================
// API Handlers
// ============================================================================

/**
 * GET /api/cart
 * Get current cart
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const session = await getServerSession(authOptions);
    const sessionId = getSessionId(request);

    // Get or create cart
    const cart = await cartService.getOrCreateCart(sessionId, {
      userId: session?.user?.id,
    });

    return createResponseWithSession(
      {
        success: true,
        cart,
      },
      sessionId
    );
  } catch (error) {
    logger.error('Error getting cart', { error });
    return NextResponse.json(
      { success: false, error: 'Failed to get cart' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/cart
 * Add item to cart
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const session = await getServerSession(authOptions);
    const sessionId = getSessionId(request);
    const body = await request.json();

    // Validate request
    const validation = addToCartSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid request data',
          details: validation.error.flatten(),
        },
        { status: 400 }
      );
    }

    const { productId, variantId, storeId, quantity } = validation.data;

    // Get product details
    const productDetails = await getProductDetails(productId, variantId);
    if (!productDetails) {
      return NextResponse.json(
        { success: false, error: 'Product not found or not available' },
        { status: 404 }
      );
    }

    // Verify store matches
    if (productDetails.storeId !== storeId) {
      return NextResponse.json(
        { success: false, error: 'Store ID mismatch' },
        { status: 400 }
      );
    }

    // Get or create cart
    const cart = await cartService.getOrCreateCart(sessionId, {
      userId: session?.user?.id,
      storeId,
    });

    if (!cart) {
      return NextResponse.json(
        { success: false, error: 'Failed to create cart' },
        { status: 500 }
      );
    }

    // Add item to cart
    const updatedCart = await cartService.addItem(cart.id, {
      productId,
      variantId,
      storeId,
      quantity,
      price: productDetails.price,
      compareAtPrice: productDetails.compareAtPrice,
      productName: productDetails.productName,
      variantName: productDetails.variantName,
      sku: productDetails.sku,
      image: productDetails.image,
    });

    return createResponseWithSession(
      {
        success: true,
        message: 'Item added to cart',
        cart: updatedCart,
      },
      sessionId,
      201
    );
  } catch (error) {
    logger.error('Error adding to cart', { error });
    return NextResponse.json(
      { success: false, error: 'Failed to add item to cart' },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/cart
 * Update cart (email, phone, discount code)
 */
export async function PATCH(request: NextRequest): Promise<NextResponse> {
  try {
    const session = await getServerSession(authOptions);
    const sessionId = getSessionId(request);
    const body = await request.json();

    // Validate request
    const validation = updateCartSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid request data',
          details: validation.error.flatten(),
        },
        { status: 400 }
      );
    }

    // Get cart
    const cart = await cartService.findActiveCart(sessionId, session?.user?.id);
    if (!cart) {
      return NextResponse.json(
        { success: false, error: 'Cart not found' },
        { status: 404 }
      );
    }

    const { email, phone, discountCode } = validation.data;

    // Update contact info
    if (email || phone) {
      await cartService.updateContact(cart.id, { email, phone });
    }

    // Apply discount code
    if (discountCode) {
      // Look up discount code and calculate amount
      const discountRecord = await prisma.discountCode.findFirst({
        where: { 
          code: discountCode.toUpperCase(),
          isActive: true,
          expiresAt: { gt: new Date() },
        },
      });
      
      if (discountRecord && cart) {
        let discountAmount = 0;
        if (discountRecord.type === 'PERCENTAGE') {
          discountAmount = (cart.subtotal * (discountRecord.value / 100));
        } else if (discountRecord.type === 'FIXED') {
          discountAmount = Math.min(discountRecord.value, cart.subtotal);
        }
        await cartService.applyDiscount(cart.id, discountCode, discountAmount);
      }
    }

    // Get updated cart
    const updatedCart = await cartService.getCartById(cart.id);

    return createResponseWithSession(
      {
        success: true,
        cart: updatedCart,
      },
      sessionId
    );
  } catch (error) {
    logger.error('Error updating cart', { error });
    return NextResponse.json(
      { success: false, error: 'Failed to update cart' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/cart
 * Clear cart (remove all items)
 */
export async function DELETE(request: NextRequest): Promise<NextResponse> {
  try {
    const session = await getServerSession(authOptions);
    const sessionId = getSessionId(request);

    // Get cart
    const cart = await cartService.findActiveCart(sessionId, session?.user?.id);
    if (!cart) {
      return NextResponse.json(
        { success: false, error: 'Cart not found' },
        { status: 404 }
      );
    }

    // Delete all items
    await prisma.cartItem.deleteMany({
      where: { cartId: cart.id },
    });

    // Recalculate (will be 0)
    const updatedCart = await cartService.getCartById(cart.id);

    return createResponseWithSession(
      {
        success: true,
        message: 'Cart cleared',
        cart: updatedCart,
      },
      sessionId
    );
  } catch (error) {
    logger.error('Error clearing cart', { error });
    return NextResponse.json(
      { success: false, error: 'Failed to clear cart' },
      { status: 500 }
    );
  }
}
