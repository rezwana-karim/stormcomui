/**
 * Wishlist Item API
 * 
 * Remove specific wishlist items.
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiHandler, createSuccessResponse } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';

type RouteContext = {
  params: Promise<{ id: string }>;
};

const getWishlistQuerySchema = z.object({
  itemId: cuidSchema,
});

export const DELETE = apiHandler(
  { permission: 'wishlist:delete' },
  async (request: NextRequest, context) => {
    const params = await (context as RouteContext).params;
    const { itemId } = getWishlistQuerySchema.parse({ itemId: params.id });

    // Mock removal - In production, delete from database
    console.log('Wishlist item removed (mock):', itemId);

    return createSuccessResponse({ message: 'Item removed from wishlist' });
  }
);
