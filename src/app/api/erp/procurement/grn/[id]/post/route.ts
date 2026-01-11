/**
 * GRN Posting Endpoint
 * Posts GRN to inventory ledger and creates GL journal
 */

import { NextRequest } from 'next/server';
import { PostingService } from '@/lib/services/erp/posting.service';
import {
  apiHandler,
  createErrorResponse,
  createSuccessResponse,
  extractParams,
  RouteContext,
} from '@/lib/api-middleware';
import { getCurrentUser } from '@/lib/get-current-user';

// POST /api/erp/procurement/grn/[id]/post
export const POST = apiHandler<{ id: string }>(
  { permission: 'inventory:post' },
  async (request: NextRequest, context?: RouteContext<{ id: string }>) => {
    const user = await getCurrentUser();
    if (!user?.organizationId || !user?.id) {
      return createErrorResponse('Organization or user not found', 404);
    }

    const params = await extractParams(context);
    if (!params?.id) {
      return createErrorResponse('GRN ID is required', 400);
    }

    try {
      const postingService = PostingService.getInstance();
      const result = await postingService.postGRN(params.id, user.id);

      return createSuccessResponse({
        message: 'GRN posted successfully',
        grn: result.grn,
        journal: result.journal,
      });
    } catch (error) {
      if (error instanceof Error) {
        return createErrorResponse(error.message, 400);
      }
      throw error;
    }
  }
);
