/**
 * PurchaseOrderService - Manages purchase order lifecycle
 * Handles creation, approval, and tracking of purchase orders
 * 
 * @module PurchaseOrderService
 */

import { ErpBaseService } from './erp-base.service';
import { ApprovalService } from './approval.service';
import type { 
  ErpPurchaseOrder,
  ErpPurchaseOrderLine,
  ErpPurchaseOrderStatus,
  ErpApprovalType,
  ErpSupplier,
  Prisma
} from '@prisma/client';

/**
 * Parameters for creating a purchase order
 */
export interface CreatePurchaseOrderParams {
  organizationId: string;
  supplierId: string;
  orderDate: Date;
  expectedDate?: Date;
  notes?: string;
  lines: Array<{
    itemId: string;
    quantity: number;
    unitPrice: number;
  }>;
  userId: string;
}

/**
 * Parameters for updating a purchase order
 */
export interface UpdatePurchaseOrderParams {
  supplierId?: string;
  expectedDate?: Date;
  notes?: string;
  lines?: Array<{
    id?: string;
    itemId: string;
    quantity: number;
    unitPrice: number;
  }>;
}

/**
 * Parameters for querying purchase orders
 */
export interface QueryPurchaseOrdersParams {
  organizationId: string;
  status?: ErpPurchaseOrderStatus;
  supplierId?: string;
  startDate?: Date;
  endDate?: Date;
  search?: string;
  page?: number;
  perPage?: number;
}

/**
 * PurchaseOrderService manages purchase order operations
 */
export class PurchaseOrderService extends ErpBaseService {
  private static instance: PurchaseOrderService;
  private approvalService: ApprovalService;

  private constructor() {
    super('PurchaseOrderService');
    this.approvalService = ApprovalService.getInstance();
  }

  /**
   * Get singleton instance
   */
  static getInstance(): PurchaseOrderService {
    if (!PurchaseOrderService.instance) {
      PurchaseOrderService.instance = new PurchaseOrderService();
    }
    return PurchaseOrderService.instance;
  }

  /**
   * Create a new purchase order
   * 
   * @param params - Purchase order parameters
   * @returns Created purchase order with lines
   * 
   * @example
   * ```typescript
   * const po = await poService.createPurchaseOrder({
   *   organizationId: 'org_123',
   *   supplierId: 'sup_456',
   *   orderDate: new Date(),
   *   expectedDate: new Date('2026-02-01'),
   *   lines: [
   *     { itemId: 'item_1', quantity: 100, unitPrice: 15.50 },
   *     { itemId: 'item_2', quantity: 50, unitPrice: 28.00 }
   *   ],
   *   userId: 'user_789'
   * });
   * ```
   */
  async createPurchaseOrder(
    params: CreatePurchaseOrderParams
  ): Promise<ErpPurchaseOrder & { lines: ErpPurchaseOrderLine[] }> {
    return this.executeWithTransaction(
      'createPurchaseOrder',
      async (tx) => {
        const { organizationId, supplierId, orderDate, expectedDate, notes, lines } = params;

        // Validate supplier exists and is approved
        const supplier = await tx.erpSupplier.findUnique({
          where: { id: supplierId },
        });

        if (!supplier) {
          throw new Error('Supplier not found');
        }

        if (supplier.approvalStatus !== 'APPROVED') {
          throw new Error(`Supplier is not approved (status: ${supplier.approvalStatus})`);
        }

        // Calculate total amount
        const totalAmount = lines.reduce(
          (sum, line) => sum + line.quantity * line.unitPrice,
          0
        );

        // Generate PO number
        const poNumber = await this.generatePONumber(tx, organizationId);

        // Create purchase order
        const purchaseOrder = await tx.erpPurchaseOrder.create({
          data: {
            organizationId,
            supplierId,
            poNumber,
            status: 'DRAFT',
            orderDate,
            expectedDate,
            totalAmount,
            notes,
            lines: {
              create: lines.map((line) => ({
                itemId: line.itemId,
                quantity: line.quantity,
                unitPrice: line.unitPrice,
                totalPrice: line.quantity * line.unitPrice,
                receivedQuantity: 0,
                remainingQuantity: line.quantity,
              })),
            },
          },
          include: {
            lines: {
              include: {
                item: true,
              },
            },
            supplier: true,
          },
        });

        this.logger.info('Purchase order created', {
          poId: purchaseOrder.id,
          poNumber: purchaseOrder.poNumber,
          totalAmount,
          lineCount: lines.length,
        });

        return purchaseOrder;
      }
    );
  }

