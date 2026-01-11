/**
 * SupplierService - Manages supplier master data
 * Handles supplier approval workflow and lifecycle
 * 
 * @module SupplierService
 */

import { ErpBaseService } from './erp-base.service';
import { ApprovalService } from './approval.service';
import type { 
  ErpSupplier,
  ErpSupplierStatus,
  Prisma
} from '@prisma/client';

/**
 * Parameters for creating a supplier
 */
export interface CreateSupplierParams {
  organizationId: string;
  code: string;
  name: string;
  leadTimeDays?: number;
  paymentTermsDays?: number;
  taxId?: string;
  contactInfo?: {
    email?: string;
    phone?: string;
    address?: string;
    contactPerson?: string;
  };
}

/**
 * Parameters for updating a supplier
 */
export interface UpdateSupplierParams {
  name?: string;
  leadTimeDays?: number;
  paymentTermsDays?: number;
  taxId?: string;
  contactInfo?: {
    email?: string;
    phone?: string;
    address?: string;
    contactPerson?: string;
  };
  isActive?: boolean;
}

/**
 * Parameters for querying suppliers
 */
export interface QuerySuppliersParams {
  organizationId: string;
  approvalStatus?: ErpSupplierStatus;
  isActive?: boolean;
  search?: string;
  page?: number;
  perPage?: number;
}

/**
 * SupplierService manages supplier master data
 */
export class SupplierService extends ErpBaseService {
  private static instance: SupplierService;
  private approvalService: ApprovalService;

  private constructor() {
    super('SupplierService');
    this.approvalService = ApprovalService.getInstance();
  }

  /**
   * Get singleton instance
   */
  static getInstance(): SupplierService {
    if (!SupplierService.instance) {
      SupplierService.instance = new SupplierService();
    }
    return SupplierService.instance;
  }

  /**
   * Create a new supplier
   * 
   * @param params - Supplier creation parameters
   * @returns Created supplier
   */
  async createSupplier(params: CreateSupplierParams): Promise<ErpSupplier> {
    return this.executeWithErrorHandling('createSupplier', async () => {
      // Check for duplicate code
      const existing = await this.prisma.erpSupplier.findUnique({
        where: {
          organizationId_code: {
            organizationId: params.organizationId,
            code: params.code,
          },
        },
      });

      if (existing) {
        throw new Error(`Supplier with code ${params.code} already exists`);
      }

      const supplier = await this.prisma.erpSupplier.create({
        data: {
          organizationId: params.organizationId,
          code: params.code,
          name: params.name,
          approvalStatus: 'PENDING',
          leadTimeDays: params.leadTimeDays || 7,
          paymentTermsDays: params.paymentTermsDays || 30,
          taxId: params.taxId || null,
          contactInfo: params.contactInfo ? JSON.stringify(params.contactInfo) : null,
          isActive: true,
        },
      });

      this.logger.info('Supplier created', { supplierId: supplier.id, code: supplier.code });

      return supplier;
    });
  }

  /**
   * Approve a supplier
   * 
   * @param id - Supplier ID
   * @param userId - Approver user ID
   * @returns Approved supplier
   */
  async approveSupplier(id: string, userId: string): Promise<ErpSupplier> {
    return this.executeWithErrorHandling('approveSupplier', async () => {
      const supplier = await this.prisma.erpSupplier.findUnique({ where: { id } });

      if (!supplier) {
        throw new Error('Supplier not found');
      }

      if (supplier.approvalStatus === 'APPROVED') {
        throw new Error('Supplier is already approved');
      }

      const updated = await this.prisma.erpSupplier.update({
        where: { id },
        data: {
          approvalStatus: 'APPROVED',
          isActive: true,
        },
      });

      this.logger.info('Supplier approved', { supplierId: id, userId });

      return updated;
    });
  }

  /**
   * Suspend a supplier
   * 
   * @param id - Supplier ID
   * @param userId - User suspending the supplier
   * @returns Suspended supplier
   */
  async suspendSupplier(id: string, userId: string): Promise<ErpSupplier> {
    return this.executeWithErrorHandling('suspendSupplier', async () => {
      const supplier = await this.prisma.erpSupplier.findUnique({ where: { id } });

      if (!supplier) {
        throw new Error('Supplier not found');
      }

      const updated = await this.prisma.erpSupplier.update({
        where: { id },
        data: {
          approvalStatus: 'SUSPENDED',
          isActive: false,
        },
      });

      this.logger.info('Supplier suspended', { supplierId: id, userId });

      return updated;
    });
  }

  /**
   * Update a supplier
   * 
   * @param id - Supplier ID
   * @param params - Update parameters
   * @returns Updated supplier
   */
  async updateSupplier(id: string, params: UpdateSupplierParams): Promise<ErpSupplier> {
    return this.executeWithErrorHandling('updateSupplier', async () => {
      const supplier = await this.prisma.erpSupplier.findUnique({ where: { id } });

      if (!supplier) {
        throw new Error('Supplier not found');
      }

      const updated = await this.prisma.erpSupplier.update({
        where: { id },
        data: {
          ...(params.name !== undefined && { name: params.name }),
          ...(params.leadTimeDays !== undefined && { leadTimeDays: params.leadTimeDays }),
          ...(params.paymentTermsDays !== undefined && { paymentTermsDays: params.paymentTermsDays }),
          ...(params.taxId !== undefined && { taxId: params.taxId }),
          ...(params.contactInfo !== undefined && { contactInfo: JSON.stringify(params.contactInfo) }),
          ...(params.isActive !== undefined && { isActive: params.isActive }),
        },
      });

      this.logger.info('Supplier updated', { supplierId: id });

      return updated;
    });
  }

  /**
   * Get supplier by ID
   * 
   * @param id - Supplier ID
   * @returns Supplier with related data
   */
  async getSupplierById(id: string) {
    return this.executeWithErrorHandling('getSupplierById', async () => {
      return this.prisma.erpSupplier.findUnique({
        where: { id },
        include: {
          purchaseOrders: {
            orderBy: { orderDate: 'desc' },
            take: 10,
          },
          lots: {
            orderBy: { createdAt: 'desc' },
            take: 10,
          },
        },
      });
    });
  }

  /**
   * Query suppliers with filters
   * 
   * @param params - Query parameters
   * @returns Paginated suppliers
   */
  async querySuppliers(params: QuerySuppliersParams) {
    return this.executeWithErrorHandling('querySuppliers', async () => {
      const {
        organizationId,
        approvalStatus,
        isActive,
        search,
        page = 1,
        perPage = 50,
      } = params;

      const { page: validPage, perPage: validPerPage } = this.validatePagination(page, perPage);

      const where: Prisma.ErpSupplierWhereInput = {
        organizationId,
        ...(approvalStatus && { approvalStatus }),
        ...(isActive !== undefined && { isActive }),
        ...(search && {
          OR: [
            { code: { contains: search, mode: 'insensitive' } },
            { name: { contains: search, mode: 'insensitive' } },
          ],
        }),
      };

      const [total, data] = await Promise.all([
        this.prisma.erpSupplier.count({ where }),
        this.prisma.erpSupplier.findMany({
          where,
          orderBy: { name: 'asc' },
          skip: (validPage - 1) * validPerPage,
          take: validPerPage,
        }),
      ]);

      return this.createPaginatedResult(data, validPage, validPerPage, total);
    });
  }
}
