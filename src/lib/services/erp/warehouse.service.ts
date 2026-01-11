/**
 * WarehouseService - Manages warehouses and locations
 * Handles warehouse and location lifecycle and hierarchy
 * 
 * @module WarehouseService
 */

import { ErpBaseService } from './erp-base.service';
import type { 
  ErpWarehouse,
  ErpLocation,
  Prisma
} from '@prisma/client';

export interface CreateWarehouseParams {
  organizationId: string;
  code: string;
  name: string;
  address?: string;
}

export interface CreateLocationParams {
  warehouseId: string;
  code: string;
  zone?: string;
  aisle?: string;
  bin?: string;
  storageCondition?: string;
  isRestricted?: boolean;
  capacity?: number;
}

export class WarehouseService extends ErpBaseService {
  private static instance: WarehouseService;

  private constructor() {
    super('WarehouseService');
  }

  static getInstance(): WarehouseService {
    if (!WarehouseService.instance) {
      WarehouseService.instance = new WarehouseService();
    }
    return WarehouseService.instance;
  }

  async createWarehouse(params: CreateWarehouseParams): Promise<ErpWarehouse> {
    return this.executeWithErrorHandling('createWarehouse', async () => {
      const existing = await this.prisma.erpWarehouse.findUnique({
        where: {
          organizationId_code: {
            organizationId: params.organizationId,
            code: params.code,
          },
        },
      });

      if (existing) {
        throw new Error(`Warehouse with code ${params.code} already exists`);
      }

      const warehouse = await this.prisma.erpWarehouse.create({
        data: {
          organizationId: params.organizationId,
          code: params.code,
          name: params.name,
          address: params.address || null,
          isActive: true,
        },
      });

      this.logger.info('Warehouse created', { warehouseId: warehouse.id });
      return warehouse;
    });
  }

  async createLocation(params: CreateLocationParams): Promise<ErpLocation> {
    return this.executeWithErrorHandling('createLocation', async () => {
      const existing = await this.prisma.erpLocation.findUnique({
        where: {
          warehouseId_code: {
            warehouseId: params.warehouseId,
            code: params.code,
          },
        },
      });

      if (existing) {
        throw new Error(`Location with code ${params.code} already exists in this warehouse`);
      }

      const location = await this.prisma.erpLocation.create({
        data: {
          warehouseId: params.warehouseId,
          code: params.code,
          zone: params.zone || null,
          aisle: params.aisle || null,
          bin: params.bin || null,
          storageCondition: params.storageCondition || null,
          isRestricted: params.isRestricted || false,
          capacity: params.capacity || null,
        },
      });

      this.logger.info('Location created', { locationId: location.id });
      return location;
    });
  }

  async getWarehouseById(id: string) {
    return this.executeWithErrorHandling('getWarehouseById', async () => {
      return this.prisma.erpWarehouse.findUnique({
        where: { id },
        include: {
          locations: {
            orderBy: { code: 'asc' },
          },
        },
      });
    });
  }

  async queryWarehouses(organizationId: string, isActive?: boolean) {
    return this.executeWithErrorHandling('queryWarehouses', async () => {
      const where: Prisma.ErpWarehouseWhereInput = {
        organizationId,
        ...(isActive !== undefined && { isActive }),
      };

      const warehouses = await this.prisma.erpWarehouse.findMany({
        where,
        include: {
          locations: true,
        },
        orderBy: { name: 'asc' },
      });

      return warehouses;
    });
  }

  async queryLocations(warehouseId: string) {
    return this.executeWithErrorHandling('queryLocations', async () => {
      return this.prisma.erpLocation.findMany({
        where: { warehouseId },
        orderBy: { code: 'asc' },
      });
    });
  }
}
