/**
 * ERP Bank Account Detail API
 * Handles individual bank account operations
 */

import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  apiHandler,
  createErrorResponse,
  createSuccessResponse,
  extractParams,
  RouteContext,
} from '@/lib/api-middleware';
import { updateBankAccountSchema } from '@/lib/validations/erp.validation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/get-current-user';

// GET /api/erp/accounting/bank-accounts/[id] - Get bank account detail
export const GET = apiHandler<{ id: string }>(
  { permission: 'accounting:read' },
  async (request: NextRequest, context?: RouteContext<{ id: string }>) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const params = await extractParams(context);
    if (!params?.id) {
      return createErrorResponse('Account ID is required', 400);
    }

    const account = await prisma.erpBankAccount.findUnique({
      where: { id: params.id },
      include: {
        glAccount: {
          select: {
            id: true,
            accountCode: true,
            accountName: true,
            accountType: true,
          },
        },
        payments: {
          select: {
            id: true,
            amount: true,
            paymentDate: true,
            paymentMethod: true,
            notes: true,
          },
          orderBy: { paymentDate: 'desc' },
          take: 10, // Last 10 transactions
        },
      },
    });

    if (!account) {
      return createErrorResponse('Bank account not found', 404);
    }

    if (account.organizationId !== user.organizationId) {
      return createErrorResponse('Access denied', 403);
    }

    return createSuccessResponse(account);
  }
);

// PUT /api/erp/accounting/bank-accounts/[id] - Update bank account
export const PUT = apiHandler<{ id: string }>(
  { permission: 'accounting:update' },
  async (request: NextRequest, context?: RouteContext<{ id: string }>) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const params = await extractParams(context);
    if (!params?.id) {
      return createErrorResponse('Account ID is required', 400);
    }

    try {
      const body = await request.json();
      const validatedData = updateBankAccountSchema.parse(body);

      // Verify account exists and belongs to organization
      const account = await prisma.erpBankAccount.findUnique({
        where: { id: params.id },
      });

      if (!account) {
        return createErrorResponse('Bank account not found', 404);
      }

      if (account.organizationId !== user.organizationId) {
        return createErrorResponse('Access denied', 403);
      }

      // If updating GL account, verify it exists
      if (validatedData.glAccountId) {
        const glAccount = await prisma.erpChartOfAccount.findFirst({
          where: {
            id: validatedData.glAccountId,
            organizationId: user.organizationId,
          },
        });

        if (!glAccount) {
          return createErrorResponse('Invalid GL account', 400);
        }
      }

      // Update bank account
      const updated = await prisma.erpBankAccount.update({
        where: { id: params.id },
        data: {
          ...(validatedData.accountName && { accountName: validatedData.accountName }),
          ...(validatedData.accountNumber && { accountNumber: validatedData.accountNumber }),
          ...(validatedData.bankName && { bankName: validatedData.bankName }),
          ...(validatedData.glAccountId && { glAccountId: validatedData.glAccountId }),
          ...(validatedData.isActive !== undefined && { isActive: validatedData.isActive }),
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

      return createSuccessResponse(updated);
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

// DELETE /api/erp/accounting/bank-accounts/[id] - Delete bank account (soft delete)
export const DELETE = apiHandler<{ id: string }>(
  { permission: 'accounting:delete' },
  async (request: NextRequest, context?: RouteContext<{ id: string }>) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const params = await extractParams(context);
    if (!params?.id) {
      return createErrorResponse('Account ID is required', 400);
    }

    try {
      // Verify account exists and belongs to organization
      const account = await prisma.erpBankAccount.findUnique({
        where: { id: params.id },
        include: {
          payments: { take: 1 }, // Check if any payments exist
        },
      });

      if (!account) {
        return createErrorResponse('Bank account not found', 404);
      }

      if (account.organizationId !== user.organizationId) {
        return createErrorResponse('Access denied', 403);
      }

      // Prevent deletion if payments exist
      if (account.payments.length > 0) {
        return createErrorResponse(
          'Cannot delete bank account with existing payment transactions. Deactivate it instead.',
          400
        );
      }

      // Soft delete - mark as inactive
      await prisma.erpBankAccount.update({
        where: { id: params.id },
        data: { isActive: false },
      });

      return createSuccessResponse({
        success: true,
        message: 'Bank account deactivated successfully',
        id: params.id,
      });
    } catch (error) {
      if (error instanceof Error) {
        return createErrorResponse(error.message, 400);
      }
      throw error;
    }
  }
);
