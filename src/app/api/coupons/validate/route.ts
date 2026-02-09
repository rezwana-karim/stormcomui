/**
 * Coupon Validation API
 * 
 * Validate and apply coupon codes with product discount checking.
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { apiHandler, createErrorResponse } from '@/lib/api-middleware';
import prisma from '@/lib/prisma';

const validateCouponSchema = z.object({
  code: z.string().min(1),
  storeId: z.string(),
  cartTotal: z.number().min(0),
  productIds: z.array(z.string()).optional(), // To check if products have discounts
});

/**
 * POST /api/coupons/validate
 * Validate a coupon code
 */
export const POST = apiHandler({}, async (request: NextRequest) => {
  const body = await request.json();
  const { code, storeId, cartTotal, productIds } = validateCouponSchema.parse(body);

  // Find the coupon
  const coupon = await prisma.discountCode.findFirst({
    where: {
      storeId,
      code: code.toUpperCase(),
      deletedAt: null,
      isActive: true,
    },
  });

  if (!coupon) {
    return NextResponse.json(
      { error: 'Invalid or expired coupon code' },
      { status: 404 }
    );
  }

  // Check if coupon has expired
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
    return NextResponse.json(
      { error: 'This coupon has expired' },
      { status: 400 }
    );
  }

  // Check if coupon has reached usage limit
  if (coupon.maxUses && coupon.currentUses >= coupon.maxUses) {
    return NextResponse.json(
      { error: 'This coupon has reached its usage limit' },
      { status: 400 }
    );
  }

  // Check minimum order amount
  if (coupon.minOrderAmount && cartTotal < coupon.minOrderAmount) {
    return NextResponse.json(
      { error: `Minimum purchase of ৳${coupon.minOrderAmount} required` },
      { status: 400 }
    );
  }

  // Check if any products in cart already have discounts
  if (productIds && productIds.length > 0) {
    const products = await prisma.product.findMany({
      where: {
        id: { in: productIds },
        storeId,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        price: true,
        compareAtPrice: true,
      },
    });

    const productsWithDiscount = products.filter(
      p => p.compareAtPrice && p.compareAtPrice > p.price
    );

    if (productsWithDiscount.length > 0) {
      const productNames = productsWithDiscount.map(p => p.name).join(', ');
      return NextResponse.json(
        { 
          error: 'Cannot apply coupon',
          message: `Some products already have discounts applied: ${productNames}. Coupons cannot be used with already discounted products.`,
          productsWithDiscount: productsWithDiscount.map(p => p.id),
        },
        { status: 400 }
      );
    }
  }

  // Calculate discount
  let discount = 0;
  if (coupon.type === 'PERCENTAGE') {
    discount = (cartTotal * coupon.value) / 100;
    if (coupon.maxDiscountAmount && discount > coupon.maxDiscountAmount) {
      discount = coupon.maxDiscountAmount;
    }
  } else if (coupon.type === 'FIXED_AMOUNT') {
    discount = Math.min(coupon.value, cartTotal); // Don't exceed cart total
  }

  const result = {
    valid: true,
    couponId: coupon.id,
    code: coupon.code,
    name: coupon.name,
    type: coupon.type.toLowerCase(),
    discount: Number(discount.toFixed(2)),
    newTotal: Number((cartTotal - discount).toFixed(2)),
  };

  return NextResponse.json(result, { status: 200 });
});
