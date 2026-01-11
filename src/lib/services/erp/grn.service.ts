/**
 * GRNService - Manages Goods Receipt Notes (GRN)
 * Handles receiving inventory, lot capture, and integration with PostingService
 * 
 * @module GRNService
 */

import { ErpBaseService } from './erp-base.service';
import { PostingService } from './posting.service';
import type { 
  ErpGRN,
  ErpGRNLine,
  ErpGRNStatus,
  ErpLotStatus,
  ErpPurchaseOrderStatus,
  Prisma
} from '@prisma/client';

/**
 * Parameters for creating a GRN
 */
export interface CreateGRNParams {
  organizationId: string;
  purchaseOrderId: string;
  supplierId: string;
  warehouseId: string;
  receiveDate: Date;
  userId: string;
  notes?: string;
  lines: Array<{
    poLineId: string;
    itemId: string;
    lotNumber: string;
    expiryDate: Date;
    manufactureDate?: Date;
    quantityReceived: number;
    unitCost: number;
    locationId?: string;
  }>;
}

/**
 * Parameters for querying GRNs
 */
export interface QueryGRNsParams {
  organizationId: string;
  status?: ErpGRNStatus;
  purchaseOrderId?: string;
  warehouseId?: string;
  startDate?: Date;
  endDate?: Date;
  search?: string;
  page?: number;
  perPage?: number;
}

/**
 * GRNService - Manages Goods Receipt Note operations
 * Handles receiving inventory from suppliers with lot tracking
 */
export class GRNService extends ErpBaseService {
  private static instance: GRNService;

  private constructor() {
    super('GRNService');
  }

  /**
   * Get singleton instance
   */
  static getInstance(): GRNService {
    if (!GRNService.instance) {
      GRNService.instance = new GRNService();
    }
    return GRNService.instance;
  }

  /**
   * Create a new GRN for a purchase order
   * 
   * @param params - GRN creation parameters
   * @returns Created GRN with lines
   * 
   * @example
   * ```typescript
   * const grn = await grnService.createGRN({
   *   organizationId: 'org_123',
   *   purchaseOrderId: 'po_456',
   *   warehouseId: 'wh_001',
   *   receiveDate: new Date(),
   *   lines: [
   *     {
   *       poLineId: 'pol_1',
   *       itemId: 'item_1',
   *       lotNumber: 'LOT-2026-001',
   *       expiryDate: new Date('2028-01-01'),
   *       manufactureDate: new Date('2025-06-01'),
   *       quantityReceived: 100,
   *       unitCost: 15.50,
   *       locationId: 'loc_A1'
   *     }
   *   ],
   *   userId: 'user_789'
   * });
   * ```
   */
  async createGRN(
    params: CreateGRNParams
  ): Promise<ErpGRN & { lines: ErpGRNLine[] }> {
    return this.executeWithTransaction(
      'createGRN',
      async (tx) => {
        const {
          organizationId,
          purchaseOrderId,
          warehouseId,
          receiveDate,
          lines,
          userId,
          notes,
        } = params;

        // Validate purchase order exists and is approved
        const po = await tx.erpPurchaseOrder.findUnique({
          where: { id: purchaseOrderId },
          include: { lines: true, supplier: true },
        });

        if (!po) {
          throw new Error('Purchase order not found');
        }

        if (po.status !== 'APPROVED' && po.status !== 'PARTIAL') {
          throw new Error(`Cannot create GRN for PO in ${po.status} status`);
        }

        // Validate warehouse exists
        const warehouse = await tx.erpWarehouse.findUnique({
          where: { id: warehouseId },
        });

        if (!warehouse || !warehouse.isActive) {
          throw new Error('Invalid or inactive warehouse');
        }

        // Generate GRN number
        const grnNumber = await this.generateGRNNumber(tx, organizationId);

        // Create GRN
        const grn = await tx.erpGRN.create({
          data: {
            organizationId,
            purchaseOrderId,
            grnNumber,
            supplierId: po.supplierId,
            receiveDate,
            warehouseId,
            status: 'DRAFT',
            userId,
            notes,
            lines: {
              create: await Promise.all(
                lines.map(async (line) => {
                  // Create or get lot
                  const lot = await tx.erpLot.create({
                    data: {
                      organizationId,
                      itemId: line.itemId,
                      lotNumber: line.lotNumber,
                      expiryDate: line.expiryDate,
                      manufactureDate: line.manufactureDate,
                      supplierId: po.supplierId,
                      status: 'QUARANTINE', // Default to quarantine for QA approval
                    },
                  });

                  return {
                    poLineId: line.poLineId,
                    itemId: line.itemId,
                    lotId: lot.id,
                    quantityReceived: line.quantityReceived,
                    unitCost: line.unitCost,
                    locationId: line.locationId || null,
                    status: 'QUARANTINE' as ErpLotStatus,
                  };
                })
              ),
            },
          },
          include: {
            lines: {
              include: {
                item: true,
                lot: true,
                location: true,
              },
            },
            purchaseOrder: {
              include: {
                lines: true,
              },
            },
            supplier: true,
            warehouse: true,
          },
        });

        // Update PO line received quantities
        for (const line of lines) {
          const poLine = await tx.erpPurchaseOrderLine.findUnique({
            where: { id: line.poLineId },
          });

          if (!poLine) {
            throw new Error(`Purchase order line not found: ${line.poLineId}`);
          }

          const newReceivedQty = poLine.receivedQuantity + line.quantityReceived;

          await tx.erpPurchaseOrderLine.update({
            where: { id: line.poLineId },
            data: {
              receivedQuantity: newReceivedQty,
              remainingQuantity: poLine.quantity - newReceivedQty,
            },
          });
        }

        // Update PO status based on received quantities
        const updatedPO = await tx.erpPurchaseOrder.findUnique({
          where: { id: grn.purchaseOrderId },
          include: { lines: true },
        });

        if (updatedPO) {
          const allFullyReceived = updatedPO.lines.every(
            (line) => line.remainingQuantity === 0
          );
          const anyReceived = updatedPO.lines.some((line) => line.receivedQuantity > 0);

          let newStatus: ErpPurchaseOrderStatus = po.status;
          if (anyReceived) {
            if (allFullyReceived) {
              newStatus = 'CLOSED';
            } else {
              newStatus = 'PARTIAL';
            }
          }

          if (newStatus !== po.status) {
            await tx.erpPurchaseOrder.update({
              where: { id: grn.purchaseOrderId },
              data: { status: newStatus },
            });
          }
        }

        this.logger.info('GRN created', {
          grnId: grn.id,
          grnNumber: grn.grnNumber,
          userId,
        });

        return grn;
      },
      { isolationLevel: 'Serializable' } // Use Serializable for financial posting
    );
  }

