// src/app/api/analytics/revenue/route.ts
import { NextRequest } from 'next/server';
import { AnalyticsService } from '@/lib/services/analytics.service';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';

export const GET = apiHandler(
  { permission: 'analytics:read', requireStore: true },
  async (request: NextRequest) => {
    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('storeId');
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    if (!storeId) {
      return createErrorResponse('storeId is required', 400);
    }

    const toDate = to ? new Date(to) : new Date();
    const fromDate = from 
      ? new Date(from) 
      : new Date(toDate.getTime() - 30 * 24 * 60 * 60 * 1000);

    const analyticsService = AnalyticsService.getInstance();
    const revenueData = await analyticsService.getRevenueReport(storeId, {
      from: fromDate,
      to: toDate,
    });

    // Wrap in { data: ... } to match frontend expectations
    return createSuccessResponse({ data: revenueData });
  }
);
