/**
 * Unit tests for SupplierBillService
 * Tests 3-way matching (PO, GRN, Bill) logic
 */

/* eslint-disable @typescript-eslint/no-explicit-any */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SupplierBillService } from '@/lib/services/erp/supplier-bill.service';
import { prismaMock, mockOrganization, mockSupplier, mockItem } from './test-setup';

vi.mock('@/lib/prisma', () => ({
  prisma: prismaMock,
}));

describe('SupplierBillService', () => {
  let supplierBillService: SupplierBillService;

  const mockGRN = {
    id: 'grn_001',
    organizationId: mockOrganization.id,
    purchaseOrderId: 'po_001',
    grnNumber: 'GRN-202601-0001',
    supplierId: mockSupplier.id,
    receiveDate: new Date('2026-01-10'),
    warehouseId: 'wh_001',
    status: 'POSTED' as const,
    postedAt: new Date(),
    postedBy: 'user_123',
    userId: 'user_123',
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockGRNLine = {
    id: 'grn_line_001',
    grnId: 'grn_001',
    poLineId: 'po_line_001',
    itemId: mockItem.id,
    lotId: 'lot_001',
    quantityReceived: 100,
    unitCost: 10,
    locationId: null,
    status: 'RELEASED' as const,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockSupplierBill = {
    id: 'bill_001',
    organizationId: mockOrganization.id,
    supplierId: mockSupplier.id,
    billNumber: 'BILL-001',
    billDate: new Date('2026-01-12'),
    dueDate: new Date('2026-02-12'),
    totalAmount: 1000,
    paidAmount: 0,
    status: 'OPEN' as const,
    grnId: 'grn_001',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    supplierBillService = SupplierBillService.getInstance();
  });

  describe('createSupplierBill', () => {
    it('should create bill with 3-way matching validation', async () => {
      const createParams = {
        organizationId: mockOrganization.id,
        supplierId: mockSupplier.id,
        billNumber: 'BILL-001',
        billDate: new Date('2026-01-12'),
        dueDate: new Date('2026-02-12'),
        grnId: 'grn_001',
        lines: [
          {
            grnLineId: 'grn_line_001',
            itemId: mockItem.id,
            quantity: 100,
            unitPrice: 10, // Matches GRN unit cost
          },
        ],
      };

      prismaMock.$transaction.mockImplementation(async (callback: any) => {
        const tx = prismaMock as any;
        tx.erpSupplierBill.findUnique = vi.fn().mockResolvedValue(null);
        tx.erpGRN.findUnique = vi.fn().mockResolvedValue({
          ...mockGRN,
          lines: [mockGRNLine],
          purchaseOrder: { lines: [] },
        });
        tx.erpSupplierBill.create = vi.fn().mockResolvedValue(mockSupplierBill);
        return callback(tx);
      });

      const result = await supplierBillService.createSupplierBill(createParams);

      expect(result.billNumber).toBe('BILL-001');
      expect(result.totalAmount).toBe(1000);
      expect(result.status).toBe('OPEN');
    });

    it('should throw error for duplicate bill number', async () => {
      const createParams = {
        organizationId: mockOrganization.id,
        supplierId: mockSupplier.id,
        billNumber: 'BILL-001',
        billDate: new Date(),
        dueDate: new Date(),
        lines: [],
      };

      prismaMock.$transaction.mockImplementation(async (callback: any) => {
        const tx = prismaMock as any;
        tx.erpSupplierBill.findUnique = vi.fn().mockResolvedValue(mockSupplierBill);
        return callback(tx);
      });

      await expect(supplierBillService.createSupplierBill(createParams)).rejects.toThrow(
        'Bill with number BILL-001 already exists'
      );
    });

    it('should throw error when GRN not found', async () => {
      const createParams = {
        organizationId: mockOrganization.id,
        supplierId: mockSupplier.id,
        billNumber: 'BILL-002',
        billDate: new Date(),
        dueDate: new Date(),
        grnId: 'invalid_grn',
        lines: [],
      };

      prismaMock.$transaction.mockImplementation(async (callback: any) => {
        const tx = prismaMock as any;
        tx.erpSupplierBill.findUnique = vi.fn().mockResolvedValue(null);
        tx.erpGRN.findUnique = vi.fn().mockResolvedValue(null);
        return callback(tx);
      });

      await expect(supplierBillService.createSupplierBill(createParams)).rejects.toThrow(
        'GRN not found'
      );
    });

    it('should throw error when GRN is not posted', async () => {
      const createParams = {
        organizationId: mockOrganization.id,
        supplierId: mockSupplier.id,
        billNumber: 'BILL-002',
        billDate: new Date(),
        dueDate: new Date(),
        grnId: 'grn_001',
        lines: [],
      };

      const draftGRN = { ...mockGRN, status: 'DRAFT' as const };

      prismaMock.$transaction.mockImplementation(async (callback: any) => {
        const tx = prismaMock as any;
        tx.erpSupplierBill.findUnique = vi.fn().mockResolvedValue(null);
        tx.erpGRN.findUnique = vi.fn().mockResolvedValue({
          ...draftGRN,
          lines: [],
          purchaseOrder: { lines: [] },
        });
        return callback(tx);
      });

      await expect(supplierBillService.createSupplierBill(createParams)).rejects.toThrow(
        'GRN must be posted before creating a bill'
      );
    });

    it('should throw error when bill quantity exceeds GRN quantity', async () => {
      const createParams = {
        organizationId: mockOrganization.id,
        supplierId: mockSupplier.id,
        billNumber: 'BILL-002',
        billDate: new Date(),
        dueDate: new Date(),
        grnId: 'grn_001',
        lines: [
          {
            itemId: mockItem.id,
            quantity: 150, // More than GRN received (100)
            unitPrice: 10,
          },
        ],
      };

      prismaMock.$transaction.mockImplementation(async (callback: any) => {
        const tx = prismaMock as any;
        tx.erpSupplierBill.findUnique = vi.fn().mockResolvedValue(null);
        tx.erpGRN.findUnique = vi.fn().mockResolvedValue({
          ...mockGRN,
          lines: [mockGRNLine],
          purchaseOrder: { lines: [] },
        });
        return callback(tx);
      });

      await expect(supplierBillService.createSupplierBill(createParams)).rejects.toThrow(
        /Bill quantity .* exceeds GRN quantity/
      );
    });

    it('should throw error when price variance exceeds 5%', async () => {
      const createParams = {
        organizationId: mockOrganization.id,
        supplierId: mockSupplier.id,
        billNumber: 'BILL-002',
        billDate: new Date(),
        dueDate: new Date(),
        grnId: 'grn_001',
        lines: [
          {
            itemId: mockItem.id,
            quantity: 100,
            unitPrice: 11, // 10% more than GRN cost (10)
          },
        ],
      };

      prismaMock.$transaction.mockImplementation(async (callback: any) => {
        const tx = prismaMock as any;
        tx.erpSupplierBill.findUnique = vi.fn().mockResolvedValue(null);
        tx.erpGRN.findUnique = vi.fn().mockResolvedValue({
          ...mockGRN,
          lines: [mockGRNLine],
          purchaseOrder: { lines: [] },
        });
        return callback(tx);
      });

      await expect(supplierBillService.createSupplierBill(createParams)).rejects.toThrow(
        /Bill price .* differs significantly from PO price/
      );
    });

    it('should allow price variance within 5%', async () => {
      const createParams = {
        organizationId: mockOrganization.id,
        supplierId: mockSupplier.id,
        billNumber: 'BILL-002',
        billDate: new Date(),
        dueDate: new Date(),
        grnId: 'grn_001',
        lines: [
          {
            itemId: mockItem.id,
            quantity: 100,
            unitPrice: 10.4, // 4% more than GRN cost (10) - within tolerance
          },
        ],
      };

      prismaMock.$transaction.mockImplementation(async (callback: any) => {
        const tx = prismaMock as any;
        tx.erpSupplierBill.findUnique = vi.fn().mockResolvedValue(null);
        tx.erpGRN.findUnique = vi.fn().mockResolvedValue({
          ...mockGRN,
          lines: [mockGRNLine],
          purchaseOrder: { lines: [] },
        });
        tx.erpSupplierBill.create = vi.fn().mockResolvedValue({
          ...mockSupplierBill,
          billNumber: 'BILL-002',
          totalAmount: 1040,
        });
        return callback(tx);
      });

      const result = await supplierBillService.createSupplierBill(createParams);

      expect(result.billNumber).toBe('BILL-002');
      expect(result.totalAmount).toBe(1040);
    });
  });

  describe('recordPayment', () => {
    it('should record partial payment successfully', async () => {
      const partiallyPaidBill = {
        ...mockSupplierBill,
        paidAmount: 500,
        status: 'PARTIAL' as const,
      };

      prismaMock.$transaction.mockImplementation(async (callback: any) => {
        const tx = prismaMock as any;
        tx.erpSupplierBill.findUnique = vi.fn().mockResolvedValue(mockSupplierBill);
        tx.erpSupplierBill.update = vi.fn().mockResolvedValue(partiallyPaidBill);
        return callback(tx);
      });

      const result = await supplierBillService.recordPayment('bill_001', 500);

      expect(result.paidAmount).toBe(500);
      expect(result.status).toBe('PARTIAL');
    });

    it('should mark bill as PAID when fully paid', async () => {
      const paidBill = {
        ...mockSupplierBill,
        paidAmount: 1000,
        status: 'PAID' as const,
      };

      prismaMock.$transaction.mockImplementation(async (callback: any) => {
        const tx = prismaMock as any;
        tx.erpSupplierBill.findUnique = vi.fn().mockResolvedValue(mockSupplierBill);
        tx.erpSupplierBill.update = vi.fn().mockResolvedValue(paidBill);
        return callback(tx);
      });

      const result = await supplierBillService.recordPayment('bill_001', 1000);

      expect(result.paidAmount).toBe(1000);
      expect(result.status).toBe('PAID');
    });

    it('should throw error when payment exceeds bill amount', async () => {
      prismaMock.$transaction.mockImplementation(async (callback: any) => {
        const tx = prismaMock as any;
        tx.erpSupplierBill.findUnique = vi.fn().mockResolvedValue(mockSupplierBill);
        return callback(tx);
      });

      await expect(supplierBillService.recordPayment('bill_001', 1500)).rejects.toThrow(
        'Payment amount exceeds bill total'
      );
    });

    it('should throw error when bill not found', async () => {
      prismaMock.$transaction.mockImplementation(async (callback: any) => {
        const tx = prismaMock as any;
        tx.erpSupplierBill.findUnique = vi.fn().mockResolvedValue(null);
        return callback(tx);
      });

      await expect(supplierBillService.recordPayment('invalid_id', 100)).rejects.toThrow(
        'Bill not found'
      );
    });
  });

  describe('getBillById', () => {
    it('should retrieve bill with all related data', async () => {
      const billWithRelations = {
        ...mockSupplierBill,
        supplier: mockSupplier,
        grn: {
          ...mockGRN,
          lines: [{ ...mockGRNLine, item: mockItem }],
          purchaseOrder: {},
        },
      };

      prismaMock.erpSupplierBill.findUnique.mockResolvedValue(billWithRelations as any);

      const result = await supplierBillService.getBillById('bill_001');

      expect(result).toEqual(billWithRelations);
      expect(prismaMock.erpSupplierBill.findUnique).toHaveBeenCalledWith({
        where: { id: 'bill_001' },
        include: expect.objectContaining({
          supplier: true,
          grn: expect.any(Object),
        }),
      });
    });
  });
});