  /**
   * Post a GRN to create inventory ledger entries and GL journal
   * This delegates to the PostingService for transactional posting
   * 
   * @param id - GRN ID
   * @param userId - User posting the GRN
   * @returns Posted GRN with journal details
   */
  async postGRN(id: string, userId: string) {
    // Validate GRN status before posting
    const grn = await this.prisma.erpGRN.findUnique({
      where: { id },
      include: {
        lines: true,
        purchaseOrder: { include: { lines: true } },
      },
    });

    if (!grn) {
      throw new Error('GRN not found');
    }

    if (grn.status === 'POSTED') {
      throw new Error('GRN is already posted');
    }

    // Delegate to PostingService which handles the transaction
    const postingService = PostingService.getInstance();
    const result = await postingService.postGRN(id, userId);

    this.logger.info('GRN posted successfully', { grnId: id, userId });

    return result;
  }

  /**
   * Get GRN by ID
   * 
   * @param id - GRN ID
   * @returns GRN with lines and related data
   */
  async getGRNById(id: string) {
    return this.executeWithErrorHandling('getGRNById', async () => {
      return this.prisma.erpGRN.findUnique({
        where: { id },
        include: {
          lines: {
            include: {
              item: true,
              lot: true,
              location: true,
              poLine: true,
            },
          },
          purchaseOrder: {
            include: {
              lines: true,
              supplier: true,
            },
          },
          supplier: true,
          warehouse: true,
        },
      });
    });
  }

  /**
   * Query GRNs with filters
   * 
   * @param params - Query parameters
   * @returns Paginated GRNs
   */
  async queryGRNs(params: QueryGRNsParams) {
    return this.executeWithErrorHandling('queryGRNs', async () => {
      const {
        organizationId,
        status,
        purchaseOrderId,
        warehouseId,
        startDate,
        endDate,
        search,
        page = 1,
        perPage = 20,
      } = params;

      const { page: validPage, perPage: validPerPage } = this.validatePagination(page, perPage);

      const where: Prisma.ErpGRNWhereInput = {
        organizationId,
        ...(status && { status }),
        ...(purchaseOrderId && { purchaseOrderId }),
        ...(warehouseId && { warehouseId }),
        ...(startDate || endDate
          ? {
              receiveDate: {
                ...(startDate && { gte: startDate }),
                ...(endDate && { lte: endDate }),
              },
            }
          : {}),
        ...(search && {
          OR: [
            { grnNumber: { contains: search, mode: 'insensitive' } },
            { notes: { contains: search, mode: 'insensitive' } },
          ],
        }),
      };

      const [total, data] = await Promise.all([
        this.prisma.erpGRN.count({ where }),
        this.prisma.erpGRN.findMany({
          where,
          include: {
            lines: {
              include: {
                item: true,
                lot: true,
              },
            },
            purchaseOrder: true,
            supplier: true,
            warehouse: true,
          },
          orderBy: { receiveDate: 'desc' },
          skip: (validPage - 1) * validPerPage,
          take: validPerPage,
        }),
      ]);

      return this.createPaginatedResult(data, validPage, validPerPage, total);
    });
  }

  /**
   * Generate unique GRN number for organization
   * 
   * @param tx - Transaction client
   * @param organizationId - Organization ID
   * @returns Generated GRN number
   */
  private async generateGRNNumber(
    tx: Prisma.TransactionClient,
    organizationId: string
  ): Promise<string> {
    const year = new Date().getFullYear();
    const month = (new Date().getMonth() + 1).toString().padStart(2, '0');
    const prefix = `GRN-${year}${month}-`;

    // Get the last GRN number for this month
    const lastGRN = await tx.erpGRN.findFirst({
      where: {
        organizationId,
        grnNumber: { startsWith: prefix },
      },
      orderBy: { grnNumber: 'desc' },
    });

    let sequence = 1;
    if (lastGRN) {
      const lastSequence = parseInt(lastGRN.grnNumber.split('-').pop() || '0');
      sequence = lastSequence + 1;
    }

    return `${prefix}${sequence.toString().padStart(4, '0')}`;
  }

  /**
   * Alias for queryGRNs - for API compatibility
   */
  async listGRNs(params: QueryGRNsParams) {
    return this.queryGRNs(params);
  }
}
