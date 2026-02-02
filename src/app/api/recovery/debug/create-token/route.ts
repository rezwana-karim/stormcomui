/**
 * Recovery Debug - Create Token
 *
 * Dev-only helper to generate a recovery token + URL for an existing recoverable cart.
 * This avoids needing local scripts to connect to the DB for verification.
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { recoveryTokenService } from '@/lib/services/cart';

export const dynamic = 'force-dynamic';

function getBaseUrl(request: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL;
  if (configured) return configured;

  const forwardedHost = request.headers.get('x-forwarded-host');
  if (forwardedHost) {
    const forwardedProto = request.headers.get('x-forwarded-proto') || 'https';
    return `${forwardedProto}://${forwardedHost}`;
  }

  return request.nextUrl.origin;
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ success: false }, { status: 404 });
  }

  const storeSlug = request.nextUrl.searchParams.get('storeSlug') || 'demo-store';

  const store = await prisma.store.findFirst({
    where: { slug: storeSlug },
    select: { id: true, slug: true, name: true },
  });

  if (!store) {
    return NextResponse.json(
      { success: false, error: 'Store not found', storeSlug },
      { status: 404 }
    );
  }

  const cart = await prisma.cart.findFirst({
    where: {
      status: { in: ['ABANDONED', 'RECOVERY_SENT', 'CHECKOUT_INITIATED'] },
      items: { some: { storeId: store.id } },
    },
    select: { id: true },
    orderBy: { updatedAt: 'desc' },
  });

  if (!cart) {
    return NextResponse.json(
      {
        success: false,
        error: 'No recoverable cart found for store',
        storeId: store.id,
        storeSlug: store.slug,
      },
      { status: 404 }
    );
  }

  const tokenResult = await recoveryTokenService.generateToken({
    cartId: cart.id,
    storeId: store.id,
    maxUses: 1,
  });

  const baseUrl = getBaseUrl(request);
  const url = recoveryTokenService.generateRecoveryUrl(
    tokenResult.token,
    store.slug,
    baseUrl
  );

  return NextResponse.json({
    success: true,
    store: { id: store.id, slug: store.slug, name: store.name },
    cart: { id: cart.id },
    token: tokenResult.token,
    url,
    expiresAt: tokenResult.expiresAt,
  });
}
