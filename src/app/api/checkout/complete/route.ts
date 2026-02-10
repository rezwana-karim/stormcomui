// src/app/api/checkout/complete/route.ts
// Checkout Complete API - Finalize order creation

import { NextRequest } from 'next/server';
import { CheckoutService } from '@/lib/services/checkout.service';
import { z } from 'zod';
import { apiHandler, createSuccessResponse } from '@/lib/api-middleware';
import { cuidSchema, emailSchema } from '@/lib/validation-utils';

// Validation schema for order creation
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

const completeCheckoutSchema = z.object({
  storeId: cuidSchema,
  customerId: cuidSchema.optional(),
  items: z.array(
    z.object({
      productId: cuidSchema,
      variantId: cuidSchema.optional(),
      quantity: z.number().int().positive(),
      price: z.number().min(0),
    })
  ).min(1),
  shippingAddress: shippingAddressSchema,
  billingAddress: shippingAddressSchema.optional(),
  shippingMethod: z.string().min(1),
  shippingCost: z.number().min(0),
  discountCode: z.string().optional(),
  customerNote: z.string().optional(),
  paymentMethod: z.string().optional(),
  paymentGateway: z.string().optional(),
});

// POST /api/checkout/complete - Create order
export const POST = apiHandler(
  { permission: 'checkout:complete' },
  async (request: NextRequest) => {
    const body = await request.json();
    const validatedInput = completeCheckoutSchema.parse(body);

    // Get IP address from request
    const ipAddress = request.headers.get('x-forwarded-for') || 
                     request.headers.get('x-real-ip') || 
                     'unknown';

    const checkoutService = CheckoutService.getInstance();
    const order = await checkoutService.createOrder({
      ...validatedInput,
      ipAddress,
    });

    return createSuccessResponse(order, 201);
  }
);

