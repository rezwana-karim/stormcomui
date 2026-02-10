// src/app/api/checkout/validate/route.ts
import { NextRequest } from 'next/server';
import { CheckoutService } from '@/lib/services/checkout.service';
import { z } from 'zod';
import { apiHandler, createSuccessResponse } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';

const validateCartSchema = z.object({
  storeId: cuidSchema,
  items: z.array(
    z.object({
      productId: cuidSchema,
      variantId: cuidSchema.optional(),
      quantity: z.number().int().positive(),
      price: z.number().min(0),
    })
  ).min(1),
});

export const POST = apiHandler(
  { permission: 'checkout:validate' },
  async (request: NextRequest) => {
    const body = await request.json();
    const validatedInput = validateCartSchema.parse(body);

    const checkoutService = CheckoutService.getInstance();
    const result = await checkoutService.validateCart(
      validatedInput.storeId,
      validatedInput.items
    );

    return createSuccessResponse(result);
  }
);

