/**
 * ERP Stock on Hand API
 * Real-time stock balance queries
 */

import { NextRequest } from 'next/server';
import { InventoryLedgerService } from '@/lib/services/erp/inventory-ledger.service';
import {
  apiHandler,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { getCurrentUser } from '@/lib/get-current-user';

// GET /api/erp/inventory/stock - Query stock balances
export const GET = apiHandler(
  { permission: 'inventory:read' },
  async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const { searchParams } = new URL(request.url);

    const filters = {
      itemId: searchParams.get('itemId') || undefined,
      lotId: searchParams.get('lotId') || undefined,
      warehouseId: searchParams.get('warehouseId') || undefined,
      locationId: searchParams.get('locationId') || undefined,
      status: searchParams.get('status') as ('QUARANTINE' | 'RELEASED' | 'EXPIRED' | 'DAMAGED') | undefined,
    };

    const ledgerService = InventoryLedgerService.getInstance();
    const stock = await ledgerService.getStockBalance({
      organizationId: user.organizationId,
      ...filters,
    });

    return createSuccessResponse({
      data: stock,
      count: stock.length,
    });
  }
);
