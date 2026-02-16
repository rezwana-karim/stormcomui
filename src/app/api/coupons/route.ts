/**
 * Coupons API
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiHandler, createSuccessResponse, createErrorResponse, requireAuthentication } from '@/lib/api-middleware';
import prisma from '@/lib/prisma';
import { DiscountType } from '@prisma/client';
import type { Session } from 'next-auth';

const createCouponSchema = z.object({
  code: z.string().min(3).max(20).toUpperCase(),
  name: z.string().min(3).max(100),
  description: z.string().optional(),
  type: z.enum(['PERCENTAGE', 'FIXED']),
  value: z.number().positive(),
  minOrderAmount: z.number().min(0).optional(),
  maxDiscountAmount: z.number().positive().optional(),
  maxUses: z.number().int().positive().optional(),
  maxUsesPerCustomer: z.number().int().positive().default(1),
  expiresAt: z.string().optional(),
});

export const GET = apiHandler(
  { permission: 'coupons:read' },
  async (request: NextRequest) => {
    const { searchParams } = new URL(request.url);
    const active = searchParams.get('active');
    const storeId = searchParams.get('storeId');

    // Get session for user's stores
    const { session, error: authError } = await requireAuthentication();
    if (authError || !session) {
      return authError || createErrorResponse('Unauthorized', 401);
    }
    
    // TypeScript type narrowing workaround
    const authenticatedSession = session as Session;

    const where: {
      deletedAt: null;
      isActive?: boolean;
      OR?: Array<{ expiresAt: null } | { expiresAt: { gt: Date } }>;
      storeId?: string | { in: string[] };
    } = {
      deletedAt: null,
      ...(active === 'true' ? {
        isActive: true,
        OR: [
          { expiresAt: null },
          { expiresAt: { gt: new Date() } }
        ]
      } : {}),
    };

    // If storeId is provided, filter by that store
    if (storeId) {
      where.storeId = storeId;
    } else {
      // Otherwise, get all stores from user's organizations
      const userStores = await prisma.store.findMany({
        where: {
          organization: {
            memberships: {
              some: {
                userId: authenticatedSession.user.id,
              },
            },
          },
        },
        select: { id: true },
      });
      
      if (userStores.length === 0) {
        return createSuccessResponse({ data: [], meta: { total: 0 } });
      }
      
      where.storeId = { in: userStores.map(s => s.id) };
    }

    const coupons = await prisma.discountCode.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    // Transform to match expected format
    const transformedCoupons = coupons.map(coupon => ({
      id: coupon.id,
      code: coupon.code,
      name: coupon.name,
      description: coupon.description,
      type: coupon.type.toLowerCase(),
      value: coupon.value,
      minPurchase: coupon.minOrderAmount,
      maxDiscount: coupon.maxDiscountAmount,
      usageLimit: coupon.maxUses,
      usageCount: coupon.currentUses,
      active: coupon.isActive,
      expiresAt: coupon.expiresAt?.toISOString(),
      createdAt: coupon.createdAt.toISOString(),
    }));

    return createSuccessResponse({ 
      data: transformedCoupons,
      meta: { total: transformedCoupons.length },
    });
  }
);

export const POST = apiHandler(
  { permission: 'coupons:create' },
  async (request: NextRequest) => {
    const body = await request.json();
    
    if (!body.storeId) {
      return createErrorResponse('Store ID is required', 400);
    }
    
    const data = createCouponSchema.parse(body);

    // Validate store exists before creating coupon (prevents foreign key constraint violation)
    const store = await prisma.store.findUnique({
      where: { id: body.storeId },
    });

    if (!store) {
      return createErrorResponse('Store not found', 404);
    }

    // Check if coupon code already exists for this store
    const existing = await prisma.discountCode.findFirst({
      where: {
        storeId: body.storeId,
        code: data.code,
        deletedAt: null,
      },
    });

    if (existing) {
      return createErrorResponse(`Coupon code '${data.code}' already exists`, 400);
    }

    const newCoupon = await prisma.discountCode.create({
      data: {
        storeId: body.storeId,
        code: data.code,
        name: data.name,
        description: data.description,
        type: data.type as DiscountType,
        value: data.value,
        minOrderAmount: data.minOrderAmount,
        maxDiscountAmount: data.maxDiscountAmount,
        maxUses: data.maxUses,
        maxUsesPerCustomer: data.maxUsesPerCustomer,
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
        isActive: true,
      },
    });

    return createSuccessResponse({ data: newCoupon }, 201);
  }
);

