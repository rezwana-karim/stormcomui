/**
 * ERP AP Aging Report API
 */

import { NextRequest } from 'next/server';
import { APService } from '@/lib/services/erp/ap.service';
import {
  apiHandler,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { getCurrentUser } from '@/lib/get-current-user';

// GET /api/erp/accounting/ap/aging - Get AP aging report
export const GET = apiHandler(
  { permission: 'accounting:read' },
  async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const { searchParams } = new URL(request.url);
    const asOfDate = searchParams.get('asOfDate') 
      ? new Date(searchParams.get('asOfDate')!) 
      : new Date();

    const apService = APService.getInstance();
    const agingReport = await apService.getAgingReport(user.organizationId);

    return createSuccessResponse(agingReport);
  }
);
