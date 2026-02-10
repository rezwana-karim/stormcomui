// src/app/api/checkout/shipping/route.ts
// Checkout Shipping API - Calculate shipping options based on address

import { NextRequest } from 'next/server';
import { CheckoutService } from '@/lib/services/checkout.service';
import { z } from 'zod';
import { apiHandler, createSuccessResponse } from '@/lib/api-middleware';
import { cuidSchema, emailSchema } from '@/lib/validation-utils';

// Validation schema for shipping calculation
const shippingAddressSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: emailSchema,
  phone: z.string(),
  address: z.string().min(1),
  city: z.string().min(1),
  state: z.string().optional(),
  postalCode: z.string(),
  country: z.string(),
});

const calculateShippingSchema = z.object({
  storeId: cuidSchema,
  shippingAddress: shippingAddressSchema,
  items: z.array(
    z.object({
      productId: cuidSchema,
      variantId: cuidSchema.optional(),
      quantity: z.number().int().positive(),
      price: z.number().min(0),
    })
  ).min(1),
});

// POST /api/checkout/shipping - Calculate shipping options
export const POST = apiHandler(
  { permission: 'checkout:shipping' },
  async (request: NextRequest) => {
    const body = await request.json();
    const validatedInput = calculateShippingSchema.parse(body);

    const checkoutService = CheckoutService.getInstance();
    const options = await checkoutService.calculateShipping(
      validatedInput.storeId,
      validatedInput.shippingAddress,
      validatedInput.items
    );

    return createSuccessResponse({ options });
  }
);

