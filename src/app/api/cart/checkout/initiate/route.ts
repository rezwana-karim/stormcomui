/**
 * Checkout Initiate API
 * 
 * Marks checkout as initiated for abandoned cart tracking.
 * This endpoint should be called when the user navigates to checkout.
 * 
 * @module api/cart/checkout/initiate/route
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { cartService } from '@/lib/services/cart';

// ============================================================================
// Helper Functions
// ============================================================================

function getSessionId(request: NextRequest): string {
  return request.cookies.get('cart_session_id')?.value || '';
}

// ============================================================================
// API Handler
// ============================================================================

/**
 * POST /api/cart/checkout/initiate
 * Mark checkout as initiated for abandoned cart tracking
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const session = await getServerSession(authOptions);
    const sessionId = getSessionId(request);

    if (!sessionId) {
      return NextResponse.json(
        { success: false, error: 'No cart session found' },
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

    if (cart.items.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Cart is empty' },
        { status: 400 }
      );
    }

    // Mark checkout as initiated
    const ipAddress = request.headers.get('x-forwarded-for') || 
                      request.headers.get('x-real-ip') || 
                      undefined;
    const userAgent = request.headers.get('user-agent') || undefined;

    const updatedCart = await cartService.initiateCheckout(
      cart.id,
      ipAddress,
      userAgent
    );

    logger.info('Checkout initiated', {
      cartId: cart.id,
      itemCount: cart.items.length,
      totalValue: cart.totalValue,
    });

    return NextResponse.json({
      success: true,
      message: 'Checkout initiated',
      cart: updatedCart,
    });
  } catch (error) {
    logger.error('Error initiating checkout', { error });
    return NextResponse.json(
      { success: false, error: 'Failed to initiate checkout' },
      { status: 500 }
    );
  }
}
