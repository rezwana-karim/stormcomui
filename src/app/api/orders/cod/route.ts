/**
 * COD Order Creation API
 * POST /api/orders/cod
 * 
 * Creates a Cash on Delivery order with phone verification and fraud checks
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { CODService } from '@/lib/services/cod.service';
import { z } from 'zod';

// Request validation schema
const createCODOrderSchema = z.object({
  storeId: z.string().min(1, 'Store ID is required'),
  customerEmail: z.string().email('Invalid email address'),
  customerName: z.string().min(1, 'Customer name is required'),
  customerPhone: z.string().min(10, 'Phone number is required'),
  shippingAddress: z.object({
    address: z.string().min(1, 'Address is required'),
    city: z.string().min(1, 'City is required'),
    state: z.string().optional(),
    postalCode: z.string().min(1, 'Postal code is required'),
    country: z.string().min(1, 'Country is required'),
  }),
  billingAddress: z.string().optional(),
  items: z.array(
    z.object({
      productId: z.string(),
      variantId: z.string().optional(),
      quantity: z.number().int().positive(),
    })
  ).min(1, 'At least one item is required'),
  subtotal: z.number().positive('Subtotal must be positive'),
  taxAmount: z.number().nonnegative('Tax amount must be non-negative').default(0),
  shippingAmount: z.number().nonnegative('Shipping amount must be non-negative').default(0),
  discountAmount: z.number().nonnegative('Discount amount must be non-negative').default(0),
  codFee: z.number().nonnegative('COD fee must be non-negative'),
  notes: z.string().optional(),
  locale: z.enum(['en', 'bn']).optional().default('en'),
  idempotencyKey: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    // Get session (optional for guest checkout)
    const session = await getServerSession(authOptions);
    
    // Parse and validate request body
    const body = await req.json();
    const validatedData = createCODOrderSchema.parse(body);

    // Create COD order
    const order = await CODService.createCODOrder({
      ...validatedData,
      userId: session?.user?.id,
    });

    return NextResponse.json(
      {
        success: true,
        order: {
          id: order.id,
          orderNumber: order.orderNumber,
          status: order.status,
          totalAmount: order.totalAmount,
          codFee: order.codFee,
          estimatedDelivery: order.estimatedDelivery,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('COD order creation error:', error);

    // Handle validation errors
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          error: 'Validation failed',
          details: error.issues,
        },
        { status: 400 }
      );
    }

    // Handle business logic errors
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create COD order',
      },
      { status: 400 }
    );
  }
}
