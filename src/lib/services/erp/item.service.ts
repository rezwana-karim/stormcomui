/**
 * ItemService - Manages pharmaceutical item master data
 * Handles CRUD operations with pharma-specific validation
 * 
 * @module ItemService
 */

import { ErpBaseService } from './erp-base.service';
import type { 
  ErpItem,
  ErpItemStatus,
  Prisma
} from '@prisma/client';

/**
 * Parameters for creating an item
 */
export interface CreateItemParams {
  organizationId: string;
  storeId?: string;
  sku: string;
  name: string;
  genericName?: string;
  brandName?: string;
  description?: string;
  dosageForm?: string;
  strength?: string;
  packSize?: number;
  uom?: string;
  storageCondition?: string;
  isControlledSubstance?: boolean;
  scheduleClass?: string;
  requiresPrescription?: boolean;
  shelfLifeDays?: number;
  minShelfLifeDays?: number;
  barcodes?: string[];
  standardCost?: number;
  status?: ErpItemStatus;
}

/**
 * Parameters for updating an item
 */
export interface UpdateItemParams {
  name?: string;
  genericName?: string;
  brandName?: string;
  description?: string;
  dosageForm?: string;
  strength?: string;
  packSize?: number;
  uom?: string;
  storageCondition?: string;
  isControlledSubstance?: boolean;
  scheduleClass?: string;
  requiresPrescription?: boolean;
  shelfLifeDays?: number;
  minShelfLifeDays?: number;
  barcodes?: string[];
  standardCost?: number;
  status?: ErpItemStatus;
}

/**
 * Parameters for querying items
 */
export interface QueryItemsParams {
  organizationId: string;
  storeId?: string;
  status?: ErpItemStatus;
  isControlledSubstance?: boolean;
  requiresPrescription?: boolean;
  search?: string;
  page?: number;
  perPage?: number;
}

/**
 * ItemService manages pharmaceutical item master data
 */
export class ItemService extends ErpBaseService {
  private static instance: ItemService;

  private constructor() {
    super('ItemService');
  }

  /**
   * Get singleton instance
   */
  static getInstance(): ItemService {
    if (!ItemService.instance) {
      ItemService.instance = new ItemService();
    }
    return ItemService.instance;
  }

  /**
   * Create a new pharmaceutical item
   * 
   * @param params - Item creation parameters
   * @returns Created item
   * 
   * @example
   * ```typescript
   * const item = await itemService.createItem({
   *   organizationId: 'org_123',
   *   sku: 'MED-001',
   *   name: 'Paracetamol 500mg',
   *   genericName: 'Paracetamol',
   *   dosageForm: 'Tablet',
   *   strength: '500mg',
   *   requiresPrescription: false,
   *   standardCost: 0.25
   * });
   * ```
   */
  async createItem(params: CreateItemParams): Promise<ErpItem> {
    return this.executeWithErrorHandling('createItem', async () => {
      // Validate controlled substance requirements
      if (params.isControlledSubstance && !params.scheduleClass) {
        throw new Error('Schedule class is required for controlled substances');
      }

      // Validate shelf life constraints
      if (params.minShelfLifeDays && params.shelfLifeDays) {
        if (params.minShelfLifeDays > params.shelfLifeDays) {
          throw new Error('Minimum shelf life cannot exceed total shelf life');
        }
      }

      // Check for duplicate SKU
      const existing = await this.prisma.erpItem.findUnique({
        where: {
          organizationId_sku: {
            organizationId: params.organizationId,
            sku: params.sku,
          },
        },
      });

      if (existing) {
        throw new Error(`Item with SKU ${params.sku} already exists`);
      }

      const item = await this.prisma.erpItem.create({
        data: {
          organizationId: params.organizationId,
          storeId: params.storeId || null,
          sku: params.sku,
          name: params.name,
          genericName: params.genericName || null,
          brandName: params.brandName || null,
          description: params.description || null,
          dosageForm: params.dosageForm || null,
          strength: params.strength || null,
          packSize: params.packSize || null,
          uom: params.uom || 'EA',
          storageCondition: params.storageCondition || null,
          isControlledSubstance: params.isControlledSubstance || false,
          scheduleClass: params.scheduleClass || null,
          requiresPrescription: params.requiresPrescription || false,
          shelfLifeDays: params.shelfLifeDays || null,
          minShelfLifeDays: params.minShelfLifeDays || null,
          barcodes: params.barcodes ? JSON.stringify(params.barcodes) : null,
          standardCost: params.standardCost || null,
          status: params.status || 'ACTIVE',
        },
      });

      this.logger.info('Item created', { itemId: item.id, sku: item.sku });

      return item;
    });
  }

