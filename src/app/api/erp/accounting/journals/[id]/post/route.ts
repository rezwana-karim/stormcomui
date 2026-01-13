/**
 * ERP GL Journals API - Post Journal
 * Makes a draft journal immutable and posts it to the ledger
 */

import { NextRequest } from 'next/server';
import { GLJournalService } from '@/lib/services/erp/gl-journal.service';
import {
  apiHandler,
  createErrorResponse,
  createSuccessResponse,
  extractParams,
  RouteContext,
} from '@/lib/api-middleware';
import { getCurrentUser } from '@/lib/get-current-user';
import { postJournalSchema } from '@/lib/validations/erp.validation';
import { z } from 'zod';

// POST /api/erp/accounting/journals/[id]/post - Post journal to ledger
export const POST = apiHandler<{ id: string }>(
  { permission: 'journals:post' },
  async (request: NextRequest, context?: RouteContext<{ id: string }>) => {
    const user = await getCurrentUser();
    if (!user?.organizationId || !user?.id) {
      return createErrorResponse('Organization or user not found', 404);
    }

    const params = await extractParams(context);
    if (!params?.id) {
      return createErrorResponse('Journal ID is required', 400);
    }

    try {
      // Optional: validate confirmation in body
      const body = await request.json().catch(() => ({ confirm: true }));
      const validated = postJournalSchema.parse(body);

      const glService = GLJournalService.getInstance();
      
      // Get journal first to verify ownership
      const journal = await glService.getJournalById(params.id);

      if (!journal) {
        return createErrorResponse('Journal not found', 404);
      }

      // Verify journal belongs to user's organization
      if (journal.organizationId !== user.organizationId) {
        return createErrorResponse('Access denied', 403);
      }

      // Post the journal (service handles all validation)
      const postedJournal = await glService.postJournal(params.id, user.id);

      return createSuccessResponse({
        ...postedJournal,
        message: 'Journal posted successfully. This journal is now immutable.',
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return createErrorResponse(
          `Validation error: ${error.issues.map((e) => e.message).join(', ')}`,
          400
        );
      }

      if (error instanceof Error) {
        // Service throws specific errors:
        // - "Journal not found"
        // - "Journal is already posted"
        // - "Journal is not balanced"
        return createErrorResponse(error.message, 400);
      }

      throw error;
    }
  }
);
