/**
 * ERP GL Journals API - Single Journal Operations
 */

import { NextRequest } from 'next/server';
import { GLJournalService } from '@/lib/services/erp/gl-journal.service';
import { prisma } from '@/lib/prisma';
import {
  apiHandler,
  createErrorResponse,
  createSuccessResponse,
  extractParams,
  RouteContext,
} from '@/lib/api-middleware';
import { getCurrentUser } from '@/lib/get-current-user';

// GET /api/erp/accounting/journals/[id] - Get journal detail
export const GET = apiHandler<{ id: string }>(
  { permission: 'journals:read' },
  async (request: NextRequest, context?: RouteContext<{ id: string }>) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const params = await extractParams(context);
    if (!params?.id) {
      return createErrorResponse('Journal ID is required', 400);
    }

    const glService = GLJournalService.getInstance();
    const journal = await glService.getJournalById(params.id);

    if (!journal) {
      return createErrorResponse('Journal not found', 404);
    }

    // Verify journal belongs to user's organization (multi-tenant security)
    if (journal.organizationId !== user.organizationId) {
      return createErrorResponse('Access denied', 403);
    }

    return createSuccessResponse(journal);
  }
);

// DELETE /api/erp/accounting/journals/[id] - Delete draft journal only
export const DELETE = apiHandler<{ id: string }>(
  { permission: 'journals:delete' },
  async (request: NextRequest, context?: RouteContext<{ id: string }>) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const params = await extractParams(context);
    if (!params?.id) {
      return createErrorResponse('Journal ID is required', 400);
    }

    try {
      const glService = GLJournalService.getInstance();
      const journal = await glService.getJournalById(params.id);

      if (!journal) {
        return createErrorResponse('Journal not found', 404);
      }

      // Verify journal belongs to user's organization
      if (journal.organizationId !== user.organizationId) {
        return createErrorResponse('Access denied', 403);
      }

      // IMMUTABLE LEDGER RULE: Cannot delete posted journals
      if (journal.status === 'POSTED') {
        return createErrorResponse(
          'Cannot delete posted journal. Posted journals are immutable for audit compliance.',
          400
        );
      }

      // Delete the journal (will cascade to lines via Prisma schema)
      await prisma.erpGLJournal.delete({
        where: { id: params.id },
      });

      return createSuccessResponse({ 
        success: true, 
        message: 'Journal deleted successfully',
        id: params.id 
      });
    } catch (error) {
      if (error instanceof Error) {
        return createErrorResponse(error.message, 400);
      }
      throw error;
    }
  }
);
