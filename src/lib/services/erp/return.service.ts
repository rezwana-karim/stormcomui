/**
 * ReturnService - Manages customer returns with QA disposition
 * Handles return processing and inventory restocking
 * 
 * @module ReturnService
 */

import { ErpBaseService } from './erp-base.service';
import { InventoryLedgerService } from './inventory-ledger.service';
import type { 
  ErpReturn,
  ErpReturnLine,
  ErpReturnDispositionType,
  Prisma
} from '@prisma/client';

export interface CreateReturnParams {
  organizationId: string;
  customerId?: string;
  customerName: string;
  shipmentId?: string;
  warehouseId?: string;
  returnDate: Date;
  reason?: string;
  lines: Array<{
    itemId: string;
    lotId: string;
    quantity: number;
    reason?: string;
  }>;
}

export interface CreateDispositionParams {
  returnId: string;
  returnLineId: string;
  lotId: string;
  quantity: number;
  unitCost: number;
  disposition: ErpReturnDispositionType;
  locationId?: string;
  qaApprovedBy: string;
}

export class ReturnService extends ErpBaseService {
  private static instance: ReturnService;
  private ledgerService: InventoryLedgerService;

  private constructor() {
    super('ReturnService');
    this.ledgerService = InventoryLedgerService.getInstance();
  }

  static getInstance(): ReturnService {
    if (!ReturnService.instance) {
      ReturnService.instance = new ReturnService();
    }
    return ReturnService.instance;
  }

  async createReturn(params: CreateReturnParams): Promise<ErpReturn & { lines: ErpReturnLine[] }> {
    return this.executeWithTransaction(
      'createReturn',
      async (tx) => {
        const { organizationId, customerId, customerName, shipmentId, warehouseId, returnDate, reason, lines } = params;

        // Generate return number
        const returnNumber = await this.generateReturnNumber(tx, organizationId);

        // Create return
        const returnDoc = await tx.erpReturn.create({
          data: {
            organizationId,
            customerId: customerId || null,
            customerName,
            shipmentId: shipmentId || null,
            warehouseId: warehouseId || null,
            returnNumber,
            returnDate,
            reason: reason || null,
            status: 'RECEIVED',
            lines: {
              create: lines.map(line => ({
                itemId: line.itemId,
                lotId: line.lotId,
                quantity: line.quantity,
                reason: line.reason || null,
              })),
            },
          },
          include: {
            lines: {
              include: {
                item: true,
                lot: true,
              },
            },
          },
        });

        this.logger.info('Return created', { returnId: returnDoc.id, returnNumber });
        return returnDoc;
      },
      { isolationLevel: 'RepeatableRead' }
    );
  }

  async createDisposition(params: CreateDispositionParams) {
    return this.executeWithTransaction(
      'createDisposition',
      async (tx) => {
        const { returnId, returnLineId, lotId, quantity, unitCost, disposition, locationId, qaApprovedBy } = params;

        // Validate return and line
        const returnDoc = await tx.erpReturn.findUnique({
          where: { id: returnId },
          include: {
            lines: true,
          },
        });

        if (!returnDoc) {
          throw new Error('Return not found');
        }

        const line = returnDoc.lines.find(l => l.id === returnLineId && l.lotId === lotId);
        if (!line) {
          throw new Error('Return line not found');
        }

        // Create disposition
        const disp = await tx.erpReturnDisposition.create({
          data: {
            returnId,
            returnLineId,
            lotId,
            quantity,
            unitCost,
            locationId: locationId || null,
            disposition,
            qaApprovedBy,
            qaApprovedAt: new Date(),
          },
        });

        // Update return status
        await tx.erpReturn.update({
          where: { id: returnId },
          data: { status: 'INSPECTED' },
        });

        this.logger.info('Disposition created', { returnId, disposition });
        return disp;
      },
      { isolationLevel: 'Serializable' }
    );
  }

