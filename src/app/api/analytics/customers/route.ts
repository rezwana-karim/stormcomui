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

    // Parse toDate and set to end of day to include all orders for that day
    const toDate = endDate ? new Date(endDate) : new Date();
    if (endDate && !endDate.includes('T')) {
      toDate.setHours(23, 59, 59, 999);
    }
    
    // Parse fromDate and set to start of day
    let fromDate: Date;
    if (startDate) {
      fromDate = new Date(startDate);
      if (!startDate.includes('T')) {
        fromDate.setHours(0, 0, 0, 0);
      }
    } else {
      fromDate = new Date(toDate.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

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

