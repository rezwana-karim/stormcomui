/**
 * ERP Reports API
 * Near-expiry, quarantine, and other inventory reports
 */

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import {
  apiHandler,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { getCurrentUser } from '@/lib/get-current-user';

// GET /api/erp/reports/near-expiry - Items expiring soon
export const GET = apiHandler(
  { permission: 'inventory:read' },
  async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '30');
    const warehouseId = searchParams.get('warehouseId') || undefined;

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() + days);

    interface NearExpiryItem {
      item_id: string;
      item_name: string;
      sku: string;
      lot_id: string;
      lotNumber: string;
      expiryDate: Date;
      days_remaining: number;
      quantity: number;
      warehouseId: string;
      warehouse_name: string;
    }

    const nearExpiryItems = await prisma.$queryRaw<NearExpiryItem[]>`
      SELECT 
        i.id as item_id,
        i.name as item_name,
        i.sku,
        l.id as lot_id,
        l."lotNumber",
        l."expiryDate",
        EXTRACT(DAY FROM (l."expiryDate" - CURRENT_DATE)) as days_remaining,
        sb.quantity,
        sb."warehouseId",
        w.name as warehouse_name
      FROM erp_lots l
      INNER JOIN erp_items i ON i.id = l."itemId"
      INNER JOIN erp_stock_balance_mv sb ON sb."lotId" = l.id
      INNER JOIN erp_warehouses w ON w.id = sb."warehouseId"
      WHERE l."organizationId" = ${user.organizationId}
        AND l."expiryDate" <= ${cutoffDate}
        AND l."expiryDate" > CURRENT_DATE
        AND l.status = 'RELEASED'
        AND sb.quantity > 0
        ${warehouseId ? Prisma.sql`AND sb."warehouseId" = ${warehouseId}` : Prisma.empty}
      ORDER BY l."expiryDate" ASC
    `;

    return createSuccessResponse({
      cutoffDays: days,
      cutoffDate,
      items: nearExpiryItems,
      count: nearExpiryItems.length,
    });
  }
);