  /**
   * Update an existing item
   * 
   * @param id - Item ID
   * @param params - Update parameters
   * @returns Updated item
   */
  async updateItem(id: string, params: UpdateItemParams): Promise<ErpItem> {
    return this.executeWithErrorHandling('updateItem', async () => {
      const item = await this.prisma.erpItem.findUnique({ where: { id } });
      
      if (!item) {
        throw new Error('Item not found');
      }

      // Validate controlled substance requirements
      const isControlled = params.isControlledSubstance ?? item.isControlledSubstance;
      const scheduleClass = params.scheduleClass ?? item.scheduleClass;
      
      if (isControlled && !scheduleClass) {
        throw new Error('Schedule class is required for controlled substances');
      }

      // Validate shelf life constraints
      const minShelfLife = params.minShelfLifeDays ?? item.minShelfLifeDays;
      const shelfLife = params.shelfLifeDays ?? item.shelfLifeDays;
      
      if (minShelfLife && shelfLife && minShelfLife > shelfLife) {
        throw new Error('Minimum shelf life cannot exceed total shelf life');
      }

      const updated = await this.prisma.erpItem.update({
        where: { id },
        data: {
          ...(params.name !== undefined && { name: params.name }),
          ...(params.genericName !== undefined && { genericName: params.genericName }),
          ...(params.brandName !== undefined && { brandName: params.brandName }),
          ...(params.description !== undefined && { description: params.description }),
          ...(params.dosageForm !== undefined && { dosageForm: params.dosageForm }),
          ...(params.strength !== undefined && { strength: params.strength }),
          ...(params.packSize !== undefined && { packSize: params.packSize }),
          ...(params.uom !== undefined && { uom: params.uom }),
          ...(params.storageCondition !== undefined && { storageCondition: params.storageCondition }),
          ...(params.isControlledSubstance !== undefined && { isControlledSubstance: params.isControlledSubstance }),
          ...(params.scheduleClass !== undefined && { scheduleClass: params.scheduleClass }),
          ...(params.requiresPrescription !== undefined && { requiresPrescription: params.requiresPrescription }),
          ...(params.shelfLifeDays !== undefined && { shelfLifeDays: params.shelfLifeDays }),
          ...(params.minShelfLifeDays !== undefined && { minShelfLifeDays: params.minShelfLifeDays }),
          ...(params.barcodes !== undefined && { barcodes: JSON.stringify(params.barcodes) }),
          ...(params.standardCost !== undefined && { standardCost: params.standardCost }),
          ...(params.status !== undefined && { status: params.status }),
        },
      });

      this.logger.info('Item updated', { itemId: id });

      return updated;
    });
  }

  /**
   * Get item by ID
   * 
   * @param id - Item ID
   * @returns Item with related data
   */
  async getItemById(id: string): Promise<ErpItem | null> {
    return this.executeWithErrorHandling('getItemById', async () => {
      return this.prisma.erpItem.findUnique({
        where: { id },
        include: {
          lots: {
            where: { status: 'RELEASED' },
            orderBy: { expiryDate: 'asc' },
            take: 10,
          },
          stockBalances: {
            include: {
              warehouse: true,
              location: true,
            },
          },
        },
      });
    });
  }

  /**
   * Get item by SKU
   * 
   * @param organizationId - Organization ID
   * @param sku - Item SKU
   * @returns Item or null
   */
  async getItemBySKU(organizationId: string, sku: string): Promise<ErpItem | null> {
    return this.executeWithErrorHandling('getItemBySKU', async () => {
      return this.prisma.erpItem.findUnique({
        where: {
          organizationId_sku: {
            organizationId,
            sku,
          },
        },
      });
    });
  }

  /**
   * Query items with filters
   * 
   * @param params - Query parameters
   * @returns Paginated items
   */
  async queryItems(params: QueryItemsParams) {
    return this.executeWithErrorHandling('queryItems', async () => {
      const {
        organizationId,
        storeId,
        status,
        isControlledSubstance,
        requiresPrescription,
        search,
        page = 1,
        perPage = 50,
      } = params;

      const { page: validPage, perPage: validPerPage } = this.validatePagination(page, perPage);

      const where: Prisma.ErpItemWhereInput = {
        organizationId,
        ...(storeId !== undefined && { storeId }),
        ...(status && { status }),
        ...(isControlledSubstance !== undefined && { isControlledSubstance }),
        ...(requiresPrescription !== undefined && { requiresPrescription }),
        ...(search && {
          OR: [
            { sku: { contains: search, mode: 'insensitive' } },
            { name: { contains: search, mode: 'insensitive' } },
            { genericName: { contains: search, mode: 'insensitive' } },
            { brandName: { contains: search, mode: 'insensitive' } },
          ],
        }),
      };

      const [total, data] = await Promise.all([
        this.prisma.erpItem.count({ where }),
        this.prisma.erpItem.findMany({
          where,
          orderBy: { name: 'asc' },
          skip: (validPage - 1) * validPerPage,
          take: validPerPage,
        }),
      ]);

      return this.createPaginatedResult(data, validPage, validPerPage, total);
    });
  }

  /**
   * Delete an item (soft delete by setting status to DISCONTINUED)
   * 
   * @param id - Item ID
   * @returns Updated item
   */
  async deleteItem(id: string): Promise<ErpItem> {
    return this.executeWithErrorHandling('deleteItem', async () => {
      const item = await this.prisma.erpItem.findUnique({ where: { id } });
      
      if (!item) {
        throw new Error('Item not found');
      }

      // Check if item has active lots
      const activeLots = await this.prisma.erpLot.count({
        where: {
          itemId: id,
          status: 'RELEASED',
        },
      });

      if (activeLots > 0) {
        throw new Error('Cannot delete item with active lots. Set status to DISCONTINUED instead.');
      }

      const updated = await this.prisma.erpItem.update({
        where: { id },
        data: { status: 'DISCONTINUED' },
      });

      this.logger.info('Item discontinued', { itemId: id });

      return updated;
    });
  }

  /**
   * Alias for queryItems - for API compatibility
   */
  async listItems(params: QueryItemsParams) {
    return this.queryItems(params);
  }

  /**
   * Alias for deleteItem - for API compatibility
   */
  async discontinueItem(id: string): Promise<ErpItem> {
    return this.deleteItem(id);
  }
}
