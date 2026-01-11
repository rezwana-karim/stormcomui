/**
 * GLJournalService - Manages manual GL journal entries
 * Handles journal creation, validation, and posting
 * 
 * @module GLJournalService
 */

import { ErpBaseService } from './erp-base.service';
import type { 
  ErpGLJournal,
  ErpGLJournalLine,
  ErpGLJournalStatus,
  Prisma
} from '@prisma/client';

export interface CreateJournalParams {
  organizationId: string;
  journalDate: Date;
  description: string;
  lines: Array<{
    accountId: string;
    debit?: number;
    credit?: number;
    description?: string;
  }>;
  sourceType?: string;
  sourceId?: string;
}

export class GLJournalService extends ErpBaseService {
  private static instance: GLJournalService;

  private constructor() {
    super('GLJournalService');
  }

  static getInstance(): GLJournalService {
    if (!GLJournalService.instance) {
      GLJournalService.instance = new GLJournalService();
    }
    return GLJournalService.instance;
  }

  async createJournal(params: CreateJournalParams): Promise<ErpGLJournal & { lines: ErpGLJournalLine[] }> {
    return this.executeWithTransaction(
      'createJournal',
      async (tx) => {
        const { organizationId, journalDate, description, lines, sourceType, sourceId } = params;

        // Validate debit = credit
        const totalDebit = lines.reduce((sum, line) => sum + (line.debit || 0), 0);
        const totalCredit = lines.reduce((sum, line) => sum + (line.credit || 0), 0);

        if (Math.abs(totalDebit - totalCredit) > 0.01) {
          throw new Error(`Journal is not balanced: Debit=${totalDebit}, Credit=${totalCredit}`);
        }

        // Validate accounts exist
        for (const line of lines) {
          const account = await tx.erpChartOfAccount.findUnique({
            where: { id: line.accountId },
          });
          if (!account) {
            throw new Error(`Account ${line.accountId} not found`);
          }
          if (!account.isActive) {
            throw new Error(`Account ${account.accountCode} is inactive`);
          }
        }

        // Generate journal number
        const journalNumber = await this.generateJournalNumber(tx, organizationId);

        // Create journal
        const journal = await tx.erpGLJournal.create({
          data: {
            organizationId,
            journalNumber,
            journalDate,
            description,
            status: 'DRAFT',
            sourceType: sourceType || null,
            sourceId: sourceId || null,
            lines: {
              create: lines.map(line => ({
                accountId: line.accountId,
                debit: line.debit || 0,
                credit: line.credit || 0,
                description: line.description || null,
              })),
            },
          },
          include: {
            lines: {
              include: {
                account: true,
              },
            },
          },
        });

        this.logger.info('GL journal created', { journalId: journal.id, journalNumber });
        return journal;
      },
      { isolationLevel: 'Serializable' }
    );
  }

  async postJournal(id: string, userId: string): Promise<ErpGLJournal> {
    return this.executeWithTransaction(
      'postJournal',
      async (tx) => {
        const journal = await tx.erpGLJournal.findUnique({
          where: { id },
          include: { lines: true },
        });

        if (!journal) {
          throw new Error('Journal not found');
        }

        if (journal.status === 'POSTED') {
          throw new Error('Journal is already posted');
        }

        // Revalidate balance
        const totalDebit = journal.lines.reduce((sum, line) => sum + line.debit, 0);
        const totalCredit = journal.lines.reduce((sum, line) => sum + line.credit, 0);

        if (Math.abs(totalDebit - totalCredit) > 0.01) {
          throw new Error('Journal is not balanced');
        }

        // Post journal
        const updated = await tx.erpGLJournal.update({
          where: { id },
          data: {
            status: 'POSTED',
            postedBy: userId,
            postedAt: new Date(),
            postingDate: new Date(),
          },
        });

        this.logger.info('GL journal posted', { journalId: id, userId });
        return updated;
      },
      { isolationLevel: 'Serializable' }
    );
  }

  async getJournalById(id: string) {
    return this.executeWithErrorHandling('getJournalById', async () => {
      return this.prisma.erpGLJournal.findUnique({
        where: { id },
        include: {
          lines: {
            include: {
              account: true,
            },
          },
        },
      });
    });
  }

  async queryJournals(organizationId: string, status?: ErpGLJournalStatus, startDate?: Date, endDate?: Date) {
    return this.executeWithErrorHandling('queryJournals', async () => {
      const where: Prisma.ErpGLJournalWhereInput = {
        organizationId,
        ...(status && { status }),
        ...(startDate || endDate
          ? {
              journalDate: {
                ...(startDate && { gte: startDate }),
                ...(endDate && { lte: endDate }),
              },
            }
          : {}),
      };

      return this.prisma.erpGLJournal.findMany({
        where,
        include: {
          lines: {
            include: {
              account: true,
            },
          },
        },
        orderBy: { journalDate: 'desc' },
      });
    });
  }

  private async generateJournalNumber(tx: Prisma.TransactionClient, organizationId: string): Promise<string> {
    const year = new Date().getFullYear();
    const month = (new Date().getMonth() + 1).toString().padStart(2, '0');
    const prefix = `JE-${year}${month}-`;

    const lastJournal = await tx.erpGLJournal.findFirst({
      where: {
        organizationId,
        journalNumber: { startsWith: prefix },
      },
      orderBy: { journalNumber: 'desc' },
    });

    let sequence = 1;
    if (lastJournal) {
      const lastSequence = parseInt(lastJournal.journalNumber.split('-').pop() || '0');
      sequence = lastSequence + 1;
    }

    return `${prefix}${sequence.toString().padStart(4, '0')}`;
  }
}
