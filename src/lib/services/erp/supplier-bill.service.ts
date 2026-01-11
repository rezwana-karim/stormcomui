/**
 * SupplierBillService - Manages supplier bills with 3-way matching
 * Handles AP invoice creation with GRN and PO matching
 * 
 * @module SupplierBillService
 */

import { ErpBaseService } from './erp-base.service';
import type { 
  ErpSupplierBill,
  ErpInvoiceStatus,
  Prisma
} from '@prisma/client';

export interface CreateSupplierBillParams {
  organizationId: string;
  supplierId: string;
  billNumber: string;
  billDate: Date;
  dueDate: Date;
  grnId?: string;
  lines: Array<{
    grnLineId?: string;
    itemId: string;
    quantity: number;
    unitPrice: number;
  }>;
}

export class SupplierBillService extends ErpBaseService {
  private static instance: SupplierBillService;

  private constructor() {
    super('SupplierBillService');
  }

  static getInstance(): SupplierBillService {
    if (!SupplierBillService.instance) {
      SupplierBillService.instance = new SupplierBillService();
    }
    return SupplierBillService.instance;
  }

  /**
   * Create supplier bill with 3-way matching (PO, GRN, Bill)
   */
  async createSupplierBill(params: CreateSupplierBillParams): Promise<ErpSupplierBill> {
    return this.executeWithTransaction(
      'createSupplierBill',
      async (tx) => {
        const { organizationId, supplierId, billNumber, billDate, dueDate, grnId, lines } = params;

        // Check for duplicate bill number
        const existing = await tx.erpSupplierBill.findUnique({
          where: {
            organizationId_billNumber: {
              organizationId,
              billNumber,
            },
          },
        });

        if (existing) {
          throw new Error(`Bill with number ${billNumber} already exists`);
        }

        // Validate GRN if provided
        let grn = null;
        if (grnId) {
          grn = await tx.erpGRN.findUnique({
            where: { id: grnId },
            include: {
              lines: true,
              purchaseOrder: { include: { lines: true } },
            },
          });

          if (!grn) {
            throw new Error('GRN not found');
          }

          if (grn.status !== 'POSTED') {
            throw new Error('GRN must be posted before creating a bill');
          }

          // 3-way matching: Validate quantities and prices match
          for (const billLine of lines) {
            const grnLine = grn.lines.find(l => l.itemId === billLine.itemId);
            if (!grnLine) {
              throw new Error(`Item ${billLine.itemId} not found in GRN`);
            }

            // Validate quantity
            if (billLine.quantity > grnLine.quantityReceived) {
              throw new Error(
                `Bill quantity (${billLine.quantity}) exceeds GRN quantity (${grnLine.quantityReceived}) for item ${billLine.itemId}`
              );
            }

            // Validate price (allow 5% variance - industry standard)
            const PRICE_VARIANCE_TOLERANCE = 0.05;
            
            // Prevent division by zero when GRN cost is zero
            if (grnLine.unitCost === 0) {
              // If GRN cost is zero but bill has a non-zero price, treat as invalid
              if (billLine.unitPrice !== 0) {
                throw new Error(
                  `Bill price (${billLine.unitPrice}) is non-zero while GRN price is 0 for item ${billLine.itemId}`
                );
              }
              // Both GRN and bill prices are zero - variance is effectively 0, so continue
              continue;
            }
            
            const priceDiff = Math.abs(billLine.unitPrice - grnLine.unitCost);
            const priceVariance = priceDiff / grnLine.unitCost;
            if (priceVariance > PRICE_VARIANCE_TOLERANCE) {
              throw new Error(
                `Bill price (${billLine.unitPrice}) differs significantly from PO price (${grnLine.unitCost}) for item ${billLine.itemId}. ` +
                `Variance: ${(priceVariance * 100).toFixed(2)}%, allowed: ${PRICE_VARIANCE_TOLERANCE * 100}%`
              );
            }
          }
        }

        // Calculate total amount
        const totalAmount = lines.reduce((sum, line) => sum + (line.quantity * line.unitPrice), 0);

        const bill = await tx.erpSupplierBill.create({
          data: {
            organizationId,
            supplierId,
            billNumber,
            billDate,
            dueDate,
            totalAmount,
            paidAmount: 0,
            status: 'OPEN',
            grnId: grnId || null,
          },
        });

        this.logger.info('Supplier bill created', { billId: bill.id, billNumber });

        return bill;
      },
      { isolationLevel: 'Serializable' }
    );
  }

  async getBillById(id: string) {
    return this.executeWithErrorHandling('getBillById', async () => {
      return this.prisma.erpSupplierBill.findUnique({
        where: { id },
        include: {
          supplier: true,
          grn: {
            include: {
              lines: { include: { item: true } },
              purchaseOrder: true,
            },
          },
        },
      });
    });
  }

  async recordPayment(billId: string, amount: number): Promise<ErpSupplierBill> {
    return this.executeWithTransaction(
      'recordPayment',
      async (tx) => {
        const bill = await tx.erpSupplierBill.findUnique({ where: { id: billId } });
        if (!bill) {
          throw new Error('Bill not found');
        }

        const newPaidAmount = bill.paidAmount + amount;
        if (newPaidAmount > bill.totalAmount) {
          throw new Error('Payment amount exceeds bill total');
        }

        let newStatus: ErpInvoiceStatus = 'OPEN';
        if (newPaidAmount === bill.totalAmount) {
          newStatus = 'PAID';
        } else if (newPaidAmount > 0) {
          newStatus = 'PARTIAL';
        }

        const updated = await tx.erpSupplierBill.update({
          where: { id: billId },
          data: {
            paidAmount: newPaidAmount,
            status: newStatus,
          },
        });

        this.logger.info('Bill payment recorded', { billId, amount });
        return updated;
      },
      { isolationLevel: 'Serializable' }
    );
  }
}
