// src/app/api/analytics/products/top/route.ts
// Top Products Analytics Endpoint

import { NextRequest } from 'next/server';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';
import { cuidSchema } from '@/lib/validation-utils';
import { AnalyticsService } from '@/lib/services/analytics.service';
import { z } from 'zod';

// Query parameters schema
const TopProductsQuerySchema = z.object({
  storeId: cuidSchema,
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

// GET /api/analytics/products/top - Get top selling products
export const GET = apiHandler(
  { permission: 'analytics:read', requireStore: true },
  async (request: NextRequest) => {
    const { searchParams } = new URL(request.url);
    
    // Validate query parameters
    const { storeId, limit } = TopProductsQuerySchema.parse({
      storeId: searchParams.get('storeId'),
      limit: searchParams.get('limit'),
    });

    const analyticsService = AnalyticsService.getInstance();
    const topProducts = await analyticsService.getTopProducts(storeId, limit);

    // Transform to match frontend expectations (sales -> unitsSold)
    const transformedProducts = topProducts.map(product => ({
      id: product.id,
      name: product.name,
      revenue: product.revenue,
      unitsSold: product.sales, // Map 'sales' to 'unitsSold'
      category: undefined, // Not available in current service
    }));

    // Wrap in { data: ... } to match frontend expectations
    return createSuccessResponse({ data: transformedProducts });
  }
);
