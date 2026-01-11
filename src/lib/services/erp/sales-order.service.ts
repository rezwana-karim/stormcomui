/**
 * SalesOrderService - Manages sales orders with FEFO allocation
 * Handles order lifecycle and stock allocation
 * 
 * @module SalesOrderService
 */

import { ErpBaseService } from './erp-base.service';
import { FEFOAllocationService } from './fefo-allocation.service';
import type { 
  ErpSalesOrder,
  ErpSalesOrderLine,
  ErpSalesOrderStatus,
  Prisma
} from '@prisma/client';

export interface CreateSalesOrderParams {
  organizationId: string;
  customerId?: string;
  customerName: string;
  orderDate: Date;
  requestedDate?: Date;
  minShelfLifeDays?: number;
  lines: Array<{
    itemId: string;
    quantity: number;
    unitPrice: number;
  }>;
}

export interface QuerySalesOrdersParams {
  organizationId: string;
  status?: ErpSalesOrderStatus;
  customerId?: string;
  startDate?: Date;
  endDate?: Date;
  search?: string;
  page?: number;
  perPage?: number;
}

export class SalesOrderService extends ErpBaseService {
  private static instance: SalesOrderService;
  private fefoService: FEFOAllocationService;

  private constructor() {
    super('SalesOrderService');
    this.fefoService = FEFOAllocationService.getInstance();
  }

  static getInstance(): SalesOrderService {
    if (!SalesOrderService.instance) {
      SalesOrderService.instance = new SalesOrderService();
    }
    return SalesOrderService.instance;
  }

  async createSalesOrder(params: CreateSalesOrderParams): Promise<ErpSalesOrder & { lines: ErpSalesOrderLine[] }> {
    return this.executeWithTransaction(
      'createSalesOrder',
      async (tx) => {
        const { organizationId, customerId, customerName, orderDate, requestedDate, minShelfLifeDays, lines } = params;

        // Generate SO number
        const soNumber = await this.generateSONumber(tx, organizationId);

        // Calculate total
        const totalAmount = lines.reduce((sum, line) => sum + (line.quantity * line.unitPrice), 0);

        // Create sales order
        const so = await tx.erpSalesOrder.create({
          data: {
            organizationId,
            customerId: customerId || null,
            customerName,
            soNumber,
            status: 'DRAFT',
            orderDate,
            requestedDate: requestedDate || null,
            totalAmount,
            minShelfLifeDays: minShelfLifeDays || null,
            lines: {
              create: lines.map(line => ({
                itemId: line.itemId,
                quantity: line.quantity,
                unitPrice: line.unitPrice,
                totalPrice: line.quantity * line.unitPrice,
                allocatedQuantity: 0,
                shippedQuantity: 0,
              })),
            },
          },
          include: {
            lines: { include: { item: true } },
          },
        });

        this.logger.info('Sales order created', { soId: so.id, soNumber });
        return so;
      },
      { isolationLevel: 'RepeatableRead' }
    );
  }

  async confirmSalesOrder(id: string, userId: string): Promise<ErpSalesOrder> {
    return this.executeWithTransaction(
      'confirmSalesOrder',
      async (tx) => {
        const so = await tx.erpSalesOrder.findUnique({
          where: { id },
          include: { lines: true },
        });

        if (!so) {
          throw new Error('Sales order not found');
        }

        if (so.status !== 'DRAFT') {
          throw new Error(`Cannot confirm sales order in ${so.status} status`);
        }

        // Check stock availability
        for (const line of so.lines) {
          const availability = await this.fefoService.checkAvailability({
            organizationId: so.organizationId,
            itemId: line.itemId,
            quantity: line.quantity,
            warehouseId: '', // Will be determined during allocation
            minShelfLifeDays: so.minShelfLifeDays || undefined,
          });

          if (!availability.available) {
            throw new Error(`Insufficient stock for item ${line.itemId}. Available: ${availability.totalAvailable}, Required: ${line.quantity}`);
          }
        }

        const updated = await tx.erpSalesOrder.update({
          where: { id },
          data: { status: 'CONFIRMED' },
        });

        this.logger.info('Sales order confirmed', { soId: id, userId });
        return updated;
      },
      { isolationLevel: 'Serializable' }
    );
  }

