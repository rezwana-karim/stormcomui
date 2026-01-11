/**
 * BankReconciliationService - Manages bank statement matching
 * Handles bank reconciliation and transaction matching
 * 
 * @module BankReconciliationService
 */

import { ErpBaseService } from './erp-base.service';
import type { Prisma } from '@prisma/client';

export interface BankTransaction {
  date: Date;
  description: string;
  debit?: number;
  credit?: number;
  balance: number;
  reference?: string;
}

export interface ReconciliationResult {
  matchedPayments: Array<{
    paymentId: string;
    bankTransaction: BankTransaction;
    matchConfidence: number;
  }>;
  unmatchedBankTransactions: BankTransaction[];
  unmatchedPayments: Array<{
    paymentId: string;
    paymentNumber: string;
    amount: number;
    date: Date;
  }>;
  reconciledBalance: number;
  bookBalance: number;
  variance: number;
}

/**
 * Confidence scoring factor for bank reconciliation matching.
 * Higher values increase the weight of date proximity in match confidence.
 * Value of 10 means: perfect date match = 100% confidence, 3 days off = ~30% penalty
 */
const BANK_RECONCILIATION_DATE_FACTOR = 10;

/**
 * BankReconciliationService
 * Handles bank statement reconciliation with automated matching
 */
export class BankReconciliationService extends ErpBaseService {
  private static instance: BankReconciliationService;

  private constructor() {
    super('BankReconciliationService');
  }

  static getInstance(): BankReconciliationService {
    if (!BankReconciliationService.instance) {
      BankReconciliationService.instance = new BankReconciliationService();
    }
    return BankReconciliationService.instance;
  }

  /**
   * Reconcile bank statement with payment records
   * 
   * @param bankAccountId - Bank account ID
   * @param transactions - Bank statement transactions
   * @param startDate - Reconciliation start date
   * @param endDate - Reconciliation end date
   * @returns Reconciliation result with matched and unmatched items
   */
  async reconcileBankStatement(
    bankAccountId: string,
    transactions: BankTransaction[],
    startDate: Date,
    endDate: Date
  ): Promise<ReconciliationResult> {
    return this.executeWithErrorHandling('reconcileBankStatement', async () => {
      // Get bank account
      const bankAccount = await this.prisma.erpBankAccount.findUnique({
        where: { id: bankAccountId },
      });

      if (!bankAccount) {
        throw new Error('Bank account not found');
      }

      // Get payments in date range
      const payments = await this.prisma.erpPayment.findMany({
        where: {
          bankAccountId,
          paymentDate: {
            gte: startDate,
            lte: endDate,
          },
        },
        include: {
          apInvoice: true,
          arInvoice: true,
        },
      });

      const matchedPayments: ReconciliationResult['matchedPayments'] = [];
      const unmatchedBankTransactions: BankTransaction[] = [];
      const unmatchedPayments = [...payments];
      const matchedBankTransactions = new Set<number>();

      // Match bank transactions with payments
      for (let i = 0; i < transactions.length; i++) {
        const bankTx = transactions[i];
        const amount = bankTx.debit || bankTx.credit || 0;

        // Find matching payment by amount and date (within 3 days)
        let bestMatch: typeof payments[0] | null = null;
        let bestMatchIndex = -1;
        let bestMatchConfidence = 0;

        for (let j = 0; j < unmatchedPayments.length; j++) {
          const payment = unmatchedPayments[j];
          
          // Check amount match
          if (Math.abs(payment.amount - amount) < 0.01) {
            // Check date proximity (within 3 days)
            const daysDiff = Math.abs(
              (bankTx.date.getTime() - payment.paymentDate.getTime()) / (1000 * 60 * 60 * 24)
            );

            if (daysDiff <= 3) {
              // Calculate confidence: 100% for same day, decreasing by date factor per day
              const confidence = 100 - (daysDiff * BANK_RECONCILIATION_DATE_FACTOR);
              
              if (confidence > bestMatchConfidence) {
                bestMatch = payment;
                bestMatchIndex = j;
                bestMatchConfidence = confidence;
              }
            }
          }
        }

        if (bestMatch && bestMatchConfidence >= 70) {
          matchedPayments.push({
            paymentId: bestMatch.id,
            bankTransaction: bankTx,
            matchConfidence: bestMatchConfidence,
          });
          unmatchedPayments.splice(bestMatchIndex, 1);
          matchedBankTransactions.add(i);
        }
      }

      // Collect unmatched bank transactions
      for (let i = 0; i < transactions.length; i++) {
        if (!matchedBankTransactions.has(i)) {
          unmatchedBankTransactions.push(transactions[i]);
        }
      }

      // Calculate balances
      const reconciledBalance = transactions[transactions.length - 1]?.balance || 0;
      const bookBalance = bankAccount.currentBalance;
      const variance = Math.abs(reconciledBalance - bookBalance);

      this.logger.info('Bank reconciliation completed', {
        bankAccountId,
        matched: matchedPayments.length,
        unmatchedBank: unmatchedBankTransactions.length,
        unmatchedPayments: unmatchedPayments.length,
        variance,
      });

      return {
        matchedPayments,
        unmatchedBankTransactions,
        unmatchedPayments: unmatchedPayments.map(p => ({
          paymentId: p.id,
          paymentNumber: p.paymentNumber,
          amount: p.amount,
          date: p.paymentDate,
        })),
        reconciledBalance,
        bookBalance,
        variance,
      };
    });
  }

  /**
   * Update bank account balance after reconciliation
   */
  async updateBankBalance(bankAccountId: string, newBalance: number): Promise<void> {
    return this.executeWithTransaction('updateBankBalance', async (tx) => {
      await tx.erpBankAccount.update({
        where: { id: bankAccountId },
        data: { currentBalance: newBalance },
      });

      this.logger.info('Bank balance updated', { bankAccountId, newBalance });
    }, { isolationLevel: 'Serializable' });
  }
}
