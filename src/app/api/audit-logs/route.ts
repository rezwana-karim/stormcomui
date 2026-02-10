/**
 * Audit Logs API Route
 */

import { NextRequest } from 'next/server';
import { AuditLogService } from '@/lib/services/audit-log.service';
import { z } from 'zod';
import { apiHandler, parsePaginationParams, createSuccessResponse } from '@/lib/api-middleware';

export const dynamic = 'force-dynamic';

const AuditLogsQuerySchema = z.object({
  storeId: z.string().optional(),
  userId: z.string().optional(),
  entityType: z.string().optional(),
  entityId: z.string().optional(),
  action: z.enum(['CREATE', 'UPDATE', 'DELETE']).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  page: z.string().regex(/^\d+$/).transform(Number).optional(),
  limit: z.string().regex(/^\d+$/).transform(Number).optional(),
});

export const GET = apiHandler(
  { permission: 'audit-logs:read' },
  async (request: NextRequest) => {
    const { searchParams } = new URL(request.url);
    const queryParams = Object.fromEntries(searchParams.entries());
    
    const validatedParams = AuditLogsQuerySchema.parse(queryParams);
    const { page, perPage } = parsePaginationParams(searchParams, 50, 100);

    const auditLogService = AuditLogService.getInstance();
    const result = await auditLogService.getAll({
      storeId: validatedParams.storeId,
      userId: validatedParams.userId,
      entityType: validatedParams.entityType,
      entityId: validatedParams.entityId,
      action: validatedParams.action,
      startDate: validatedParams.startDate ? new Date(validatedParams.startDate) : undefined,
      endDate: validatedParams.endDate ? new Date(validatedParams.endDate) : undefined,
      page: validatedParams.page || page,
      limit: validatedParams.limit || perPage,
    });

    return createSuccessResponse(result);
  }
);