  async allocateStock(id: string, warehouseId: string, userId: string) {
    return this.executeWithTransaction(
      'allocateStock',
      async (tx) => {
        const so = await tx.erpSalesOrder.findUnique({
          where: { id },
          include: { lines: true },
        });

        if (!so) {
          throw new Error('Sales order not found');
        }

        if (so.status !== 'CONFIRMED') {
          throw new Error(`Cannot allocate stock for order in ${so.status} status`);
        }

        // Allocate using FEFO
        for (const line of so.lines) {
          const allocations = await this.fefoService.allocateStock({
            organizationId: so.organizationId,
            itemId: line.itemId,
            quantity: line.quantity,
            warehouseId,
            minShelfLifeDays: so.minShelfLifeDays || undefined,
          });

          // Create allocation records
          for (const alloc of allocations) {
            await tx.erpAllocation.create({
              data: {
                soLineId: line.id,
                lotId: alloc.lotId,
                quantity: alloc.quantity,
                warehouseId,
                locationId: null, // Location not tracked in AllocationResult
              },
            });
          }

          // Update allocated quantity
          await tx.erpSalesOrderLine.update({
            where: { id: line.id },
            data: { allocatedQuantity: line.quantity },
          });
        }

        const updated = await tx.erpSalesOrder.update({
          where: { id },
          data: { status: 'ALLOCATED' },
        });

        this.logger.info('Sales order allocated', { soId: id, userId });
        return updated;
      },
      { isolationLevel: 'Serializable' }
    );
  }

  async getSalesOrderById(id: string) {
    return this.executeWithErrorHandling('getSalesOrderById', async () => {
      return this.prisma.erpSalesOrder.findUnique({
        where: { id },
        include: {
          lines: {
            include: {
              item: true,
              allocations: {
                include: {
                  lot: true,
                },
              },
            },
          },
          shipments: true,
        },
      });
    });
  }

  async cancelSalesOrder(id: string, userId: string): Promise<ErpSalesOrder> {
    return this.executeWithTransaction(
      'cancelSalesOrder',
      async (tx) => {
        const so = await tx.erpSalesOrder.findUnique({
          where: { id },
          include: { lines: { include: { allocations: true } } },
        });

        if (!so) {
          throw new Error('Sales order not found');
        }

        if (so.status === 'SHIPPED' || so.status === 'INVOICED' || so.status === 'CLOSED') {
          throw new Error(`Cannot cancel sales order in ${so.status} status`);
        }

        // Release allocations
        for (const line of so.lines) {
          await tx.erpAllocation.deleteMany({
            where: { soLineId: line.id },
          });
        }

        const updated = await tx.erpSalesOrder.update({
          where: { id },
          data: { status: 'CANCELLED' },
        });

        this.logger.info('Sales order cancelled', { soId: id, userId });
        return updated;
      },
      { isolationLevel: 'Serializable' }
    );
  }

  private async generateSONumber(tx: Prisma.TransactionClient, organizationId: string): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = `SO-${year}-`;

    const lastSO = await tx.erpSalesOrder.findFirst({
      where: {
        organizationId,
        soNumber: { startsWith: prefix },
      },
      orderBy: { soNumber: 'desc' },
    });

    let sequence = 1;
    if (lastSO) {
      const lastSequence = parseInt(lastSO.soNumber.split('-').pop() || '0');
      sequence = lastSequence + 1;
    }

    return `${prefix}${sequence.toString().padStart(5, '0')}`;
  }

  /**
   * Query sales orders with filters and pagination
   */
  async querySalesOrders(params: QuerySalesOrdersParams) {
    return this.executeWithErrorHandling('querySalesOrders', async () => {
      const {
        organizationId,
        status,
        customerId,
        startDate,
        endDate,
        search,
        page = 1,
        perPage = 50,
      } = params;

      const { page: validPage, perPage: validPerPage } = this.validatePagination(page, perPage);

      const where: Prisma.ErpSalesOrderWhereInput = {
        organizationId,
        ...(status && { status }),
        ...(customerId && { customerId }),
        ...(startDate && { orderDate: { gte: startDate } }),
        ...(endDate && { orderDate: { lte: endDate } }),
        ...(search && {
          OR: [
            { soNumber: { contains: search, mode: 'insensitive' } },
            { customerName: { contains: search, mode: 'insensitive' } },
          ],
        }),
      };

      const [total, data] = await Promise.all([
        this.prisma.erpSalesOrder.count({ where }),
        this.prisma.erpSalesOrder.findMany({
          where,
          include: {
            lines: { include: { item: true } },
          },
          orderBy: { orderDate: 'desc' },
          skip: (validPage - 1) * validPerPage,
          take: validPerPage,
        }),
      ]);

      return this.createPaginatedResult(data, validPage, validPerPage, total);
    });
  }

  /**
   * Alias for querySalesOrders - for API compatibility
   */
  async listSalesOrders(params: QuerySalesOrdersParams) {
    return this.querySalesOrders(params);
  }
}