  /**
   * Update a purchase order (only in DRAFT status)
   * 
   * @param id - Purchase order ID
   * @param params - Update parameters
   * @param userId - User performing the update
   * @returns Updated purchase order
   */
  async updatePurchaseOrder(
    id: string,
    params: UpdatePurchaseOrderParams,
    userId: string
  ): Promise<ErpPurchaseOrder & { lines: ErpPurchaseOrderLine[] }> {
    return this.executeWithTransaction(
      'updatePurchaseOrder',
      async (tx) => {
        const po = await tx.erpPurchaseOrder.findUnique({
          where: { id },
          include: { lines: true },
        });

        if (!po) {
          throw new Error('Purchase order not found');
        }

        if (po.status !== 'DRAFT') {
          throw new Error(`Cannot update purchase order in ${po.status} status`);
        }

        const { supplierId, expectedDate, notes, lines } = params;

        // Update lines if provided
        if (lines) {
          // Delete removed lines
          const lineIds = lines.filter((l) => l.id).map((l) => l.id!);
          await tx.erpPurchaseOrderLine.deleteMany({
            where: {
              purchaseOrderId: id,
              id: { notIn: lineIds },
            },
          });

          // Update or create lines
          for (const line of lines) {
            if (line.id) {
              // Update existing line
              await tx.erpPurchaseOrderLine.update({
                where: { id: line.id },
                data: {
                  itemId: line.itemId,
                  quantity: line.quantity,
                  unitPrice: line.unitPrice,
                  totalPrice: line.quantity * line.unitPrice,
                  remainingQuantity: line.quantity,
                },
              });
            } else {
              // Create new line
              await tx.erpPurchaseOrderLine.create({
                data: {
                  purchaseOrderId: id,
                  itemId: line.itemId,
                  quantity: line.quantity,
                  unitPrice: line.unitPrice,
                  totalPrice: line.quantity * line.unitPrice,
                  receivedQuantity: 0,
                  remainingQuantity: line.quantity,
                },
              });
            }
          }
        }

        // Recalculate total amount
        const updatedLines = await tx.erpPurchaseOrderLine.findMany({
          where: { purchaseOrderId: id },
        });

        const totalAmount = updatedLines.reduce(
          (sum, line) => sum + line.totalPrice,
          0
        );

        // Update purchase order
        const updatedPO = await tx.erpPurchaseOrder.update({
          where: { id },
          data: {
            ...(supplierId && { supplierId }),
            ...(expectedDate && { expectedDate }),
            ...(notes !== undefined && { notes }),
            totalAmount,
          },
          include: {
            lines: {
              include: {
                item: true,
              },
            },
            supplier: true,
          },
        });

        this.logger.info('Purchase order updated', { poId: id, userId });

        return updatedPO;
      }
    );
  }

  /**
   * Submit purchase order for approval
   * 
   * @param id - Purchase order ID
   * @param userId - User submitting for approval
   * @returns Updated purchase order
   */
  async submitPurchaseOrder(
    id: string,
    userId: string
  ): Promise<ErpPurchaseOrder> {
    return this.executeWithTransaction(
      'submitPurchaseOrder',
      async (tx) => {
        const po = await tx.erpPurchaseOrder.findUnique({
          where: { id },
        });

        if (!po) {
          throw new Error('Purchase order not found');
        }

        if (po.status !== 'DRAFT') {
          throw new Error(`Cannot submit purchase order in ${po.status} status`);
        }

        // Update status to SUBMITTED
        const updatedPO = await tx.erpPurchaseOrder.update({
          where: { id },
          data: { status: 'SUBMITTED' },
        });

        // Create approval request
        // TODO: Implement proper approval workflow configuration system to determine required approvers
        // based on organization settings, PO amount thresholds, and user roles
        await this.approvalService.createApprovalRequest({
          organizationId: po.organizationId,
          entityType: 'PURCHASE_ORDER',
          entityId: id,
          approvalType: 'PURCHASE_ORDER' as ErpApprovalType,
          requestedBy: userId,
          requiredApprovers: '[]', // Empty array - will be populated by workflow configuration
        });

        this.logger.info('Purchase order submitted for approval', { poId: id, userId });

        return updatedPO;
      }
    );
  }

  /**
   * Approve a purchase order
   * 
   * @param id - Purchase order ID
   * @param userId - User approving the order
   * @returns Approved purchase order
   */
  async approvePurchaseOrder(
    id: string,
    userId: string
  ): Promise<ErpPurchaseOrder> {
    return this.executeWithTransaction(
      'approvePurchaseOrder',
      async (tx) => {
        const po = await tx.erpPurchaseOrder.findUnique({
          where: { id },
        });

        if (!po) {
          throw new Error('Purchase order not found');
        }

        if (po.status !== 'SUBMITTED') {
          throw new Error(`Cannot approve purchase order in ${po.status} status`);
        }

        // Update status to APPROVED
        const updatedPO = await tx.erpPurchaseOrder.update({
          where: { id },
          data: {
            status: 'APPROVED',
            approvedBy: userId,
            approvedAt: new Date(),
          },
        });

        this.logger.info('Purchase order approved', { poId: id, userId });

        return updatedPO;
      }
    );
  }

