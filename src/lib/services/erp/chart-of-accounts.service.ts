/**
 * ChartOfAccountsService - Manages chart of accounts
 * Handles GL account hierarchy and configuration
 * 
 * @module ChartOfAccountsService
 */

import { ErpBaseService } from './erp-base.service';
import type { 
  ErpChartOfAccount,
  ErpAccountType,
  Prisma
} from '@prisma/client';

export interface CreateAccountParams {
  organizationId: string;
  accountCode: string;
  accountName: string;
  accountType: ErpAccountType;
  isControl?: boolean;
  parentId?: string;
}

export interface UpdateAccountParams {
  accountName?: string;
  parentId?: string;
  isActive?: boolean;
}

export class ChartOfAccountsService extends ErpBaseService {
  private static instance: ChartOfAccountsService;

  private constructor() {
    super('ChartOfAccountsService');
  }

  static getInstance(): ChartOfAccountsService {
    if (!ChartOfAccountsService.instance) {
      ChartOfAccountsService.instance = new ChartOfAccountsService();
    }
    return ChartOfAccountsService.instance;
  }

  async createAccount(params: CreateAccountParams): Promise<ErpChartOfAccount> {
    return this.executeWithErrorHandling('createAccount', async () => {
      const existing = await this.prisma.erpChartOfAccount.findUnique({
        where: {
          organizationId_accountCode: {
            organizationId: params.organizationId,
            accountCode: params.accountCode,
          },
        },
      });

      if (existing) {
        throw new Error(`Account with code ${params.accountCode} already exists`);
      }

      // Validate parent exists
      if (params.parentId) {
        const parent = await this.prisma.erpChartOfAccount.findUnique({
          where: { id: params.parentId },
        });
        if (!parent) {
          throw new Error('Parent account not found');
        }
      }

      const account = await this.prisma.erpChartOfAccount.create({
        data: {
          organizationId: params.organizationId,
          accountCode: params.accountCode,
          accountName: params.accountName,
          accountType: params.accountType,
          isControl: params.isControl || false,
          parentId: params.parentId || null,
          isActive: true,
        },
      });

      this.logger.info('GL account created', { accountId: account.id });
      return account;
    });
  }

  async updateAccount(id: string, params: UpdateAccountParams): Promise<ErpChartOfAccount> {
    return this.executeWithErrorHandling('updateAccount', async () => {
      const account = await this.prisma.erpChartOfAccount.findUnique({ where: { id } });
      if (!account) {
        throw new Error('Account not found');
      }

      // Validate parent exists and prevent circular reference
      if (params.parentId) {
        if (params.parentId === id) {
          throw new Error('Account cannot be its own parent');
        }
        const parent = await this.prisma.erpChartOfAccount.findUnique({
          where: { id: params.parentId },
        });
        if (!parent) {
          throw new Error('Parent account not found');
        }
      }

      const updated = await this.prisma.erpChartOfAccount.update({
        where: { id },
        data: {
          ...(params.accountName !== undefined && { accountName: params.accountName }),
          ...(params.parentId !== undefined && { parentId: params.parentId }),
          ...(params.isActive !== undefined && { isActive: params.isActive }),
        },
      });

      this.logger.info('GL account updated', { accountId: id });
      return updated;
    });
  }

  async getAccountById(id: string) {
    return this.executeWithErrorHandling('getAccountById', async () => {
      return this.prisma.erpChartOfAccount.findUnique({
        where: { id },
        include: {
          parent: true,
          children: true,
        },
      });
    });
  }

  async queryAccounts(organizationId: string, accountType?: ErpAccountType) {
    return this.executeWithErrorHandling('queryAccounts', async () => {
      const where: Prisma.ErpChartOfAccountWhereInput = {
        organizationId,
        ...(accountType && { accountType }),
        isActive: true,
      };

      return this.prisma.erpChartOfAccount.findMany({
        where,
        include: {
          parent: true,
          children: true,
        },
        orderBy: { accountCode: 'asc' },
      });
    });
  }

  async getAccountHierarchy(organizationId: string) {
    return this.executeWithErrorHandling('getAccountHierarchy', async () => {
      // Get root accounts (no parent)
      const roots = await this.prisma.erpChartOfAccount.findMany({
        where: {
          organizationId,
          parentId: null,
          isActive: true,
        },
        include: {
          children: {
            include: {
              children: true,
            },
          },
        },
        orderBy: { accountCode: 'asc' },
      });

      return roots;
    });
  }
}
