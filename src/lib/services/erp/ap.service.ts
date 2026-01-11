/**
 * APService - Accounts Payable management
 * Handles supplier invoices, payments, and aging reports
 * 
 * @module APService
 */

import { ErpBaseService } from './erp-base.service';
import type { ErpAPInvoice, ErpInvoiceStatus, Prisma } from '@prisma/client';

export interface CreateAPInvoiceParams {
  organizationId: string;
  supplierId: string;
  invoiceNumber: string;
  invoiceDate: Date;
  dueDate: Date;
  totalAmount: number;
  grnId?: string;
}

export interface AgingReport {
  supplierId: string;
  supplierName: string;
  current: number;      // 0-30 days
  days30to60: number;   // 31-60 days
  days60to90: number;   // 61-90 days
  over90Days: number;   // >90 days
  totalOutstanding: number;
}

export class APService extends ErpBaseService {
  private static instance: APService;

  private constructor() {
    super('APService');
  }

  static getInstance(): APService {
    if (!APService.instance) {
      APService.instance = new APService();
    }
    return APService.instance;
  }

  async createInvoice(params: CreateAPInvoiceParams): Promise<ErpAPInvoice> {
    return this.executeWithTransaction('createInvoice', async (tx) => {
      const existing = await tx.erpAPInvoice.findUnique({
        where: {
          organizationId_invoiceNumber: {
            organizationId: params.organizationId,
            invoiceNumber: params.invoiceNumber,
          },
        },
      });

      if (existing) {
        throw new Error(`AP Invoice ${params.invoiceNumber} already exists`);
      }

      const invoice = await tx.erpAPInvoice.create({
        data: {
          organizationId: params.organizationId,
          supplierId: params.supplierId,
          invoiceNumber: params.invoiceNumber,
          invoiceDate: params.invoiceDate,
          dueDate: params.dueDate,
          totalAmount: params.totalAmount,
          paidAmount: 0,
          status: 'OPEN',
          grnId: params.grnId || null,
        },
      });

      this.logger.info('AP invoice created', { invoiceId: invoice.id });
      return invoice;
    }, { isolationLevel: 'Serializable' });
  }

  async recordPayment(invoiceId: string, amount: number): Promise<ErpAPInvoice> {
    return this.executeWithTransaction('recordPayment', async (tx) => {
      const invoice = await tx.erpAPInvoice.findUnique({ where: { id: invoiceId } });
      if (!invoice) {
        throw new Error('Invoice not found');
      }

      const newPaidAmount = invoice.paidAmount + amount;
      if (newPaidAmount > invoice.totalAmount) {
        throw new Error('Payment exceeds invoice amount');
      }

      let status: ErpInvoiceStatus = 'OPEN';
      if (newPaidAmount === invoice.totalAmount) {
        status = 'PAID';
      } else if (newPaidAmount > 0) {
        status = 'PARTIAL';
      }

      const updated = await tx.erpAPInvoice.update({
        where: { id: invoiceId },
        data: { paidAmount: newPaidAmount, status },
      });

      this.logger.info('AP payment recorded', { invoiceId, amount });
      return updated;
    }, { isolationLevel: 'Serializable' });
  }

  async getAgingReport(organizationId: string): Promise<AgingReport[]> {
    return this.executeWithErrorHandling('getAgingReport', async () => {
      const invoices = await this.prisma.erpAPInvoice.findMany({
        where: {
          organizationId,
          status: { in: ['OPEN', 'PARTIAL', 'OVERDUE'] },
        },
        include: { supplier: true },
      });

      const supplierMap = new Map<string, AgingReport>();
      const today = new Date();

      for (const invoice of invoices) {
        const daysOverdue = Math.floor((today.getTime() - invoice.dueDate.getTime()) / (1000 * 60 * 60 * 24));
        const outstanding = invoice.totalAmount - invoice.paidAmount;

        if (!supplierMap.has(invoice.supplierId)) {
          supplierMap.set(invoice.supplierId, {
            supplierId: invoice.supplierId,
            supplierName: invoice.supplier.name,
            current: 0,
            days30to60: 0,
            days60to90: 0,
            over90Days: 0,
            totalOutstanding: 0,
          });
        }

        const report = supplierMap.get(invoice.supplierId)!;
        report.totalOutstanding += outstanding;

        // Handle aging buckets - only include overdue invoices
        // Invoices not yet due (daysOverdue < 0) are not included in aging buckets
        if (daysOverdue < 0) {
          // Invoice not yet due - no aging bucket assignment
        } else if (daysOverdue <= 30) {
          report.current += outstanding;
        } else if (daysOverdue <= 60) {
          report.days30to60 += outstanding;
        } else if (daysOverdue <= 90) {
          report.days60to90 += outstanding;
        } else {
          report.over90Days += outstanding;
        }
      }

      return Array.from(supplierMap.values());
    });
  }
}
