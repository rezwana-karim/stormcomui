/**
 * POSService - Point of Sale transaction processing
 * Manages POS sales, voids, and cashier shift operations
 * 
 * @module POSService
 */

import { ErpBaseService } from '../erp/erp-base.service';
import type { Prisma } from '@prisma/client';

/**
 * Sale processing parameters
 */
export interface ProcessSaleParams {
  organizationId: string;
  storeId: string;
  shiftId: string;
  customerId?: string;
  prescriptionId?: string;
  items: Array<{
    itemId: string;
    lotId: string;
    quantity: number;
    unitPrice: number;
    discountAmount?: number;
  }>;
  paymentMethod: string;
  paymentAmount: number;
  taxRate?: number;
}

/**
 * Shift opening parameters
 */
export interface OpenShiftParams {
  organizationId: string;
  storeId: string;
  warehouseId: string;
  cashierId: string;
  openingCash: number;
}

/**
 * Shift closing parameters
 */
export interface CloseShiftParams {
  shiftId: string;
  closingCash: number;
  notes?: string;
}

/**
 * POSService handles point-of-sale operations
 * Integrates with inventory ledger for real-time stock deduction
 */
export class POSService extends ErpBaseService {
  private static instance: POSService;

  private constructor() {
    super('POSService');
  }

  /**
   * Get singleton instance
   */
  static getInstance(): POSService {
    if (!POSService.instance) {
      POSService.instance = new POSService();
    }
    return POSService.instance;
  }