  /**
   * Cancel a purchase order
   * 
   * @param id - Purchase order ID
   * @param userId - User cancelling the order
   * @param reason - Cancellation reason
   * @returns Cancelled purchase order
   */
  async cancelPurchaseOrder(
    id: string,
    userId: string,
    reason?: string
  ): Promise<ErpPurchaseOrder> {
    return this.executeWithTransaction(
      'cancelPurchaseOrder',
      async (tx) => {
        const po = await tx.erpPurchaseOrder.findUnique({
          where: { id },
          include: { grns: true },
        });

        if (!po) {
          throw new Error('Purchase order not found');
        }

        if (po.status === 'CLOSED' || po.status === 'CANCELLED') {
          throw new Error(`Cannot cancel purchase order in ${po.status} status`);
        }

        // Check if any GRN is posted
        const hasPostedGRN = po.grns.some((grn) => grn.status === 'POSTED');
        if (hasPostedGRN) {
          throw new Error('Cannot cancel purchase order with posted GRNs');
        }

        // Update status to CANCELLED
        const updatedPO = await tx.erpPurchaseOrder.update({
          where: { id },
          data: {
            status: 'CANCELLED',
            notes: reason ? `${po.notes || ''}\nCANCELLED: ${reason}` : po.notes,
          },
        });

        this.logger.info('Purchase order cancelled', { poId: id, userId, reason });

        return updatedPO;
      }
    );
  }

  /**
   * Get purchase order by ID
   * 
   * @param id - Purchase order ID
   * @returns Purchase order with lines and supplier
   */
  async getPurchaseOrderById(
    id: string
  ): Promise<(ErpPurchaseOrder & { lines: ErpPurchaseOrderLine[]; supplier: ErpSupplier }) | null> {
    return this.executeWithErrorHandling('getPurchaseOrderById', async () => {
      return this.prisma.erpPurchaseOrder.findUnique({
        where: { id },
        include: {
          lines: {
            include: {
              item: true,
              grnLines: true,
            },
          },
          supplier: true,
          grns: {
            include: {
              lines: true,
            },
          },
        },
      });
    });
  }

  /**
   * Query purchase orders with filters
   * 
   * @param params - Query parameters
   * @returns Paginated purchase orders
   */
  async queryPurchaseOrders(params: QueryPurchaseOrdersParams) {
    return this.executeWithErrorHandling('queryPurchaseOrders', async () => {
      const {
        organizationId,
        status,
        supplierId,
        startDate,
        endDate,
        search,
        page = 1,
        perPage = 20,
      } = params;

      const { page: validPage, perPage: validPerPage } = this.validatePagination(page, perPage);

      const where: Prisma.ErpPurchaseOrderWhereInput = {
        organizationId,
        ...(status && { status }),
        ...(supplierId && { supplierId }),
        ...(startDate || endDate
          ? {
              orderDate: {
                ...(startDate && { gte: startDate }),
                ...(endDate && { lte: endDate }),
              },
            }
          : {}),
        ...(search && {
          OR: [
            { poNumber: { contains: search, mode: 'insensitive' } },
            { notes: { contains: search, mode: 'insensitive' } },
          ],
        }),
      };

      const [total, data] = await Promise.all([
        this.prisma.erpPurchaseOrder.count({ where }),
        this.prisma.erpPurchaseOrder.findMany({
          where,
          include: {
            lines: {
              include: {
                item: true,
              },
            },
            supplier: true,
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
   * Generate unique PO number for organization
   * 
   * @param tx - Transaction client
   * @param organizationId - Organization ID
   * @returns Generated PO number
   */
  private async generatePONumber(
    tx: Prisma.TransactionClient,
    organizationId: string
  ): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = `PO-${year}-`;

    // Get the last PO number for this year
    const lastPO = await tx.erpPurchaseOrder.findFirst({
      where: {
        organizationId,
        poNumber: { startsWith: prefix },
      },
      orderBy: { poNumber: 'desc' },
    });

    let sequence = 1;
    if (lastPO) {
      const lastSequence = parseInt(lastPO.poNumber.split('-').pop() || '0');
      sequence = lastSequence + 1;
    }

    return `${prefix}${sequence.toString().padStart(5, '0')}`;
  }

  /**
   * Alias for queryPurchaseOrders - for API compatibility
   */
  async listPurchaseOrders(params: QueryPurchaseOrdersParams) {
    return this.queryPurchaseOrders(params);
  }
}
