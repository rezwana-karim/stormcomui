/**
 * Coupons API
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiHandler, createSuccessResponse } from '@/lib/api-middleware';

const createCouponSchema = z.object({
  code: z.string().min(3).max(20),
  type: z.enum(['percentage', 'fixed']),
  value: z.number().positive(),
  minPurchase: z.number().min(0).optional(),
  maxDiscount: z.number().positive().optional(),
  usageLimit: z.number().int().positive().optional(),
  expiresAt: z.string().optional(),
});

export const GET = apiHandler(
  { permission: 'coupons:read' },
  async (request: NextRequest) => {
    const { searchParams } = new URL(request.url);
    const active = searchParams.get('active');

    // Mock coupons data
    const coupons = [
      {
        id: 'coup1',
        code: 'SAVE20',
        type: 'percentage',
        value: 20,
        minPurchase: 50,
        maxDiscount: 100,
        usageLimit: 1000,
        usageCount: 234,
        active: true,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        createdAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: 'coup2',
        code: 'FREESHIP',
        type: 'fixed',
        value: 10,
        minPurchase: 25,
        usageLimit: 500,
        usageCount: 456,
        active: true,
        expiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
        createdAt: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString(),
      },
    ];

    const filteredCoupons = active === 'true' ? coupons.filter(c => c.active) : coupons;

    return createSuccessResponse({ 
      data: filteredCoupons,
      meta: { total: filteredCoupons.length },
    });
  }
);

export const POST = apiHandler(
  { permission: 'coupons:create' },
  async (request: NextRequest) => {
    const body = await request.json();
    const data = createCouponSchema.parse(body);

    const newCoupon = {
      id: `coup_${Date.now()}`,
      ...data,
      usageCount: 0,
      active: true,
      createdAt: new Date().toISOString(),
    };

    return createSuccessResponse({ data: newCoupon }, 201);
  }
);