  /**
   * Process a POS sale transaction
   * Creates transaction, deducts inventory, and updates shift totals
   * 
   * @param data - Sale processing parameters
   * @returns Created transaction with line items
   * 
   * @example
   * ```typescript
   * const transaction = await posService.processSale({
   *   organizationId: 'org_123',
   *   storeId: 'store_456',
   *   shiftId: 'shift_789',
   *   items: [
   *     {
   *       itemId: 'item_001',
   *       lotId: 'lot_001',
   *       quantity: 2,
   *       unitPrice: 25.00,
   *       discountAmount: 5.00
   *     }
   *   ],
   *   paymentMethod: 'CASH',
   *   paymentAmount: 50.00
   * });
   * ```
   */
  async processSale(data: ProcessSaleParams) {
    return this.executeWithTransaction(
      'processSale',
      async (tx) => {
        const { 
          organizationId, 
          storeId, 
          shiftId, 
          customerId, 
          prescriptionId, 
          items, 
          paymentMethod, 
          paymentAmount,
          taxRate = 0.1 // Default 10% tax, should be loaded from store config
        } = data;

        // 1. Validate shift is open
        const shift = await tx.posCashierShift.findUnique({
          where: { id: shiftId },
        });

        if (!shift) {
          throw new Error(`Shift not found: ${shiftId}`);
        }

        if (shift.status !== 'OPEN') {
          throw new Error(`Shift ${shift.shiftNumber} is not open (status: ${shift.status})`);
        }

        // 2. Validate stock and expiry for each item
        // Also collect expiry dates for transaction lines
        const itemsWithExpiry: Array<{
          itemId: string;
          lotId: string;
          quantity: number;
          unitPrice: number;
          discountAmount: number;
          expiryDate: Date;
        }> = [];

        for (const item of items) {
          const lot = await tx.erpLot.findUnique({
            where: { id: item.lotId },
            select: {
              id: true,
              lotNumber: true,
              expiryDate: true,
              status: true,
            },
          });

          if (!lot) {
            throw new Error(`Lot not found for item ${item.itemId}`);
          }

          if (lot.status !== 'RELEASED') {
            throw new Error(`Lot ${lot.lotNumber} is not in RELEASED status`);
          }

          if (lot.expiryDate < new Date()) {
            throw new Error(`Lot ${lot.lotNumber} is expired`);
          }

          // Check stock availability
          const balance = await tx.erpStockBalance.findFirst({
            where: {
              organizationId,
              lotId: item.lotId,
              warehouseId: shift.warehouseId,
              status: 'RELEASED',
            },
            select: {
              quantity: true,
            },
          });

          if (!balance || balance.quantity < item.quantity) {
            throw new Error(
              `Insufficient stock for item ${item.itemId}: ` +
              `requested ${item.quantity}, available ${balance?.quantity || 0}`
            );
          }

          // Store item with expiry date
          itemsWithExpiry.push({
            itemId: item.itemId,
            lotId: item.lotId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            discountAmount: item.discountAmount || 0,
            expiryDate: lot.expiryDate,
          });
        }

        // 3. Calculate totals
        const subtotal = itemsWithExpiry.reduce(
          (sum, item) => sum + item.quantity * item.unitPrice,
          0
        );
        const discountAmount = itemsWithExpiry.reduce(
          (sum, item) => sum + item.discountAmount,
          0
        );
        const taxAmount = (subtotal - discountAmount) * taxRate;
        const totalAmount = subtotal - discountAmount + taxAmount;

        // 4. Validate payment
        if (paymentAmount < totalAmount) {
          throw new Error(
            `Insufficient payment: total ${totalAmount.toFixed(2)}, received ${paymentAmount.toFixed(2)}`
          );
        }

        // 5. Generate transaction number
        const transactionNumber = `POS-${shift.shiftNumber}-${Date.now()}`;

        // 6. Create POS transaction
        const transaction = await tx.posTransaction.create({
          data: {
            organizationId,
            storeId,
            shiftId,
            transactionNumber,
            customerId,
            prescriptionId,
            transactionDate: new Date(),
            subtotal,
            taxAmount,
            discountAmount,
            totalAmount,
            paymentMethod,
            status: 'COMPLETED',
            receiptPrinted: false,
            lines: {
              create: itemsWithExpiry.map((item) => ({
                itemId: item.itemId,
                lotId: item.lotId,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                discountAmount: item.discountAmount,
                totalPrice: item.quantity * item.unitPrice - item.discountAmount,
                expiryDateAtSale: item.expiryDate, // Include expiry date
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

        // 7. Create inventory ledger entries (immediate deduction)
        for (const item of itemsWithExpiry) {
          await tx.erpInventoryLedger.create({
            data: {
              organizationId,
              itemId: item.itemId,
              lotId: item.lotId,
              warehouseId: shift.warehouseId,
              locationId: null, // POS location
              transactionType: 'ISSUE',
              quantityDelta: -item.quantity,
              unitCost: item.unitPrice,
              totalValue: -item.quantity * item.unitPrice,
              sourceType: 'POS_SALE',
              sourceId: transaction.id,
              userId: shift.cashierId,
              timestamp: new Date(),
              notes: `POS Sale: ${transactionNumber}`,
            },
          });
        }

        // 8. Update shift totals
        await tx.posCashierShift.update({
          where: { id: shiftId },
          data: {
            totalSales: { increment: totalAmount },
            transactionCount: { increment: 1 },
          },
        });

        // 9. Refresh stock balance
        await this.refreshStockBalance(tx);

        this.logger.info('POS sale processed successfully', {
          transactionNumber,
          totalAmount,
          items: items.length,
        });

        return transaction;
      },
      { isolationLevel: 'RepeatableRead' }
    );
  }

  /**
   * Void a POS transaction
   * Requires manager approval, reverses inventory and shift totals
   * 
   * @param transactionId - Transaction ID to void
   * @param userId - Manager user ID approving the void
   * @param reason - Reason for voiding
   * @returns Voided transaction
   */
  async voidTransaction(transactionId: string, userId: string, reason: string) {
    return this.executeWithTransaction(
      'voidTransaction',
      async (tx) => {
        const transaction = await tx.posTransaction.findUnique({
          where: { id: transactionId },
          include: {
            lines: true,
            shift: true,
          },
        });

        if (!transaction) {
          throw new Error(`Transaction not found: ${transactionId}`);
        }

        if (transaction.status === 'VOIDED') {
          throw new Error(`Transaction ${transaction.transactionNumber} is already voided`);
        }

        // 1. Reverse inventory ledger entries
        const originalEntries = await tx.erpInventoryLedger.findMany({
          where: {
            sourceType: 'POS_SALE',
            sourceId: transactionId,
          },
        });

        for (const entry of originalEntries) {
          await tx.erpInventoryLedger.create({
            data: {
              organizationId: entry.organizationId,
              itemId: entry.itemId,
              lotId: entry.lotId,
              warehouseId: entry.warehouseId,
              locationId: entry.locationId,
              transactionType: 'ADJUSTMENT',
              quantityDelta: -entry.quantityDelta, // Reverse
              unitCost: entry.unitCost,
              totalValue: -entry.totalValue,
              sourceType: 'POS_VOID',
              sourceId: transactionId,
              userId,
              timestamp: new Date(),
              notes: `Void of ${transaction.transactionNumber}: ${reason}`,
            },
          });
        }

        // 2. Update transaction status
        const voidedTransaction = await tx.posTransaction.update({
          where: { id: transactionId },
          data: {
            status: 'VOIDED',
            voidedAt: new Date(),
            voidedBy: userId,
            voidReason: reason,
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

        // 3. Update shift totals
        await tx.posCashierShift.update({
          where: { id: transaction.shiftId },
          data: {
            totalSales: { decrement: transaction.totalAmount },
            transactionCount: { decrement: 1 },
            voidedTransactionCount: { increment: 1 },
          },
        });

        // 4. Refresh stock balance
        await this.refreshStockBalance(tx);

        this.logger.info('Transaction voided successfully', {
          transactionNumber: transaction.transactionNumber,
          reason,
          voidedBy: userId,
        });

        return voidedTransaction;
      },
      { isolationLevel: 'RepeatableRead' }
    );
  }

  /**
   * Open a cashier shift
   * 
   * @param data - Shift opening parameters
   * @returns Created shift
   */
  async openShift(data: OpenShiftParams) {
    return this.executeWithErrorHandling('openShift', async () => {
      const { organizationId, storeId, warehouseId, cashierId, openingCash } = data;

      // Check for existing open shift for this cashier
      const existingShift = await this.prisma.posCashierShift.findFirst({
        where: {
          organizationId,
          cashierId,
          status: 'OPEN',
        },
      });

      if (existingShift) {
        throw new Error(`Cashier already has an open shift: ${existingShift.shiftNumber}`);
      }

      // Generate shift number
      const shiftCount = await this.prisma.posCashierShift.count({
        where: {
          organizationId,
          storeId,
        },
      });
      const shiftNumber = `SH-${storeId.slice(-4)}-${(shiftCount + 1).toString().padStart(6, '0')}`;

      const shift = await this.prisma.posCashierShift.create({
        data: {
          organizationId,
          storeId,
          warehouseId,
          cashierId,
          shiftNumber,
          openedAt: new Date(),
          openingCash,
          totalSales: 0,
          transactionCount: 0,
          voidedTransactionCount: 0,
          status: 'OPEN',
        },
      });

      this.logger.info('Shift opened', {
        shiftNumber,
        cashierId,
        openingCash,
      });

      return shift;
    });
  }

  /**
   * Close a cashier shift with reconciliation
   * 
   * @param data - Shift closing parameters
   * @returns Closed shift with variance
   */
  async closeShift(data: CloseShiftParams) {
    return this.executeWithTransaction(
      'closeShift',
      async (tx) => {
        const { shiftId, closingCash, notes } = data;

        const shift = await tx.posCashierShift.findUnique({
          where: { id: shiftId },
        });

        if (!shift) {
          throw new Error(`Shift not found: ${shiftId}`);
        }

        if (shift.status !== 'OPEN') {
          throw new Error(`Shift ${shift.shiftNumber} is not open`);
        }

        // Calculate expected cash
        const expectedCash = shift.openingCash + shift.totalSales;
        const cashVariance = closingCash - expectedCash;

        // Close shift
        const closedShift = await tx.posCashierShift.update({
          where: { id: shiftId },
          data: {
            closedAt: new Date(),
            closingCash,
            expectedCash,
            cashVariance,
            status: 'CLOSED',
            notes,
          },
        });

        this.logger.info('Shift closed', {
          shiftNumber: shift.shiftNumber,
          totalSales: shift.totalSales,
          cashVariance,
        });

        return closedShift;
      },
      { isolationLevel: 'RepeatableRead' }
    );
  }

  /**
   * Get current open shift for a cashier
   * 
   * @param organizationId - Organization ID
   * @param cashierId - Cashier user ID
   * @returns Current open shift or null
   */
  async getCurrentShift(organizationId: string, cashierId: string) {
    return this.executeWithErrorHandling('getCurrentShift', async () => {
      return this.prisma.posCashierShift.findFirst({
        where: {
          organizationId,
          cashierId,
          status: 'OPEN',
        },
        include: {
          transactions: {
            take: 10,
            orderBy: { transactionDate: 'desc' },
          },
        },
      });
    });
  }

  /**
   * Refresh stock balance materialized view
   */
  private async refreshStockBalance(tx: Prisma.TransactionClient): Promise<void> {
    await tx.$executeRaw`
      REFRESH MATERIALIZED VIEW CONCURRENTLY erp_stock_balance_mv
    `;
  }
}
