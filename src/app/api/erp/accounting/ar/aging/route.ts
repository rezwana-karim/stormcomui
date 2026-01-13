/**
 * ERP AR Aging Report API
 */

import { NextRequest } from 'next/server';
import { ARService } from '@/lib/services/erp/ar.service';
import {
  apiHandler,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { getCurrentUser } from '@/lib/get-current-user';

// GET /api/erp/accounting/ar/aging - Get AR aging report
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

    const arService = ARService.getInstance();
    const agingReport = await arService.getAgingReport(user.organizationId);

    return createSuccessResponse(agingReport);
  }
);
