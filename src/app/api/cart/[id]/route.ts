/**
 * Cart Item API
 * 
 * Update or remove specific cart items.
 */

import { NextRequest, NextResponse } from 'next/server';
import { apiHandler, RouteContext, extractParams } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';
import { z } from 'zod';

const updateCartItemSchema = z.object({
  quantity: z.number().int().min(0),
});

/**
 * PATCH /api/cart/[id]
 * Update cart item quantity
 */
export const PATCH = apiHandler({}, async (
  request: NextRequest,
  context
) => {
  const params = await extractParams<{ id: string }>(context as RouteContext<{ id: string }>);
  const id = cuidSchema.parse(params?.id || '');

  const body = await request.json();
  const { quantity } = updateCartItemSchema.parse(body);

  // If quantity is 0, remove item
  if (quantity === 0) {
    console.log('Cart item removed (mock):', id);
    return NextResponse.json({ message: 'Item removed from cart' }, { status: 200 });
  }

  // Mock update cart item
  const updatedItem = {
    id,
    quantity,
    updatedAt: new Date().toISOString(),
  };

  console.log('Cart item updated (mock):', updatedItem);

  return NextResponse.json({ 
    cartItem: updatedItem, 
    message: 'Cart item updated' 
  }, { status: 200 });
});

/**
 * DELETE /api/cart/[id]
 * Remove item from cart
 */
export const DELETE = apiHandler({}, async (
  request: NextRequest,
  context
) => {
  const params = await extractParams<{ id: string }>(context as RouteContext<{ id: string }>);
  const id = cuidSchema.parse(params?.id || '');

  console.log('Cart item removed (mock):', id);

  return NextResponse.json({ message: 'Item removed from cart' }, { status: 200 });
});