  async postReturn(id: string, userId: string) {
    return this.executeWithTransaction(
      'postReturn',
      async (tx) => {
        const returnDoc = await tx.erpReturn.findUnique({
          where: { id },
          include: {
            lines: true,
            dispositions: true,
          },
        });

        if (!returnDoc) {
          throw new Error('Return not found');
        }

        if (returnDoc.status === 'POSTED') {
          throw new Error('Return is already posted');
        }

        if (returnDoc.status !== 'INSPECTED') {
          throw new Error('Return must be inspected before posting');
        }

        // Process dispositions
        for (const disp of returnDoc.dispositions) {
          const lot = await tx.erpLot.findUnique({ where: { id: disp.lotId } });
          if (!lot) {
            throw new Error(`Lot ${disp.lotId} not found`);
          }

          if (disp.disposition === 'RESTOCK') {
            // Update lot status to RELEASED for restocking
            await tx.erpLot.update({
              where: { id: disp.lotId },
              data: { status: 'RELEASED' },
            });

            // Create inventory ledger entry for return (must await to ensure transaction consistency)
            await this.ledgerService.createLedgerEntry({
              organizationId: returnDoc.organizationId,
              itemId: lot.itemId,
              lotId: disp.lotId,
              warehouseId: returnDoc.warehouseId!,
              locationId: disp.locationId || null,
              transactionType: 'RETURN',
              quantityDelta: disp.quantity,
              unitCost: disp.unitCost,
              sourceType: 'RETURN',
              sourceId: returnDoc.id,
              userId,
              notes: `Return restocked: ${returnDoc.returnNumber}`,
            });
          } else if (disp.disposition === 'REJECT' || disp.disposition === 'DESTROY') {
            // Update lot status
            await tx.erpLot.update({
              where: { id: disp.lotId },
              data: { status: disp.disposition === 'REJECT' ? 'REJECTED' : 'DAMAGED' },
            });

            // Create ledger entry for disposal (must await to ensure transaction consistency)
            await this.ledgerService.createLedgerEntry({
              organizationId: returnDoc.organizationId,
              itemId: lot.itemId,
              lotId: disp.lotId,
              warehouseId: returnDoc.warehouseId!,
              locationId: null,
              transactionType: 'DESTRUCTION',
              quantityDelta: 0, // No inventory change for disposal
              unitCost: disp.unitCost,
              sourceType: 'RETURN',
              sourceId: returnDoc.id,
              userId,
              notes: `Return disposed: ${returnDoc.returnNumber} (${disp.disposition})`,
            });
          }
        }

        // Update return status
        const updated = await tx.erpReturn.update({
          where: { id },
          data: {
            status: 'POSTED',
            postedAt: new Date(),
            postedBy: userId,
          },
        });

        this.logger.info('Return posted', { returnId: id, userId });
        return updated;
      },
      { isolationLevel: 'Serializable' }
    );
  }

  async getReturnById(id: string) {
    return this.executeWithErrorHandling('getReturnById', async () => {
      return this.prisma.erpReturn.findUnique({
        where: { id },
        include: {
          lines: {
            include: {
              item: true,
              lot: true,
            },
          },
          dispositions: {
            include: {
              lot: true,
              returnLine: true,
            },
          },
          shipment: {
            include: {
              salesOrder: true,
            },
          },
        },
      });
    });
  }

  private async generateReturnNumber(tx: Prisma.TransactionClient, organizationId: string): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = `RET-${year}-`;

    const lastReturn = await tx.erpReturn.findFirst({
      where: {
        organizationId,
        returnNumber: { startsWith: prefix },
      },
      orderBy: { returnNumber: 'desc' },
    });

    let sequence = 1;
    if (lastReturn) {
      const lastSequence = parseInt(lastReturn.returnNumber.split('-').pop() || '0');
      sequence = lastSequence + 1;
    }

    return `${prefix}${sequence.toString().padStart(5, '0')}`;
  }
}
