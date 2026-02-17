/**
 * Cart Recovery Page
 * 
 * Handles recovery token from email link and restores abandoned cart.
 * Redirects to checkout after successful restoration.
 * 
 * @module app/store/[slug]/recover/page
 */

import { redirect } from 'next/navigation';
import { recoveryOrchestrationService } from '@/lib/services/cart';
import { logger } from '@/lib/logger';

interface RecoverPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ token?: string }>;
}

export const metadata = {
  title: 'Cart Recovery',
  description: 'Recovering your abandoned cart...',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function RecoverPage({ params, searchParams }: RecoverPageProps) {
  const { slug } = await params;
  const { token } = await searchParams;

  // Validate token exists
  if (!token) {
    logger.warn('Cart recovery attempted without token', { slug });
    redirect(`/store/${slug}/cart?recovery=failed&reason=no_token`);
  }

  // Attempt to restore the cart
  let result;
  try {
    result = await recoveryOrchestrationService.restoreCart(
      token,
      undefined,
      undefined
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    logger.error('Error restoring cart', {
      slug,
      error: message,
      token: token.substring(0, 20),
    });
    // Only catch errors from the restoration service, not redirect() calls
    redirect(`/store/${slug}/cart?recovery=failed&reason=${encodeURIComponent(message)}`);
  }

  // Check restoration result (no redirect() inside try-catch)
  if (!result.success) {
    logger.warn('Cart restoration failed', {
      slug,
      token: token.substring(0, 20),
      error: result.error,
    });
    redirect(`/store/${slug}/cart?recovery=failed&reason=${encodeURIComponent(result.error || 'unknown')}`);
  }

  // Successful restoration - redirect to checkout
  logger.info('Cart restored via recovery link', {
    cartId: result.cart?.id,
    storeSlug: slug,
  });

  redirect(`/store/${slug}/checkout?recovered=true`);
}
