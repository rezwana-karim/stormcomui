/**
 * ERP Bank Accounts API
 * Handles bank account listing and creation
 */

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  apiHandler,
  parsePaginationParams,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { createBankAccountSchema } from '@/lib/validations/erp.validation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/get-current-user';

// GET /api/erp/accounting/bank-accounts - List bank accounts
export const GET = apiHandler(
  { permission: 'accounting:read' },
  async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const { searchParams } = new URL(request.url);
    const { page, perPage } = parsePaginationParams(searchParams, 10, 100);
    const isActive = searchParams.get('isActive');

    try {
      // Query bank accounts
      const accounts = await prisma.erpBankAccount.findMany({
        where: {
          organizationId: user.organizationId,
          ...(isActive !== null && { isActive: isActive === 'true' }),
        },
        include: {
          glAccount: {
            select: {
              id: true,
              accountCode: true,
              accountName: true,
            },
          },
        },
        orderBy: { accountName: 'asc' },
        take: perPage,
        skip: (page - 1) * perPage,
      });

      // Get total count
      const total = await prisma.erpBankAccount.count({
        where: {
          organizationId: user.organizationId,
          ...(isActive !== null && { isActive: isActive === 'true' }),
        },
      });

      return createSuccessResponse({
        data: accounts,
        meta: {
          total,
          page,
          limit: perPage,
          totalPages: Math.ceil(total / perPage),
        },
      });
    } catch (error) {
      if (error instanceof Error) {
        return createErrorResponse(error.message, 400);
      }
      throw error;
    }
  }
);

// POST /api/erp/accounting/bank-accounts - Create new bank account
export const POST = apiHandler(
  { permission: 'accounting:create' },
  async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    try {
      const body = await request.json();
      const validatedData = createBankAccountSchema.parse({
        ...body,
        organizationId: user.organizationId,
      });

      // Check if account number already exists
      const existing = await prisma.erpBankAccount.findUnique({
        where: {
          organizationId_accountNumber: {
            organizationId: user.organizationId,
            accountNumber: validatedData.accountNumber,
          },
        },
      });

      if (existing) {
        return createErrorResponse(
          `Bank account with number ${validatedData.accountNumber} already exists`,
          409
        );
      }

      // Verify GL account exists and belongs to organization
      const glAccount = await prisma.erpChartOfAccount.findFirst({
        where: {
          id: validatedData.glAccountId,
          organizationId: user.organizationId,
        },
      });

      if (!glAccount) {
        return createErrorResponse('Invalid GL account', 400);
      }

      // Create bank account
      const account = await prisma.erpBankAccount.create({
        data: {
          organizationId: user.organizationId,
          accountName: validatedData.accountName,
          accountNumber: validatedData.accountNumber,
          bankName: validatedData.bankName,
          glAccountId: validatedData.glAccountId,
          currentBalance: 0,
          isActive: true,
        },
        include: {
          glAccount: {
            select: {
              id: true,
              accountCode: true,
              accountName: true,
            },
          },
        },
      });

      return createSuccessResponse(account, 201);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return createErrorResponse(
          `Validation error: ${error.issues.map((e) => e.message).join(', ')}`,
          400
        );
      }

      if (error instanceof Error) {
        return createErrorResponse(error.message, 400);
      }
      throw error;
    }
  }
);
