// src/app/api/analytics/customers/route.ts
import { NextRequest } from 'next/server';
import { AnalyticsService } from '@/lib/services/analytics.service';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';
import { parseDateRange } from '@/lib/utils/date-parsing';

export const GET = apiHandler(
  { permission: 'analytics:read', requireStore: true },
  async (request: NextRequest) => {
    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('storeId');
    // Support both legacy (from/to) and new (startDate/endDate) parameter formats
    const from = searchParams.get('from') || searchParams.get('startDate');
    const to = searchParams.get('to') || searchParams.get('endDate');

    if (!storeId) {
      return createErrorResponse('storeId is required', 400);
    }

    // Use centralized date parsing utility
    const { fromDate, toDate } = parseDateRange({ from, to });

    const analyticsService = AnalyticsService.getInstance();
    const serviceMetrics = await analyticsService.getCustomerMetrics(storeId, {
      startDate: fromDate,
      endDate: toDate,
    });

    // Service now returns all fields correctly
    const customerMetrics = {
      totalCustomers: serviceMetrics.totalCustomers,
      newCustomers: serviceMetrics.newCustomers,
      returningCustomers: serviceMetrics.returningCustomers,
      avgLifetimeValue: serviceMetrics.avgLifetimeValue,
      retentionRate: serviceMetrics.customerRetentionRate,
      churnRate: serviceMetrics.churnRate,
    };

    // Wrap in { data: ... } to match frontend expectations
    return createSuccessResponse({ data: customerMetrics });
  }
);
