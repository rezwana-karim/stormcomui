// src/app/api/analytics/customers/route.ts
import { NextRequest } from 'next/server';
import { AnalyticsService } from '@/lib/services/analytics.service';
import { apiHandler, createSuccessResponse, createErrorResponse } from '@/lib/api-middleware';

export const GET = apiHandler(
  { permission: 'analytics:read', requireStore: true },
  async (request: NextRequest) => {
    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('storeId');
    // Support both param formats: from/to and startDate/endDate
    const startDate = searchParams.get('startDate') || searchParams.get('from');
    const endDate = searchParams.get('endDate') || searchParams.get('to');

    if (!storeId) {
      return createErrorResponse('storeId is required', 400);
    }

    const toDate = endDate ? new Date(endDate) : new Date();
    const fromDate = startDate 
      ? new Date(startDate) 
      : new Date(toDate.getTime() - 30 * 24 * 60 * 60 * 1000);

    const analyticsService = AnalyticsService.getInstance();
    const serviceMetrics = await analyticsService.getCustomerMetrics(storeId, {
      startDate: fromDate,
      endDate: toDate,
    });

    // Transform to match frontend expectations
    const customerMetrics = {
      totalCustomers: serviceMetrics.totalCustomers,
      newCustomers: serviceMetrics.newCustomers,
      returningCustomers: serviceMetrics.returningCustomers,
      avgLifetimeValue: 0, // TODO: Calculate from order data
      retentionRate: serviceMetrics.customerRetentionRate,
      churnRate: Math.max(0, 100 - serviceMetrics.customerRetentionRate), // Approximate churn rate
    };

    // Wrap in { data: ... } to match frontend expectations
    return createSuccessResponse({ data: customerMetrics });
  }
);
