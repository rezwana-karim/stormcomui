/**
 * Cart Count API
 * 
 * Get the total number of items in the user's cart.
 */

import { NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-middleware';

/**
 * GET /api/cart/count
 * Get current user's cart item count
 */
export const GET = apiHandler({}, async () => {
  // Mock cart count
  const count = 2;

  return NextResponse.json({ count }, { status: 200 });
});

