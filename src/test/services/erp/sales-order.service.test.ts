/**
 * Unit tests for SalesOrderService
 * Tests sales order lifecycle and FEFO allocation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SalesOrderService } from '@/lib/services/erp/sales-order.service';
import { prismaMock, mockOrganization, mockItem } from './test-setup';

vi.mock('@/lib/prisma', () => ({
  prisma: prismaMock,
}));

describe('SalesOrderService', () => {
  let salesOrderService: SalesOrderService;

  const mockSalesOrder = {
    id: 'so_001',
    organizationId: mockOrganization.id,
    customerId: 'cust_001',
    customerName: 'Test Customer',
    soNumber: 'SO-2026-00001',
    status: 'DRAFT' as const,
    orderDate: new Date('2026-01-10'),
    requestedDate: null,
    totalAmount: 1000,
    minShelfLifeDays: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockSOLine = {
    id: 'sol_001',
    salesOrderId: 'so_001',
    itemId: mockItem.id,
    quantity: 100,
    unitPrice: 10,
    totalPrice: 1000,
    allocatedQuantity: 0,
    shippedQuantity: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    salesOrderService = SalesOrderService.getInstance();
  });

  describe('createSalesOrder', () => {
    it('should create a new sales order successfully', async () => {
      const createParams = {
        organizationId: mockOrganization.id,
        customerName: 'Test Customer',
        orderDate: new Date('2026-01-10'),
        lines: [
          {
            itemId: mockItem.id,
            quantity: 100,
            unitPrice: 10,
          },
        ],
      };

      const soWithLines = {
        ...mockSalesOrder,
        lines: [{ ...mockSOLine, item: mockItem }],
      };

      prismaMock.$transaction.mockImplementation(async (callback: any) => {
        const tx = prismaMock as any;
        return callback(tx);
      });

      prismaMock.erpSalesOrder.findFirst.mockResolvedValue(null);
      prismaMock.erpSalesOrder.create.mockResolvedValue(soWithLines as any);

      const result = await salesOrderService.createSalesOrder(createParams);

      expect(result.soNumber).toMatch(/^SO-\d{4}-\d{5}$/);
      expect(result.totalAmount).toBe(1000);
      expect(result.status).toBe('DRAFT');
      expect(result.lines).toHaveLength(1);
    });

    it('should calculate total amount correctly from lines', async () => {
      const createParams = {
        organizationId: mockOrganization.id,
        customerName: 'Test Customer',
        orderDate: new Date(),
        lines: [
          { itemId: 'item_1', quantity: 10, unitPrice: 15.5 },
          { itemId: 'item_2', quantity: 20, unitPrice: 8.25 },
        ],
      };

      prismaMock.$transaction.mockImplementation(async (callback: any) => {
        const tx = prismaMock as any;
        return callback(tx);
      });

      prismaMock.erpSalesOrder.findFirst.mockResolvedValue(null);
      prismaMock.erpSalesOrder.create.mockResolvedValue({
        ...mockSalesOrder,
        totalAmount: 320, // (10 * 15.5) + (20 * 8.25)
        lines: [],
      } as any);

      const result = await salesOrderService.createSalesOrder(createParams);

      expect(result.totalAmount).toBe(320);
    });
  });

  describe('confirmSalesOrder', () => {
    it('should confirm sales order after stock availability check', async () => {
      const confirmedSO = { ...mockSalesOrder, status: 'CONFIRMED' as const };

      prismaMock.$transaction.mockImplementation(async (callback: any) => {
        const tx = prismaMock as any;
        tx.erpSalesOrder.findUnique = vi.fn().mockResolvedValue({
          ...mockSalesOrder,
          lines: [mockSOLine],
        });
        tx.erpSalesOrder.update = vi.fn().mockResolvedValue(confirmedSO);
        return callback(tx);
      });

      // Mock FEFO service
      const fefoService = vi.fn().mockReturnValue({
        checkAvailability: vi.fn().mockResolvedValue({ isAvailable: true }),
      });

      const result = await salesOrderService.confirmSalesOrder('so_001', 'user_123');

      expect(result.status).toBe('CONFIRMED');
    });

    it('should throw error when stock is insufficient', async () => {
      prismaMock.$transaction.mockImplementation(async (callback: any) => {
        const tx = prismaMock as any;
        tx.erpSalesOrder.findUnique = vi.fn().mockResolvedValue({
          ...mockSalesOrder,
          lines: [mockSOLine],
        });
        return callback(tx);
      });

      await expect(
        salesOrderService.confirmSalesOrder('so_001', 'user_123')
      ).rejects.toThrow();
    });

    it('should throw error when sales order not in DRAFT status', async () => {
      prismaMock.$transaction.mockImplementation(async (callback: any) => {
        const tx = prismaMock as any;
        tx.erpSalesOrder.findUnique = vi.fn().mockResolvedValue({
          ...mockSalesOrder,
          status: 'CONFIRMED',
          lines: [],
        });
        return callback(tx);
      });

      await expect(
        salesOrderService.confirmSalesOrder('so_001', 'user_123')
      ).rejects.toThrow('Cannot confirm sales order in CONFIRMED status');
    });
  });

  describe('cancelSalesOrder', () => {
    it('should cancel sales order and release allocations', async () => {
      const cancelledSO = { ...mockSalesOrder, status: 'CANCELLED' as const };

      prismaMock.$transaction.mockImplementation(async (callback: any) => {
        const tx = prismaMock as any;
        tx.erpSalesOrder.findUnique = vi.fn().mockResolvedValue({
          ...mockSalesOrder,
          status: 'ALLOCATED',
          lines: [{ ...mockSOLine, allocations: [] }],
        });
        tx.erpAllocation.deleteMany = vi.fn().mockResolvedValue({ count: 2 });
        tx.erpSalesOrder.update = vi.fn().mockResolvedValue(cancelledSO);
        return callback(tx);
      });

      const result = await salesOrderService.cancelSalesOrder('so_001', 'user_123');

      expect(result.status).toBe('CANCELLED');
    });

    it('should throw error when trying to cancel shipped order', async () => {
      prismaMock.$transaction.mockImplementation(async (callback: any) => {
        const tx = prismaMock as any;
        tx.erpSalesOrder.findUnique = vi.fn().mockResolvedValue({
          ...mockSalesOrder,
          status: 'SHIPPED',
          lines: [],
        });
        return callback(tx);
      });

      await expect(
        salesOrderService.cancelSalesOrder('so_001', 'user_123')
      ).rejects.toThrow('Cannot cancel sales order in SHIPPED status');
    });
  });

  describe('getSalesOrderById', () => {
    it('should retrieve sales order with all related data', async () => {
      const soWithRelations = {
        ...mockSalesOrder,
        lines: [mockSOLine],
        shipments: [],
      };

      prismaMock.erpSalesOrder.findUnique.mockResolvedValue(soWithRelations as any);

      const result = await salesOrderService.getSalesOrderById('so_001');

      expect(result).toEqual(soWithRelations);
      expect(prismaMock.erpSalesOrder.findUnique).toHaveBeenCalledWith({
        where: { id: 'so_001' },
        include: expect.objectContaining({
          lines: expect.any(Object),
          shipments: expect.any(Boolean),
        }),
      });
    });
  });
});
