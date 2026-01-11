/**
 * PostingService - Automated GL posting for inventory transactions
 * Manages posting to General Ledger and inventory updates
 * 
 * @module PostingService
 */

import { ErpBaseService } from './erp-base.service';
import type { Prisma, ErpInventoryTransactionType } from '@prisma/client';

/**
 * PostingService handles automated General Ledger posting
 * for inventory events (GRN, Shipment, Adjustment, Return)
 */
export class PostingService extends ErpBaseService {
  private static instance: PostingService;

  private constructor() {
    super('PostingService');
  }

  /**
   * Get singleton instance
   */
  static getInstance(): PostingService {
    if (!PostingService.instance) {
      PostingService.instance = new PostingService();
    }
    return PostingService.instance;
  }

  /**
   * Post Goods Receipt Note (GRN) to inventory and GL
   * Creates:
   * - Inventory ledger entries (RECEIPT)
   * - GL journal (Dr Inventory / Cr GRNI)
   * 
   * @param grnId - GRN ID to post
   * @param userId - User performing the posting
   * @returns Posted GRN and GL journal
   * 
   * @example
   * ```typescript
   * const result = await postingService.postGRN('grn_123', 'user_001');
   * console.log('GRN posted:', result.grn.grnNumber);
   * console.log('Journal:', result.journal.journalNumber);
   * ```
   */
  async postGRN(grnId: string, userId: string) {
    return this.executeWithTransaction(
      'postGRN',
      async (tx) => {
        // 1. Fetch GRN with lines
        const grn = await tx.erpGRN.findUnique({
          where: { id: grnId },
          include: {
            lines: {
              include: {
                item: true,
                lot: true,
              },
            },
            supplier: true,
          },
        });

        if (!grn) {
          throw new Error(`GRN not found: ${grnId}`);
        }

        if (grn.status === 'POSTED') {
          throw new Error(`GRN ${grn.grnNumber} is already posted`);
        }

        // 2. Create inventory ledger entries
        for (const line of grn.lines) {
          await tx.erpInventoryLedger.create({
            data: {
              organizationId: grn.organizationId,
              itemId: line.itemId,
              lotId: line.lotId,
              warehouseId: grn.warehouseId,
              locationId: line.locationId,
              transactionType: 'RECEIPT',
              quantityDelta: line.quantityReceived,
              unitCost: line.unitCost,
              totalValue: line.quantityReceived * line.unitCost,
              sourceType: 'GRN',
              sourceId: grn.id,
              userId,
              timestamp: grn.receiveDate,
            },
          });
        }

        // 3. Get posting rules for GRN
        const postingRules = await tx.erpPostingRule.findFirst({
          where: {
            organizationId: grn.organizationId,
            eventType: 'GRN',
            isActive: true,
          },
        });

        if (!postingRules) {
          throw new Error('Posting rules not configured for GRN');
        }

        // 4. Calculate total value
        const totalValue = grn.lines.reduce(
          (sum, line) => sum + line.quantityReceived * line.unitCost,
          0
        );

        // 5. Create GL journal
        const journal = await tx.erpGLJournal.create({
          data: {
            organizationId: grn.organizationId,
            journalNumber: `GRN-${grn.grnNumber}`,
            journalDate: grn.receiveDate,
            postingDate: new Date(),
            description: `GRN ${grn.grnNumber} - ${grn.supplier?.name || 'Supplier'}`,
            status: 'POSTED',
            sourceType: 'GRN',
            sourceId: grn.id,
            postedBy: userId,
            postedAt: new Date(),
            lines: {
              create: [
                {
                  accountId: postingRules.inventoryAccountId,
                  debit: totalValue,
                  credit: 0,
                  description: 'Inventory received',
                },
                {
                  accountId: postingRules.grniAccountId!,
                  debit: 0,
                  credit: totalValue,
                  description: 'GR/IR clearing account',
                },
              ],
            },
          },
          include: {
            lines: {
              include: {
                account: true,
              },
            },
          },
        });

        // 6. Update GRN status
        const updatedGrn = await tx.erpGRN.update({
          where: { id: grnId },
          data: {
            status: 'POSTED',
            postedAt: new Date(),
            postedBy: userId,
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

        // 7. Refresh stock balance
        await this.refreshStockBalance(tx, grn.organizationId);

        this.logger.info('GRN posted successfully', {
          grnId,
          grnNumber: grn.grnNumber,
          totalValue,
        });

        return { grn: updatedGrn, journal };
      },
      { isolationLevel: 'Serializable' }
    );
  }

  /**
   * Post shipment to inventory and GL
   * Creates:
   * - Inventory ledger entries (ISSUE)
   * - GL journal (Dr COGS / Cr Inventory)
   * - AR invoice
   * 
   * @param shipmentId - Shipment ID to post
   * @param userId - User performing the posting
   * @returns Posted shipment, GL journal, and invoice
   */
  async postShipment(shipmentId: string, userId: string) {
    return this.executeWithTransaction(
      'postShipment',
      async (tx) => {
        // 1. Fetch shipment
        const shipment = await tx.erpShipment.findUnique({
          where: { id: shipmentId },
          include: {
            lines: {
              include: {
                item: true,
                lot: true,
              },
            },
            salesOrder: {
              include: {
                customer: true,
              },
            },
          },
        });

        if (!shipment) {
          throw new Error(`Shipment not found: ${shipmentId}`);
        }

        if (shipment.status === 'POSTED') {
          throw new Error(`Shipment ${shipment.shipmentNumber} is already posted`);
        }

        // 2. Validate FEFO and shelf life
        for (const line of shipment.lines) {
          if (line.lot.status !== 'RELEASED') {
            throw new Error(`Lot ${line.lot.lotNumber} is not in RELEASED status`);
          }

          const daysRemaining = Math.floor(
            (line.lot.expiryDate.getTime() - shipment.shipDate.getTime()) / (1000 * 60 * 60 * 24)
          );

          const minShelfLife = shipment.salesOrder.minShelfLifeDays || 0;
          if (daysRemaining < minShelfLife) {
            throw new Error(
              `Lot ${line.lot.lotNumber} has only ${daysRemaining} days remaining, ` +
              `customer requires ${minShelfLife} days minimum`
            );
          }
        }

        // 3. Create inventory ledger entries (ISSUE)
        for (const line of shipment.lines) {
          await tx.erpInventoryLedger.create({
            data: {
              organizationId: shipment.organizationId,
              itemId: line.itemId,
              lotId: line.lotId,
              warehouseId: shipment.warehouseId,
              locationId: line.locationId,
              transactionType: 'ISSUE',
              quantityDelta: -line.quantity,
              unitCost: line.unitCost,
              totalValue: -line.quantity * line.unitCost,
              sourceType: 'SHIPMENT',
              sourceId: shipment.id,
              userId,
              timestamp: shipment.shipDate,
            },
          });
        }

        // 4. Get posting rules
        const postingRules = await tx.erpPostingRule.findFirst({
          where: {
            organizationId: shipment.organizationId,
            eventType: 'SHIPMENT',
            isActive: true,
          },
        });

        if (!postingRules) {
          throw new Error('Posting rules not configured for SHIPMENT');
        }

        // 5. Calculate COGS
        const totalCOGS = shipment.lines.reduce(
          (sum, line) => sum + line.quantity * line.unitCost,
          0
        );

        // 6. Create GL journal
        const customerName = shipment.salesOrder.customer 
          ? `${shipment.salesOrder.customer.firstName || ''} ${shipment.salesOrder.customer.lastName || ''}`.trim()
          : shipment.salesOrder.customerName || 'Unknown Customer';
        
        const journal = await tx.erpGLJournal.create({
          data: {
            organizationId: shipment.organizationId,
            journalNumber: `SHP-${shipment.shipmentNumber}`,
            journalDate: shipment.shipDate,
            postingDate: new Date(),
            description: `Shipment ${shipment.shipmentNumber} - ${customerName}`,
            status: 'POSTED',
            sourceType: 'SHIPMENT',
            sourceId: shipment.id,
            postedBy: userId,
            postedAt: new Date(),
            lines: {
              create: [
                {
                  accountId: postingRules.cogsAccountId!,
                  debit: totalCOGS,
                  credit: 0,
                  description: 'Cost of Goods Sold',
                },
                {
                  accountId: postingRules.inventoryAccountId,
                  debit: 0,
                  credit: totalCOGS,
                  description: 'Inventory reduction',
                },
              ],
            },
          },
          include: {
            lines: {
              include: {
                account: true,
              },
            },
          },
        });

        // 7. Create AR invoice
        const paymentTermsDays = 30; // Default payment terms
        const dueDate = new Date(shipment.shipDate);
        dueDate.setDate(dueDate.getDate() + paymentTermsDays);

        const invoice = await tx.erpARInvoice.create({
          data: {
            organizationId: shipment.organizationId,
            customerId: shipment.salesOrder.customerId,
            customerName: customerName, // Use the variable we created earlier
            invoiceNumber: `INV-${shipment.shipmentNumber}`,
            invoiceDate: shipment.shipDate,
            dueDate,
            totalAmount: shipment.totalValue,
            paidAmount: 0,
            status: 'OPEN',
            shipmentId: shipment.id,
          },
        });

        // 8. Update shipment status
        const updatedShipment = await tx.erpShipment.update({
          where: { id: shipmentId },
          data: {
            status: 'POSTED',
            postedAt: new Date(),
            postedBy: userId,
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

        // 9. Refresh stock balance
        await this.refreshStockBalance(tx, shipment.organizationId);

        this.logger.info('Shipment posted successfully', {
          shipmentId,
          shipmentNumber: shipment.shipmentNumber,
          totalCOGS,
          invoiceNumber: invoice.invoiceNumber,
        });

        return { shipment: updatedShipment, journal, invoice };
      },
      { isolationLevel: 'Serializable' }
    );
  }

  /**
   * Post inventory adjustment
   * Creates:
   * - Inventory ledger entries (ADJUSTMENT)
   * - GL journal (Dr/Cr based on adjustment type)
   * 
   * @param adjustmentId - Adjustment ID to post
   * @param userId - User performing the posting
   * @returns Posted adjustment and GL journal
   */
  async postAdjustment(adjustmentId: string, userId: string) {
    return this.executeWithTransaction(
      'postAdjustment',
      async (tx) => {
        const adjustment = await tx.erpInventoryAdjustment.findUnique({
          where: { id: adjustmentId },
          include: {
            lines: {
              include: {
                item: true,
                lot: true,
              },
            },
          },
        });

        if (!adjustment) {
          throw new Error(`Adjustment not found: ${adjustmentId}`);
        }

        if (adjustment.status === 'POSTED') {
          throw new Error(`Adjustment ${adjustment.adjustmentNumber} is already posted`);
        }

        // Create ledger entries
        for (const line of adjustment.lines) {
          await tx.erpInventoryLedger.create({
            data: {
              organizationId: adjustment.organizationId,
              itemId: line.itemId,
              lotId: line.lotId,
              warehouseId: adjustment.warehouseId,
              locationId: adjustment.locationId, // locationId is on the adjustment, not the line
              transactionType: 'ADJUSTMENT',
              quantityDelta: line.quantityDelta,
              unitCost: line.unitCost,
              totalValue: line.quantityDelta * line.unitCost,
              sourceType: 'ADJUSTMENT',
              sourceId: adjustment.id,
              userId,
              timestamp: adjustment.adjustmentDate,
              notes: `${adjustment.reason}: ${adjustment.notes || ''}`,
            },
          });
        }

        // Get posting rules
        const postingRules = await tx.erpPostingRule.findFirst({
          where: {
            organizationId: adjustment.organizationId,
            eventType: 'ADJUSTMENT',
            isActive: true,
          },
        });

        if (!postingRules) {
          throw new Error('Posting rules not configured for ADJUSTMENT');
        }

        // Calculate net value
        const netValue = adjustment.lines.reduce(
          (sum, line) => sum + line.quantityDelta * line.unitCost,
          0
        );

        // Create GL journal
        const journal = await tx.erpGLJournal.create({
          data: {
            organizationId: adjustment.organizationId,
            journalNumber: `ADJ-${adjustment.adjustmentNumber}`,
            journalDate: adjustment.adjustmentDate,
            postingDate: new Date(),
            description: `Adjustment ${adjustment.adjustmentNumber} - ${adjustment.reason}`,
            status: 'POSTED',
            sourceType: 'ADJUSTMENT',
            sourceId: adjustment.id,
            postedBy: userId,
            postedAt: new Date(),
            lines: {
              create: netValue >= 0
                ? [
                    {
                      accountId: postingRules.inventoryAccountId,
                      debit: Math.abs(netValue),
                      credit: 0,
                      description: 'Inventory increase',
                    },
                    {
                      accountId: postingRules.expenseAccountId!,
                      debit: 0,
                      credit: Math.abs(netValue),
                      description: 'Adjustment expense',
                    },
                  ]
                : [
                    {
                      accountId: postingRules.expenseAccountId!,
                      debit: Math.abs(netValue),
                      credit: 0,
                      description: 'Adjustment expense',
                    },
                    {
                      accountId: postingRules.inventoryAccountId,
                      debit: 0,
                      credit: Math.abs(netValue),
                      description: 'Inventory decrease',
                    },
                  ],
            },
          },
          include: {
            lines: {
              include: {
                account: true,
              },
            },
          },
        });

        // Update adjustment status
        const updatedAdjustment = await tx.erpInventoryAdjustment.update({
          where: { id: adjustmentId },
          data: {
            status: 'POSTED',
            postedAt: new Date(),
            // Note: approvedBy is already set during approval workflow
          },
        });

        // Refresh stock balance
        await this.refreshStockBalance(tx, adjustment.organizationId);

        this.logger.info('Adjustment posted successfully', {
          adjustmentId,
          adjustmentNumber: adjustment.adjustmentNumber,
          netValue,
        });

        return { adjustment: updatedAdjustment, journal };
      },
      { isolationLevel: 'Serializable' }
    );
  }

  /**
   * Post return disposition
   * Creates inventory ledger entries based on disposition (RESTOCK/REJECT/DESTROY)
   * 
   * @param returnId - Return ID to post
   * @param userId - User performing the posting
   * @returns Posted return
   */
  async postReturn(returnId: string, userId: string) {
    return this.executeWithTransaction(
      'postReturn',
      async (tx) => {
        const returnRecord = await tx.erpReturn.findUnique({
          where: { id: returnId },
          include: {
            dispositions: {
              include: {
                returnLine: {
                  include: {
                    item: true,
                  },
                },
                lot: true,
              },
            },
          },
        });

        if (!returnRecord) {
          throw new Error(`Return not found: ${returnId}`);
        }

        if (returnRecord.status === 'POSTED') {
          throw new Error(`Return ${returnRecord.returnNumber} is already posted`);
        }

        // Validate warehouse exists before processing
        if (!returnRecord.warehouseId) {
          throw new Error(`Return ${returnRecord.returnNumber} has no warehouse assigned`);
        }

        // Process each disposition
        for (const disposition of returnRecord.dispositions) {
          let transactionType: ErpInventoryTransactionType;
          if (disposition.disposition === 'RESTOCK') {
            transactionType = 'RETURN';
          } else if (disposition.disposition === 'REJECT') {
            // Rejected returns are treated as destruction in ledger
            transactionType = 'DESTRUCTION';
          } else {
            transactionType = 'DESTRUCTION';
          }

          const quantityDelta = disposition.disposition === 'RESTOCK' ? disposition.quantity : -disposition.quantity;

          await tx.erpInventoryLedger.create({
            data: {
              organizationId: returnRecord.organizationId,
              itemId: disposition.returnLine.itemId,
              lotId: disposition.lotId,
              warehouseId: returnRecord.warehouseId, // Now validated above
              locationId: disposition.locationId,
              transactionType: transactionType,
              quantityDelta,
              unitCost: disposition.unitCost,
              totalValue: quantityDelta * disposition.unitCost,
              sourceType: 'RETURN',
              sourceId: returnRecord.id,
              userId,
              timestamp: returnRecord.returnDate,
              notes: `Disposition: ${disposition.disposition}`,
            },
          });
        }

        // Update return status
        const updatedReturn = await tx.erpReturn.update({
          where: { id: returnId },
          data: {
            status: 'POSTED',
            postedAt: new Date(),
            postedBy: userId,
          },
        });

        // Refresh stock balance
        await this.refreshStockBalance(tx, returnRecord.organizationId);

        this.logger.info('Return posted successfully', {
          returnId,
          returnNumber: returnRecord.returnNumber,
          dispositions: returnRecord.dispositions.length,
        });

        return updatedReturn;
      },
      { isolationLevel: 'Serializable' }
    );
  }

  /**
   * Refresh materialized view for stock balance
   * 
   * @param tx - Transaction client
   * @param organizationId - Organization ID
   */
  private async refreshStockBalance(
    tx: Prisma.TransactionClient,
    organizationId: string
  ): Promise<void> {
    // PostgreSQL REFRESH MATERIALIZED VIEW doesn't support WHERE clause
    // This refreshes the entire view. For production, consider:
    // - Partial refresh with incremental maintenance triggers
    // - Separate MVs per organization
    // - Background job for periodic refresh
    await tx.$executeRaw`
      REFRESH MATERIALIZED VIEW CONCURRENTLY erp_stock_balance_mv
    `;

    this.logger.debug('Stock balance refreshed', { organizationId });
  }
}
