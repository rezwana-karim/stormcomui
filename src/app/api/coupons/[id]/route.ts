/**
 * Coupon Operations (Update, Delete)
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';
import prisma from '@/lib/prisma';
import { DiscountType } from '@prisma/client';

type RouteContext = {
  params: Promise<{ id: string }>;
};

const updateCouponSchema = z.object({
  name: z.string().min(3).max(100).optional(),
  description: z.string().optional(),
  type: z.enum(['PERCENTAGE', 'FIXED']).optional(),
  value: z.number().positive().optional(),
  minOrderAmount: z.number().min(0).optional(),
  maxDiscountAmount: z.number().positive().optional(),
  maxUses: z.number().int().positive().optional(),
  maxUsesPerCustomer: z.number().int().positive().optional(),
  expiresAt: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const PATCH = apiHandler(
  { permission: 'coupons:update' },
  async (request: NextRequest, context) => {
    const { id } = await (context as RouteContext).params;
    
    if (!id) {
      return createErrorResponse('Coupon ID is required', 400);
    }

    // Verify coupon exists
    const coupon = await prisma.discountCode.findUnique({
      where: { id },
    });

    if (!coupon) {
      return createErrorResponse('Coupon not found', 404);
    }

    const body = await request.json();
    const data = updateCouponSchema.parse(body);

    // If updating code, check for duplicates
    if (data.name !== undefined) {
      const existing = await prisma.discountCode.findFirst({
        where: {
          storeId: coupon.storeId,
          code: coupon.code,
          deletedAt: null,
          id: { not: id },
        },
      });

      if (existing) {
        return createErrorResponse(`Coupon code '${coupon.code}' already exists for this store`, 400);
      }
    }

    // Update the coupon
    const updatedCoupon = await prisma.discountCode.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.type && { type: data.type as DiscountType }),
        ...(data.value && { value: data.value }),
        ...(data.minOrderAmount !== undefined && { minOrderAmount: data.minOrderAmount }),
        ...(data.maxDiscountAmount !== undefined && { maxDiscountAmount: data.maxDiscountAmount }),
        ...(data.maxUses !== undefined && { maxUses: data.maxUses }),
        ...(data.maxUsesPerCustomer !== undefined && { maxUsesPerCustomer: data.maxUsesPerCustomer }),
        ...(data.expiresAt !== undefined && { 
          expiresAt: data.expiresAt ? new Date(data.expiresAt) : null 
        }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
      },
    });

    return createSuccessResponse({ data: updatedCoupon });
  }
);

export const DELETE = apiHandler(
  { permission: 'coupons:delete' },
  async (request: NextRequest, context) => {
    const { id } = await (context as RouteContext).params;

    if (!id) {
      return createErrorResponse('Coupon ID is required', 400);
    }

    // Verify coupon exists
    const coupon = await prisma.discountCode.findUnique({
      where: { id },
    });

    if (!coupon) {
      return createErrorResponse('Coupon not found', 404);
    }

    // Soft delete by setting deletedAt
    await prisma.discountCode.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return createSuccessResponse({ message: 'Coupon deleted successfully' });
  }
);
