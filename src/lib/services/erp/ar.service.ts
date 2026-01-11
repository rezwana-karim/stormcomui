/**
 * ARService - Accounts Receivable management
 * Handles customer invoices, payments, credit control, and aging
 * 
 * @module ARService
 */

import { ErpBaseService } from './erp-base.service';
import type { ErpARInvoice, ErpInvoiceStatus, Prisma } from '@prisma/client';

export interface CreateARInvoiceParams {
  organizationId: string;
  customerId?: string;
  customerName: string;
  invoiceNumber: string;
  invoiceDate: Date;
  dueDate: Date;
  totalAmount: number;
  shipmentId?: string;
}

export interface AgingReport {
  customerId: string | null;
  customerName: string;
  current: number;
  days30to60: number;
  days60to90: number;
  over90Days: number;
  totalOutstanding: number;
}

export class ARService extends ErpBaseService {
  private static instance: ARService;

  private constructor() {
    super('ARService');
  }

  static getInstance(): ARService {
    if (!ARService.instance) {
      ARService.instance = new ARService();
    }
    return ARService.instance;
  }

  async createInvoice(params: CreateARInvoiceParams): Promise<ErpARInvoice> {
    return this.executeWithTransaction('createInvoice', async (tx) => {
      const existing = await tx.erpARInvoice.findUnique({
        where: {
          organizationId_invoiceNumber: {
            organizationId: params.organizationId,
            invoiceNumber: params.invoiceNumber,
          },
        },
      });

      if (existing) {
        throw new Error(`AR Invoice ${params.invoiceNumber} already exists`);
      }

      const invoice = await tx.erpARInvoice.create({
        data: {
          organizationId: params.organizationId,
          customerId: params.customerId || null,
          customerName: params.customerName,
          invoiceNumber: params.invoiceNumber,
          invoiceDate: params.invoiceDate,
          dueDate: params.dueDate,
          totalAmount: params.totalAmount,
          paidAmount: 0,
          status: 'OPEN',
          shipmentId: params.shipmentId || null,
        },
      });

      this.logger.info('AR invoice created', { invoiceId: invoice.id });
      return invoice;
    }, { isolationLevel: 'Serializable' });
  }

  async recordPayment(invoiceId: string, amount: number): Promise<ErpARInvoice> {
    return this.executeWithTransaction('recordPayment', async (tx) => {
      const invoice = await tx.erpARInvoice.findUnique({ where: { id: invoiceId } });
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

      const updated = await tx.erpARInvoice.update({
        where: { id: invoiceId },
        data: { paidAmount: newPaidAmount, status },
      });

      this.logger.info('AR payment recorded', { invoiceId, amount });
      return updated;
    }, { isolationLevel: 'Serializable' });
  }

  async getAgingReport(organizationId: string): Promise<AgingReport[]> {
    return this.executeWithErrorHandling('getAgingReport', async () => {
      const invoices = await this.prisma.erpARInvoice.findMany({
        where: {
          organizationId,
          status: { in: ['OPEN', 'PARTIAL', 'OVERDUE'] },
        },
      });

      const customerMap = new Map<string, AgingReport>();
      const today = new Date();

      for (const invoice of invoices) {
        const daysOverdue = Math.floor((today.getTime() - invoice.dueDate.getTime()) / (1000 * 60 * 60 * 24));
        const outstanding = invoice.totalAmount - invoice.paidAmount;

        const customerKey = invoice.customerId || invoice.customerName;
        if (!customerMap.has(customerKey)) {
          customerMap.set(customerKey, {
            customerId: invoice.customerId,
            customerName: invoice.customerName,
            current: 0,
            days30to60: 0,
            days60to90: 0,
            over90Days: 0,
            totalOutstanding: 0,
          });
        }

        const report = customerMap.get(customerKey)!;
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

      return Array.from(customerMap.values());
    });
  }

  async checkCreditLimit(customerId: string, requestedAmount: number): Promise<{ approved: boolean; reason?: string }> {
    return this.executeWithErrorHandling('checkCreditLimit', async () => {
      const openInvoices = await this.prisma.erpARInvoice.findMany({
        where: {
          customerId,
          status: { in: ['OPEN', 'PARTIAL', 'OVERDUE'] },
        },
      });

      // Simple credit check (in production, would use customer credit limit)
      const overdueInvoices = openInvoices.filter(inv => new Date() > inv.dueDate);
      
      if (overdueInvoices.length > 0) {
        return { approved: false, reason: 'Customer has overdue invoices' };
      }

      return { approved: true };
    });
  }
}
