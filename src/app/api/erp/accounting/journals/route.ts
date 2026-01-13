/**
 * ERP GL Journals API
 * Handles journal entry creation and listing
 */

import { NextRequest } from 'next/server';
import { GLJournalService } from '@/lib/services/erp/gl-journal.service';
import {
  apiHandler,
  parsePaginationParams,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { createJournalApiSchema, journalFiltersSchema } from '@/lib/validations/erp.validation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/get-current-user';

// GET /api/erp/accounting/journals - List GL journals with filters
export const GET = apiHandler(
  { permission: 'journals:read' },
  async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const { searchParams } = new URL(request.url);
    const { page, perPage } = parsePaginationParams(searchParams, 10, 100);

    try {
      // Parse and validate filters
      const filters = journalFiltersSchema.parse({
        status: searchParams.get('status') || undefined,
        startDate: searchParams.get('startDate') || undefined,
        endDate: searchParams.get('endDate') || undefined,
        sourceType: searchParams.get('sourceType') || undefined,
        sourceId: searchParams.get('sourceId') || undefined,
        search: searchParams.get('search') || undefined,
      });

      const glService = GLJournalService.getInstance();
      
      // Call service method with filters
      const journals = await glService.queryJournals(
        user.organizationId,
        filters.status,
        filters.startDate ? new Date(filters.startDate) : undefined,
        filters.endDate ? new Date(filters.endDate) : undefined
      );

      // Filter by search term if provided (service doesn't support this yet)
      let filteredJournals = journals;
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        filteredJournals = journals.filter(
          j => 
            j.journalNumber.toLowerCase().includes(searchLower) ||
            j.description.toLowerCase().includes(searchLower)
        );
      }

      // Manual pagination (since service doesn't have built-in pagination)
      const total = filteredJournals.length;
      const totalPages = Math.ceil(total / perPage);
      const offset = (page - 1) * perPage;
      const paginatedJournals = filteredJournals.slice(offset, offset + perPage);

      return createSuccessResponse({
        data: paginatedJournals,
        meta: {
          total,
          page,
          limit: perPage,
          totalPages,
        },
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return createErrorResponse(
          `Validation error: ${error.issues.map((e) => e.message).join(', ')}`,
          400
        );
      }
      throw error;
    }
  }
);

// POST /api/erp/accounting/journals - Create draft GL journal
export const POST = apiHandler(
  { permission: 'journals:create' },
  async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user?.organizationId || !user?.id) {
      return createErrorResponse('Organization or user not found', 404);
    }

    try {
      const body = await request.json();
      
      // Validate input
      const validatedData = createJournalApiSchema.parse({
        ...body,
        organizationId: user.organizationId,
      });

      // Convert date strings to Date objects and prepare service params
      const journalData = {
        organizationId: user.organizationId,
        journalDate: new Date(validatedData.journalDate),
        description: validatedData.description,
        lines: validatedData.lines,
        sourceType: validatedData.sourceType,
        sourceId: validatedData.sourceId,
      };

      const glService = GLJournalService.getInstance();
      const journal = await glService.createJournal(journalData);

      return createSuccessResponse(journal, 201);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return createErrorResponse(
          `Validation error: ${error.issues.map((e) => e.message).join(', ')}`,
          400
        );
      }

      if (error instanceof Error) {
        // Service throws descriptive errors (account not found, not balanced, etc.)
        return createErrorResponse(error.message, 400);
      }

      throw error;
    }
  }
);
