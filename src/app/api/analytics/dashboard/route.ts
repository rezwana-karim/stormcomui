// src/app/api/analytics/dashboard/route.ts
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

    // Parse toDate and set to end of day to include all orders for that day
    const toDate = to ? new Date(to) : new Date();
    // If to was a date string (no time), set to end of day
    if (to && !to.includes('T')) {
      toDate.setHours(23, 59, 59, 999);
    }
    
    // Parse fromDate and set to start of day
    let fromDate: Date;
    if (from) {
      fromDate = new Date(from);
      // If from was a date string (no time), set to start of day
      if (!from.includes('T')) {
        fromDate.setHours(0, 0, 0, 0);
      }
    } else {
      fromDate = new Date(toDate.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    const analyticsService = AnalyticsService.getInstance();
    const stats = await analyticsService.getDashboardStats(storeId, {
      from: fromDate,
      to: toDate,
    });

    return createSuccessResponse(stats);
  }
);

