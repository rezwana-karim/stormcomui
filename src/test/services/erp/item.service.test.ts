/**
 * Unit tests for ItemService
 * Tests pharmaceutical item management operations
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ItemService } from '@/lib/services/erp/item.service';
import { prismaMock, mockItem, mockOrganization } from './test-setup';

// Mock prisma
vi.mock('@/lib/prisma', () => ({
  prisma: prismaMock,
}));

describe('ItemService', () => {
  let itemService: ItemService;

  beforeEach(() => {
    itemService = ItemService.getInstance();
  });

  describe('createItem', () => {
    it('should create a new pharmaceutical item successfully', async () => {
      const createParams = {
        organizationId: mockOrganization.id,
        sku: 'MED-001',
        name: 'Paracetamol 500mg',
        genericName: 'Paracetamol',
        dosageForm: 'Tablet',
        strength: '500mg',
        requiresPrescription: false,
        standardCost: 0.25,
      };

      prismaMock.erpItem.findUnique.mockResolvedValue(null);
      prismaMock.erpItem.create.mockResolvedValue(mockItem);

      const result = await itemService.createItem(createParams);

      expect(result).toEqual(mockItem);
      expect(prismaMock.erpItem.findUnique).toHaveBeenCalledWith({
        where: {
          organizationId_sku: {
            organizationId: mockOrganization.id,
            sku: 'MED-001',
          },
        },
      });
      expect(prismaMock.erpItem.create).toHaveBeenCalled();
    });

    it('should throw error for duplicate SKU', async () => {
      prismaMock.erpItem.findUnique.mockResolvedValue(mockItem);

      await expect(
        itemService.createItem({
          organizationId: mockOrganization.id,
          sku: 'MED-001',
          name: 'Test Item',
        })
      ).rejects.toThrow('Item with SKU MED-001 already exists');
    });

    it('should throw error for controlled substance without schedule class', async () => {
      prismaMock.erpItem.findUnique.mockResolvedValue(null);

      await expect(
        itemService.createItem({
          organizationId: mockOrganization.id,
          sku: 'CTRL-001',
          name: 'Controlled Drug',
          isControlledSubstance: true,
          // scheduleClass missing
        })
      ).rejects.toThrow('Schedule class is required for controlled substances');
    });

    it('should throw error when minimum shelf life exceeds total shelf life', async () => {
      prismaMock.erpItem.findUnique.mockResolvedValue(null);

      await expect(
        itemService.createItem({
          organizationId: mockOrganization.id,
          sku: 'MED-002',
          name: 'Test Item',
          shelfLifeDays: 365,
          minShelfLifeDays: 400, // Greater than shelf life
        })
      ).rejects.toThrow('Minimum shelf life cannot exceed total shelf life');
    });
  });

  describe('updateItem', () => {
    it('should update an existing item successfully', async () => {
      const updatedItem = { ...mockItem, name: 'Updated Name' };

      prismaMock.erpItem.findUnique.mockResolvedValue(mockItem);
      prismaMock.erpItem.update.mockResolvedValue(updatedItem);

      const result = await itemService.updateItem(mockItem.id, {
        name: 'Updated Name',
      });

      expect(result.name).toBe('Updated Name');
      expect(prismaMock.erpItem.update).toHaveBeenCalled();
    });

    it('should throw error when item not found', async () => {
      prismaMock.erpItem.findUnique.mockResolvedValue(null);

      await expect(
        itemService.updateItem('invalid_id', { name: 'Test' })
      ).rejects.toThrow('Item not found');
    });
  });

  describe('getItemById', () => {
    it('should retrieve item with related data', async () => {
      const itemWithRelations = {
        ...mockItem,
        lots: [],
        stockBalances: [],
      };

      prismaMock.erpItem.findUnique.mockResolvedValue(itemWithRelations);

      const result = await itemService.getItemById(mockItem.id);

      expect(result).toEqual(itemWithRelations);
      expect(prismaMock.erpItem.findUnique).toHaveBeenCalledWith({
        where: { id: mockItem.id },
        include: expect.objectContaining({
          lots: expect.any(Object),
          stockBalances: expect.any(Object),
        }),
      });
    });
  });

  describe('getItemBySKU', () => {
    it('should retrieve item by SKU', async () => {
      prismaMock.erpItem.findUnique.mockResolvedValue(mockItem);

      const result = await itemService.getItemBySKU(mockOrganization.id, 'MED-001');

      expect(result).toEqual(mockItem);
      expect(prismaMock.erpItem.findUnique).toHaveBeenCalledWith({
        where: {
          organizationId_sku: {
            organizationId: mockOrganization.id,
            sku: 'MED-001',
          },
        },
      });
    });
  });

  describe('queryItems', () => {
    it('should query items with filters and pagination', async () => {
      const items = [mockItem];

      prismaMock.erpItem.count.mockResolvedValue(1);
      prismaMock.erpItem.findMany.mockResolvedValue(items);

      const result = await itemService.queryItems({
        organizationId: mockOrganization.id,
        status: 'ACTIVE',
        page: 1,
        perPage: 10,
      });

      expect(result.data).toEqual(items);
      expect(result.total).toBe(1);
      expect(result.page).toBe(1);
      expect(result.perPage).toBe(10);
    });

    it('should support search across multiple fields', async () => {
      prismaMock.erpItem.count.mockResolvedValue(1);
      prismaMock.erpItem.findMany.mockResolvedValue([mockItem]);

      await itemService.queryItems({
        organizationId: mockOrganization.id,
        search: 'Para',
      });

      expect(prismaMock.erpItem.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.arrayContaining([
              expect.objectContaining({ sku: expect.any(Object) }),
              expect.objectContaining({ name: expect.any(Object) }),
              expect.objectContaining({ genericName: expect.any(Object) }),
              expect.objectContaining({ brandName: expect.any(Object) }),
            ]),
          }),
        })
      );
    });
  });

  describe('deleteItem', () => {
    it('should discontinue item with no active lots', async () => {
      const discontinuedItem = { ...mockItem, status: 'DISCONTINUED' as const };

      prismaMock.erpItem.findUnique.mockResolvedValue(mockItem);
      prismaMock.erpLot.count.mockResolvedValue(0);
      prismaMock.erpItem.update.mockResolvedValue(discontinuedItem);

      const result = await itemService.deleteItem(mockItem.id);

      expect(result.status).toBe('DISCONTINUED');
      expect(prismaMock.erpItem.update).toHaveBeenCalledWith({
        where: { id: mockItem.id },
        data: { status: 'DISCONTINUED' },
      });
    });

    it('should throw error when item has active lots', async () => {
      prismaMock.erpItem.findUnique.mockResolvedValue(mockItem);
      prismaMock.erpLot.count.mockResolvedValue(5); // Has active lots

      await expect(itemService.deleteItem(mockItem.id)).rejects.toThrow(
        'Cannot delete item with active lots'
      );
    });

    it('should throw error when item not found', async () => {
      prismaMock.erpItem.findUnique.mockResolvedValue(null);

      await expect(itemService.deleteItem('invalid_id')).rejects.toThrow('Item not found');
    });
  });
});
