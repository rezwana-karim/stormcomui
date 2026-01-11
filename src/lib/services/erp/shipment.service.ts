/**
 * ShipmentService - Manages shipments with inventory issue and AR posting
 * Delegates to PostingService for transactional posting
 * 
 * @module ShipmentService
 */

import { ErpBaseService } from './erp-base.service';
import { PostingService } from './posting.service';
import type { 
  ErpShipment,
  ErpShipmentLine,
  Prisma
} from '@prisma/client';

export interface CreateShipmentParams {
  organizationId: string;
  salesOrderId: string;
  warehouseId: string;
  shipDate: Date;
  userId: string;
  lines: Array<{
    soLineId: string;
    itemId: string;
    lotId: string;
    quantity: number;
    unitCost: number;
    locationId?: string;
  }>;
}

export class ShipmentService extends ErpBaseService {
  private static instance: ShipmentService;

  private constructor() {
    super('ShipmentService');
  }

  static getInstance(): ShipmentService {
    if (!ShipmentService.instance) {
      ShipmentService.instance = new ShipmentService();
    }
    return ShipmentService.instance;
  }

  async createShipment(params: CreateShipmentParams): Promise<ErpShipment & { lines: ErpShipmentLine[] }> {
    return this.executeWithTransaction(
      'createShipment',
      async (tx) => {
        const { organizationId, salesOrderId, warehouseId, shipDate, userId, lines } = params;

        // Validate sales order
        const so = await tx.erpSalesOrder.findUnique({
          where: { id: salesOrderId },
          include: {
            lines: {
              include: {
                allocations: {
                  include: { lot: true },
                },
              },
            },
          },
        });

        if (!so) {
          throw new Error('Sales order not found');
        }

        if (so.status !== 'ALLOCATED') {
          throw new Error(`Cannot create shipment for order in ${so.status} status`);
        }

        // Validate lot allocations
        for (const line of lines) {
          const soLine = so.lines.find(l => l.id === line.soLineId);
          if (!soLine) {
            throw new Error(`Sales order line ${line.soLineId} not found`);
          }

          // Check if lot is allocated to this SO line
          const allocation = soLine.allocations.find(a => a.lotId === line.lotId);
          if (!allocation) {
            throw new Error(`Lot ${line.lotId} not allocated to SO line ${line.soLineId}`);
          }

          if (line.quantity > allocation.quantity) {
            throw new Error(`Shipment quantity exceeds allocation for lot ${line.lotId}`);
          }

          // Validate lot status
          const lot = allocation.lot;
          if (lot.status !== 'RELEASED') {
            throw new Error(`Lot ${lot.lotNumber} is not RELEASED (status: ${lot.status})`);
          }
        }

        // Generate shipment number
        const shipmentNumber = await this.generateShipmentNumber(tx, organizationId);

        // Calculate total value
        const totalValue = lines.reduce((sum, line) => sum + (line.quantity * line.unitCost), 0);

        // Create shipment
        const shipment = await tx.erpShipment.create({
          data: {
            organizationId,
            salesOrderId,
            shipmentNumber,
            shipDate,
            warehouseId,
            status: 'DRAFT',
            totalValue,
            lines: {
              create: lines.map(line => ({
                soLineId: line.soLineId,
                itemId: line.itemId,
                lotId: line.lotId,
                quantity: line.quantity,
                unitCost: line.unitCost,
                locationId: line.locationId || null,
              })),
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
            salesOrder: true,
          },
        });

        this.logger.info('Shipment created', { shipmentId: shipment.id, shipmentNumber, userId });
        return shipment;
      },
      { isolationLevel: 'Serializable' }
    );
  }

  async postShipment(id: string, userId: string) {
    // Validate shipment status before posting
    const shipment = await this.prisma.erpShipment.findUnique({
      where: { id },
      include: {
        lines: true,
        salesOrder: { include: { lines: true } },
      },
    });

    if (!shipment) {
      throw new Error('Shipment not found');
    }

    if (shipment.status === 'POSTED') {
      throw new Error('Shipment is already posted');
    }

    // Delegate to PostingService which handles the transaction
    const postingService = PostingService.getInstance();
    const result = await postingService.postShipment(id, userId);

    this.logger.info('Shipment posted', { shipmentId: id, userId });
    return result;
  }

  async getShipmentById(id: string) {
    return this.executeWithErrorHandling('getShipmentById', async () => {
      return this.prisma.erpShipment.findUnique({
        where: { id },
        include: {
          lines: {
            include: {
              item: true,
              lot: true,
              location: true,
              soLine: true,
            },
          },
          salesOrder: {
            include: {
              lines: true,
            },
          },
          warehouse: true,
          arInvoices: true,
        },
      });
    });
  }

  private async generateShipmentNumber(tx: Prisma.TransactionClient, organizationId: string): Promise<string> {
    const year = new Date().getFullYear();
    const month = (new Date().getMonth() + 1).toString().padStart(2, '0');
    const prefix = `SHP-${year}${month}-`;

    const lastShipment = await tx.erpShipment.findFirst({
      where: {
        organizationId,
        shipmentNumber: { startsWith: prefix },
      },
      orderBy: { shipmentNumber: 'desc' },
    });

    let sequence = 1;
    if (lastShipment) {
      const lastSequence = parseInt(lastShipment.shipmentNumber.split('-').pop() || '0');
      sequence = lastSequence + 1;
    }

    return `${prefix}${sequence.toString().padStart(4, '0')}`;
  }
}
