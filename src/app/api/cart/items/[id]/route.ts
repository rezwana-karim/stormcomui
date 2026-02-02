/**
 * Cart Item API
 * 
 * Update and remove individual cart items.
 * 
 * @module api/cart/[id]/route
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { cartService } from '@/lib/services/cart';

// ============================================================================
// Request Validation
// ============================================================================

const updateItemSchema = z.object({
  quantity: z.number().int().min(0).max(99),
});

// ============================================================================
// Helper Functions
// ============================================================================

function getSessionId(request: NextRequest): string {
  return request.cookies.get('cart_session_id')?.value || '';
}

// ============================================================================
// API Handlers
// ============================================================================

/**
 * PATCH /api/cart/[id]
 * Update cart item quantity
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id: itemId } = await params;
    const session = await getServerSession(authOptions);
    const sessionId = getSessionId(request);
    const body = await request.json();

    // Validate request
    const validation = updateItemSchema.safeParse(body);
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

    // Update item quantity
    const { quantity } = validation.data;
    const updatedCart = await cartService.updateItemQuantity(cart.id, {
      itemId,
      quantity,
    });

    return NextResponse.json({
      success: true,
      message: quantity === 0 ? 'Item removed from cart' : 'Item quantity updated',
      cart: updatedCart,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    if (errorMessage === 'Cart item not found') {
      return NextResponse.json(
        { success: false, error: 'Cart item not found' },
        { status: 404 }
      );
    }

    logger.error('Error updating cart item', { error });
    return NextResponse.json(
      { success: false, error: 'Failed to update cart item' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/cart/[id]
 * Remove item from cart
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id: itemId } = await params;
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

    // Remove item
    const updatedCart = await cartService.removeItem(cart.id, itemId);

    return NextResponse.json({
      success: true,
      message: 'Item removed from cart',
      cart: updatedCart,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    if (errorMessage === 'Cart item not found') {
      return NextResponse.json(
        { success: false, error: 'Cart item not found' },
        { status: 404 }
      );
    }

    logger.error('Error removing cart item', { error });
    return NextResponse.json(
      { success: false, error: 'Failed to remove cart item' },
      { status: 500 }
    );
  }
}
