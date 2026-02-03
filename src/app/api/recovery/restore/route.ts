/**
 * Cart Recovery Restore API
 * 
 * Restores an abandoned cart from a recovery token.
 * This is the endpoint users are redirected to from recovery messages.
 * 
 * @module api/recovery/restore/route
 */

import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { recoveryOrchestrationService } from '@/lib/services/cart';

function getAppBaseUrl(request: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL;
  if (configured) return configured;

  const forwardedHost = request.headers.get('x-forwarded-host');
  if (forwardedHost) {
    const forwardedProto = request.headers.get('x-forwarded-proto') || 'https';
    return `${forwardedProto}://${forwardedHost}`;
  }

  return request.nextUrl.origin;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function restoreWithRetry(
  token: string,
  ipAddress: string | undefined,
  userAgent: string | undefined
) {
  // Remote DB connections can drop transiently; retry a couple times for better UX.
  const delaysMs = [0, 150, 500];
  let lastError: unknown;

  for (const delayMs of delaysMs) {
    if (delayMs > 0) {
      await sleep(delayMs);
    }
    try {
      return await recoveryOrchestrationService.restoreCart(
        token,
        ipAddress,
        userAgent
      );
    } catch (error) {
      lastError = error;
      const message = error instanceof Error ? error.message : String(error);
      // Only retry likely transient DB/network issues.
      const looksTransient =
        message.includes('Connection terminated unexpectedly') ||
        message.includes("Can't reach database server") ||
        message.includes('ECONNRESET') ||
        message.includes('ETIMEDOUT');
      if (!looksTransient) {
        throw error;
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Failed to restore cart');
}

// ============================================================================
// API Handler
// ============================================================================

/**
 * GET /api/recovery/restore
 * Restore cart from recovery token and redirect to checkout
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const token = request.nextUrl.searchParams.get('token');
    const storeSlugHint = request.nextUrl.searchParams.get('storeSlug') || undefined;

    if (!token) {
      return NextResponse.json(
        { success: false, error: 'Missing recovery token' },
        { status: 400 }
      );
    }

    const ipAddress = request.headers.get('x-forwarded-for') || 
                      request.headers.get('x-real-ip') || 
                      undefined;
    const userAgent = request.headers.get('user-agent') || undefined;

    // Restore the cart
    const result = await restoreWithRetry(token, ipAddress, userAgent);

    if (!result.success) {
      logger.warn('Cart restoration failed', {
        token: token.substring(0, 20),
        error: result.error,
      });

      // Redirect to an error page or homepage
      const baseUrl = getAppBaseUrl(request);
      const errorPath = result.storeSlug
        ? `/store/${result.storeSlug}/cart`
        : storeSlugHint
          ? `/store/${storeSlugHint}/cart`
        : '/';
      const errorUrl = new URL(errorPath, baseUrl);
      errorUrl.searchParams.set('recovery', 'failed');
      errorUrl.searchParams.set('reason', result.error || 'unknown');
      
      return NextResponse.redirect(errorUrl);
    }

    // Set cart session cookie and redirect to checkout
    const baseUrl = getAppBaseUrl(request);
    const checkoutUrl = new URL(`/store/${result.storeSlug}/checkout`, baseUrl);
    checkoutUrl.searchParams.set('recovered', 'true');

    const response = NextResponse.redirect(checkoutUrl);

    // Set cart session to link to the recovered cart
    if (result.cart) {
      response.cookies.set('cart_session_id', result.cart.sessionId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60,
        path: '/',
      });

      // Also set a flag for analytics
      response.cookies.set('recovered_cart', 'true', {
        httpOnly: false,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60, // 1 hour
        path: '/',
      });
    }

    logger.info('Cart restored successfully', {
      cartId: result.cart?.id,
      storeSlug: result.storeSlug,
    });

    return response;
  } catch (error) {
    logger.error('Error restoring cart', { error });
    
    const baseUrl = getAppBaseUrl(request);
    const storeSlugHint = request.nextUrl.searchParams.get('storeSlug') || undefined;
    const errorUrl = new URL(
      storeSlugHint ? `/store/${storeSlugHint}/cart` : '/',
      baseUrl
    );
    errorUrl.searchParams.set('recovery', 'error');
    
    return NextResponse.redirect(errorUrl);
  }
}

/**
 * POST /api/recovery/restore
 * Restore cart via API (for SPA flows)
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();
    const { token } = body;

    if (!token) {
      return NextResponse.json(
        { success: false, error: 'Missing recovery token' },
        { status: 400 }
      );
    }

    const ipAddress = request.headers.get('x-forwarded-for') || 
                      request.headers.get('x-real-ip') || 
                      undefined;
    const userAgent = request.headers.get('user-agent') || undefined;

    // Restore the cart
    const result = await recoveryOrchestrationService.restoreCart(
      token,
      ipAddress,
      userAgent
    );

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400 }
      );
    }

    const response = NextResponse.json({
      success: true,
      cart: result.cart,
      redirectUrl: `/store/${result.storeSlug}/checkout?recovered=true`,
    });

    // Set cart session cookie
    if (result.cart) {
      response.cookies.set('cart_session_id', result.cart.sessionId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60,
        path: '/',
      });
    }

    return response;
  } catch (error) {
    logger.error('Error restoring cart via API', { error });
    return NextResponse.json(
      { success: false, error: 'Failed to restore cart' },
      { status: 500 }
    );
  }
}
