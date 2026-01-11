/**
 * ERP Inventory Ledger API
 * Transaction history and audit trail
 */

import { NextRequest } from 'next/server';
import { InventoryLedgerService } from '@/lib/services/erp/inventory-ledger.service';
import {
  apiHandler,
  parsePaginationParams,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { getCurrentUser } from '@/lib/get-current-user';

// GET /api/erp/inventory/ledger - Query ledger entries
export const GET = apiHandler(
  { permission: 'inventory:read' },
  async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const { searchParams } = new URL(request.url);
    const { page, perPage } = parsePaginationParams(searchParams, 10, 100);

    const filters = {
      itemId: searchParams.get('itemId') || undefined,
      lotId: searchParams.get('lotId') || undefined,
      warehouseId: searchParams.get('warehouseId') || undefined,
      transactionType: searchParams.get('transactionType') as ('PURCHASE' | 'SALES' | 'ADJUSTMENT' | 'TRANSFER' | 'RETURN') | undefined,
      sourceType: searchParams.get('sourceType') || undefined,
      sourceId: searchParams.get('sourceId') || undefined,
      startDate: searchParams.get('startDate') ? new Date(searchParams.get('startDate')!) : undefined,
      endDate: searchParams.get('endDate') ? new Date(searchParams.get('endDate')!) : undefined,
    };

    const ledgerService = InventoryLedgerService.getInstance();
    const result = await ledgerService.getLedgerHistory({
      organizationId: user.organizationId,
      ...filters,
      page,
      perPage,
    });

    return createSuccessResponse(result);
  }
);
