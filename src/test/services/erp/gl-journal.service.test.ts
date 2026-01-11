/**
 * Unit tests for GLJournalService
 * Tests GL journal creation, validation, and posting
 */

/* eslint-disable @typescript-eslint/no-explicit-any */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GLJournalService } from '@/lib/services/erp/gl-journal.service';
import { prismaMock, mockOrganization, mockAccount } from './test-setup';

vi.mock('@/lib/prisma', () => ({
  prisma: prismaMock,
}));

describe('GLJournalService', () => {
  let glJournalService: GLJournalService;

  const mockJournal = {
    id: 'jnl_001',
    organizationId: mockOrganization.id,
    journalNumber: 'JE-202601-0001',
    journalDate: new Date('2026-01-10'),
    postingDate: null,
    description: 'Test journal entry',
    status: 'DRAFT' as const,
    sourceType: null,
    sourceId: null,
    postedBy: null,
    postedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockJournalLine = {
    id: 'jnl_line_001',
    journalId: 'jnl_001',
    accountId: mockAccount.id,
    debit: 1000,
    credit: 0,
    description: 'Test debit entry',
    createdAt: new Date(),
  };

  beforeEach(() => {
    glJournalService = GLJournalService.getInstance();
  });

  describe('createJournal', () => {
    it('should create a balanced journal entry successfully', async () => {
      const createParams = {
        organizationId: mockOrganization.id,
        journalDate: new Date('2026-01-10'),
        description: 'Test journal entry',
        lines: [
          { accountId: 'acc_cash', debit: 1000, credit: 0 },
          { accountId: 'acc_revenue', debit: 0, credit: 1000 },
        ],
      };

      const journalWithLines = {
        ...mockJournal,
        lines: [
          { ...mockJournalLine, accountId: 'acc_cash', debit: 1000, credit: 0, account: mockAccount },
          { ...mockJournalLine, id: 'jnl_line_002', accountId: 'acc_revenue', debit: 0, credit: 1000, account: mockAccount },
        ],
      };

      prismaMock.$transaction.mockImplementation(async (callback: any) => {
        const tx = prismaMock as any;
        tx.erpChartOfAccount.findUnique = vi.fn().mockResolvedValue(mockAccount);
        tx.erpGLJournal.findFirst = vi.fn().mockResolvedValue(null);
        tx.erpGLJournal.create = vi.fn().mockResolvedValue(journalWithLines);
        return callback(tx);
      });

      const result = await glJournalService.createJournal(createParams);

      expect(result.journalNumber).toMatch(/^JE-\d{6}-\d{4}$/);
      expect(result.status).toBe('DRAFT');
      expect(result.lines).toHaveLength(2);
    });

    it('should throw error for unbalanced journal', async () => {
      const unbalancedParams = {
        organizationId: mockOrganization.id,
        journalDate: new Date(),
        description: 'Unbalanced entry',
        lines: [
          { accountId: 'acc_cash', debit: 1000, credit: 0 },
          { accountId: 'acc_revenue', debit: 0, credit: 500 }, // Unbalanced!
        ],
      };

      prismaMock.$transaction.mockImplementation(async (callback: any) => {
        const tx = prismaMock as any;
        return callback(tx);
      });

      await expect(glJournalService.createJournal(unbalancedParams)).rejects.toThrow(
        /Journal is not balanced/
      );
    });

    it('should throw error when account not found', async () => {
      const params = {
        organizationId: mockOrganization.id,
        journalDate: new Date(),
        description: 'Test entry',
        lines: [
          { accountId: 'invalid_acc', debit: 1000, credit: 0 },
          { accountId: 'acc_revenue', debit: 0, credit: 1000 },
        ],
      };

      prismaMock.$transaction.mockImplementation(async (callback: any) => {
        const tx = prismaMock as any;
        tx.erpChartOfAccount.findUnique = vi.fn().mockResolvedValue(null);
        return callback(tx);
      });

      await expect(glJournalService.createJournal(params)).rejects.toThrow(
        /Account .* not found/
      );
    });

    it('should throw error when account is inactive', async () => {
      const params = {
        organizationId: mockOrganization.id,
        journalDate: new Date(),
        description: 'Test entry',
        lines: [
          { accountId: 'acc_inactive', debit: 1000, credit: 0 },
          { accountId: 'acc_revenue', debit: 0, credit: 1000 },
        ],
      };

      const inactiveAccount = { ...mockAccount, isActive: false };

      prismaMock.$transaction.mockImplementation(async (callback: any) => {
        const tx = prismaMock as any;
        tx.erpChartOfAccount.findUnique = vi.fn().mockResolvedValue(inactiveAccount);
        return callback(tx);
      });

      await expect(glJournalService.createJournal(params)).rejects.toThrow(
        /Account .* is inactive/
      );
    });
  });

  describe('postJournal', () => {
    it('should post a draft journal entry', async () => {
      const postedJournal = {
        ...mockJournal,
        status: 'POSTED' as const,
        postedBy: 'user_123',
        postedAt: new Date(),
        postingDate: new Date(),
      };

      prismaMock.$transaction.mockImplementation(async (callback: any) => {
        const tx = prismaMock as any;
        tx.erpGLJournal.findUnique = vi.fn().mockResolvedValue({
          ...mockJournal,
          lines: [
            { ...mockJournalLine, debit: 1000, credit: 0 },
            { ...mockJournalLine, id: 'jnl_line_002', debit: 0, credit: 1000 },
          ],
        });
        tx.erpGLJournal.update = vi.fn().mockResolvedValue(postedJournal);
        return callback(tx);
      });

      const result = await glJournalService.postJournal('jnl_001', 'user_123');

      expect(result.status).toBe('POSTED');
      expect(result.postedBy).toBe('user_123');
      expect(result.postedAt).toBeDefined();
    });

    it('should throw error when journal is already posted', async () => {
      const postedJournal = { ...mockJournal, status: 'POSTED' as const };

      prismaMock.$transaction.mockImplementation(async (callback: any) => {
        const tx = prismaMock as any;
        tx.erpGLJournal.findUnique = vi.fn().mockResolvedValue({
          ...postedJournal,
          lines: [],
        });
        return callback(tx);
      });

      await expect(glJournalService.postJournal('jnl_001', 'user_123')).rejects.toThrow(
        'Journal is already posted'
      );
    });

    it('should throw error when journal is unbalanced during posting', async () => {
      prismaMock.$transaction.mockImplementation(async (callback: any) => {
        const tx = prismaMock as any;
        tx.erpGLJournal.findUnique = vi.fn().mockResolvedValue({
          ...mockJournal,
          lines: [
            { ...mockJournalLine, debit: 1000, credit: 0 },
            { ...mockJournalLine, id: 'jnl_line_002', debit: 0, credit: 500 }, // Unbalanced
          ],
        });
        return callback(tx);
      });

      await expect(glJournalService.postJournal('jnl_001', 'user_123')).rejects.toThrow(
        'Journal is not balanced'
      );
    });
  });

  describe('getJournalById', () => {
    it('should retrieve journal with lines and account details', async () => {
      const journalWithRelations = {
        ...mockJournal,
        lines: [{ ...mockJournalLine, account: mockAccount }],
      };

      prismaMock.erpGLJournal.findUnique.mockResolvedValue(journalWithRelations as any);

      const result = await glJournalService.getJournalById('jnl_001');

      expect(result).toEqual(journalWithRelations);
      expect(prismaMock.erpGLJournal.findUnique).toHaveBeenCalledWith({
        where: { id: 'jnl_001' },
        include: {
          lines: {
            include: {
              account: true,
            },
          },
        },
      });
    });
  });

  describe('queryJournals', () => {
    it('should query journals with status and date filters', async () => {
      const journals = [mockJournal];

      prismaMock.erpGLJournal.findMany.mockResolvedValue(journals as any);

      const result = await glJournalService.queryJournals(
        mockOrganization.id,
        'DRAFT',
        new Date('2026-01-01'),
        new Date('2026-01-31')
      );

      expect(result).toEqual(journals);
      expect(prismaMock.erpGLJournal.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            organizationId: mockOrganization.id,
            status: 'DRAFT',
            journalDate: expect.objectContaining({
              gte: expect.any(Date),
              lte: expect.any(Date),
            }),
          }),
        })
      );
    });
  });
});
