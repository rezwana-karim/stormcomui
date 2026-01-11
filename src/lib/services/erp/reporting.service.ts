/**
 * ReportingService - Financial reporting and analytics
 * Generates P&L, Balance Sheet, and Trial Balance reports
 * 
 * @module ReportingService
 */

import { ErpBaseService } from './erp-base.service';
import type { ErpAccountType } from '@prisma/client';

export interface TrialBalance {
  accountCode: string;
  accountName: string;
  accountType: ErpAccountType;
  debit: number;
  credit: number;
  balance: number;
}

export interface ProfitAndLoss {
  revenue: Array<{ accountCode: string; accountName: string; amount: number }>;
  expenses: Array<{ accountCode: string; accountName: string; amount: number }>;
  totalRevenue: number;
  totalExpenses: number;
  netIncome: number;
}

export interface BalanceSheet {
  assets: Array<{ accountCode: string; accountName: string; amount: number }>;
  liabilities: Array<{ accountCode: string; accountName: string; amount: number }>;
  equity: Array<{ accountCode: string; accountName: string; amount: number }>;
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
}

export class ReportingService extends ErpBaseService {
  private static instance: ReportingService;

  private constructor() {
    super('ReportingService');
  }

  static getInstance(): ReportingService {
    if (!ReportingService.instance) {
      ReportingService.instance = new ReportingService();
    }
    return ReportingService.instance;
  }

  async generateTrialBalance(organizationId: string, asOfDate: Date): Promise<TrialBalance[]> {
    return this.executeWithErrorHandling('generateTrialBalance', async () => {
      // Get all GL journal lines up to the date
      const journalLines = await this.prisma.erpGLJournalLine.findMany({
        where: {
          journal: {
            organizationId,
            status: 'POSTED',
            postingDate: { lte: asOfDate },
          },
        },
        include: {
          account: true,
        },
      });

      // Aggregate by account
      const accountMap = new Map<string, TrialBalance>();

      for (const line of journalLines) {
        const { account } = line;
        
        if (!accountMap.has(account.id)) {
          accountMap.set(account.id, {
            accountCode: account.accountCode,
            accountName: account.accountName,
            accountType: account.accountType,
            debit: 0,
            credit: 0,
            balance: 0,
          });
        }

        const entry = accountMap.get(account.id)!;
        entry.debit += line.debit;
        entry.credit += line.credit;
      }

      // Calculate balances
      const trialBalance: TrialBalance[] = [];
      
      for (const entry of accountMap.values()) {
        entry.balance = entry.debit - entry.credit;
        trialBalance.push(entry);
      }

      // Sort by account code
      trialBalance.sort((a, b) => a.accountCode.localeCompare(b.accountCode));

      this.logger.info('Trial balance generated', { organizationId, asOfDate, accounts: trialBalance.length });

      return trialBalance;
    });
  }

  async generateProfitAndLoss(organizationId: string, startDate: Date, endDate: Date): Promise<ProfitAndLoss> {
    return this.executeWithErrorHandling('generateProfitAndLoss', async () => {
      const trialBalance = await this.generateTrialBalance(organizationId, endDate);

      const revenue: ProfitAndLoss['revenue'] = [];
      const expenses: ProfitAndLoss['expenses'] = [];
      let totalRevenue = 0;
      let totalExpenses = 0;

      for (const entry of trialBalance) {
        if (entry.accountType === 'REVENUE') {
          const amount = Math.abs(entry.balance); // Revenue is normally credit (negative)
          revenue.push({
            accountCode: entry.accountCode,
            accountName: entry.accountName,
            amount,
          });
          totalRevenue += amount;
        } else if (entry.accountType === 'EXPENSE') {
          const amount = Math.abs(entry.balance); // Expenses are normally debit (positive)
          expenses.push({
            accountCode: entry.accountCode,
            accountName: entry.accountName,
            amount,
          });
          totalExpenses += amount;
        }
      }

      const netIncome = totalRevenue - totalExpenses;

      this.logger.info('P&L generated', { organizationId, startDate, endDate, netIncome });

      return {
        revenue,
        expenses,
        totalRevenue,
        totalExpenses,
        netIncome,
      };
    });
  }

  async generateBalanceSheet(organizationId: string, asOfDate: Date): Promise<BalanceSheet> {
    return this.executeWithErrorHandling('generateBalanceSheet', async () => {
      const trialBalance = await this.generateTrialBalance(organizationId, asOfDate);

      const assets: BalanceSheet['assets'] = [];
      const liabilities: BalanceSheet['liabilities'] = [];
      const equity: BalanceSheet['equity'] = [];
      let totalAssets = 0;
      let totalLiabilities = 0;
      let totalEquity = 0;

      for (const entry of trialBalance) {
        const amount = Math.abs(entry.balance);

        if (entry.accountType === 'ASSET') {
          assets.push({
            accountCode: entry.accountCode,
            accountName: entry.accountName,
            amount: entry.balance, // Assets are normally debit (positive)
          });
          totalAssets += entry.balance;
        } else if (entry.accountType === 'LIABILITY') {
          liabilities.push({
            accountCode: entry.accountCode,
            accountName: entry.accountName,
            amount: Math.abs(entry.balance), // Liabilities are normally credit (show as positive)
          });
          totalLiabilities += Math.abs(entry.balance);
        } else if (entry.accountType === 'EQUITY') {
          equity.push({
            accountCode: entry.accountCode,
            accountName: entry.accountName,
            amount: Math.abs(entry.balance), // Equity is normally credit (show as positive)
          });
          totalEquity += Math.abs(entry.balance);
        }
      }

      this.logger.info('Balance sheet generated', { organizationId, asOfDate, totalAssets, totalLiabilities, totalEquity });

      return {
        assets,
        liabilities,
        equity,
        totalAssets,
        totalLiabilities,
        totalEquity,
      };
    });
  }
}
