# AR, AP, Payment, and Bank Account API Implementation Plan

## Executive Summary

This document provides a comprehensive implementation guide for Accounts Receivable (AR), Accounts Payable (AP), Payment, and Bank Account management APIs for the StormCom ERP system. The implementation leverages existing services (`ARService`, `APService`) and follows established patterns from shipment/GRN posting.

---

## Current State Analysis

### ✅ Existing Infrastructure

**Database Models** (All models exist in `prisma/schema.prisma`):
- `ErpARInvoice` - Customer invoices linked to shipments
- `ErpAPInvoice` - Supplier invoices linked to GRNs
- `ErpPayment` - Payment transactions (AR/AP/Generic)
- `ErpBankAccount` - Bank accounts with GL integration

**Existing Services**:
- ✅ `ARService` (`src/lib/services/erp/ar.service.ts`) - Has:
  - `createInvoice()` - Creates AR invoice
  - `recordPayment()` - Records payment against AR invoice
  - `getAgingReport()` - Generates AR aging report
  - `checkCreditLimit()` - Credit limit validation
  
- ✅ `APService` (`src/lib/services/erp/ap.service.ts`) - Has:
  - `createInvoice()` - Creates AP invoice
  - `recordPayment()` - Records payment against AP invoice
  - `getAgingReport()` - Generates AP aging report

- ✅ `PostingService` - Handles GL journal automation (shipments create AR invoices)
- ✅ `GLJournalService` - Manual journal entry creation

**Enums**:
```prisma
enum ErpInvoiceStatus {
  OPEN, PARTIAL, PAID, OVERDUE, WRITTEN_OFF
}

enum ErpPaymentMethod {
  CASH, CHECK, BANK_TRANSFER, CREDIT_CARD, MOBILE_MONEY
}
```

**Permissions** (Existing in `src/lib/permissions.ts`):
- ✅ `accounting:*` (OWNER)
- ✅ `accounting:read`, `accounting:create`, `accounting:update` (ADMIN)
- ✅ `journals:*` (OWNER)
- ✅ `journals:read`, `journals:create`, `journals:post` (ADMIN)

**API Middleware** (`src/lib/api-middleware.ts`):
- ✅ `apiHandler()` - Wraps routes with auth + permission checks
- ✅ `createSuccessResponse()`, `createErrorResponse()`
- ✅ `parsePaginationParams()`

---

## Implementation Plan

### Phase 1: Extend Validation Schemas

**File**: `src/lib/validations/erp.validation.ts`

Add the following schemas:

```typescript
// ============================================================================
// AR/AP INVOICE SCHEMAS
// ============================================================================

// AR Invoice Creation (manual - auto created by shipment posting)
export const createARInvoiceSchema = z.object({
  organizationId: organizationIdSchema,
  customerId: z.string().cuid().optional(),
  customerName: z.string().min(1).max(255),
  invoiceNumber: z.string().min(1).max(50),
  invoiceDate: z.string().datetime(),
  dueDate: z.string().datetime(),
  totalAmount: z.number().min(0),
  shipmentId: z.string().cuid().optional(),
});

// AP Invoice Creation (manual - auto created by GRN posting)
export const createAPInvoiceSchema = z.object({
  organizationId: organizationIdSchema,
  supplierId: z.string().cuid(),
  invoiceNumber: z.string().min(1).max(50),
  invoiceDate: z.string().datetime(),
  dueDate: z.string().datetime(),
  totalAmount: z.number().min(0),
  grnId: z.string().cuid().optional(),
});

// Invoice Filters
export const invoiceFiltersSchema = z.object({
  status: z.enum(['OPEN', 'PARTIAL', 'PAID', 'OVERDUE', 'WRITTEN_OFF']).optional(),
  customerId: z.string().cuid().optional(),
  supplierId: z.string().cuid().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  search: z.string().optional(),
});

// Record Payment Against Invoice
export const recordInvoicePaymentSchema = z.object({
  amount: z.number().min(0),
  paymentMethod: z.enum(['CASH', 'CHECK', 'BANK_TRANSFER', 'CREDIT_CARD', 'MOBILE_MONEY']),
  paymentDate: z.string().datetime(),
  bankAccountId: z.string().cuid().optional(),
  notes: z.string().max(500).optional(),
});

// ============================================================================
// PAYMENT SCHEMAS
// ============================================================================

// Generic Payment Creation
export const createPaymentApiSchema = z.object({
  organizationId: organizationIdSchema,
  paymentNumber: z.string().min(1).max(50).optional(),
  paymentDate: z.string().datetime(),
  paymentMethod: z.enum(['CASH', 'CHECK', 'BANK_TRANSFER', 'CREDIT_CARD', 'MOBILE_MONEY']),
  amount: z.number().min(0.01),
  bankAccountId: z.string().cuid().optional(),
  apInvoiceId: z.string().cuid().optional(),
  arInvoiceId: z.string().cuid().optional(),
  notes: z.string().max(500).optional(),
}).refine(
  (data) => data.apInvoiceId || data.arInvoiceId,
  { message: 'Payment must be linked to either AP or AR invoice' }
).refine(
  (data) => !(data.apInvoiceId && data.arInvoiceId),
  { message: 'Payment cannot be linked to both AP and AR invoice' }
);

// Payment Filters
export const paymentFiltersSchema = z.object({
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  paymentMethod: z.enum(['CASH', 'CHECK', 'BANK_TRANSFER', 'CREDIT_CARD', 'MOBILE_MONEY']).optional(),
  bankAccountId: z.string().cuid().optional(),
  apInvoiceId: z.string().cuid().optional(),
  arInvoiceId: z.string().cuid().optional(),
  search: z.string().optional(),
});

// ============================================================================
// BANK ACCOUNT SCHEMAS
// ============================================================================

// Create Bank Account
export const createBankAccountSchema = z.object({
  organizationId: organizationIdSchema,
  accountName: z.string().min(1).max(255),
  accountNumber: z.string().min(1).max(100),
  bankName: z.string().min(1).max(255),
  glAccountId: z.string().cuid(), // Must be ASSET account type
  currentBalance: z.number().default(0),
  isActive: z.boolean().default(true),
});

// Update Bank Account
export const updateBankAccountSchema = createBankAccountSchema
  .partial()
  .omit({ organizationId: true });

// Bank Account Filters
export const bankAccountFiltersSchema = z.object({
  isActive: z.boolean().optional(),
  search: z.string().optional(),
});
```

---

### Phase 2: Extend AR/AP Services (If Needed)

**Files**: `src/lib/services/erp/ar.service.ts`, `src/lib/services/erp/ap.service.ts`

#### Additional AR Service Methods (if not present)

```typescript
// Add to ARService class
async listInvoices(
  organizationId: string,
  filters?: {
    status?: ErpInvoiceStatus[];
    customerId?: string;
    startDate?: Date;
    endDate?: Date;
  },
  pagination?: { page: number; perPage: number }
): Promise<{ invoices: ErpARInvoice[]; total: number }> {
  return this.executeWithErrorHandling('listInvoices', async () => {
    const where: Prisma.ErpARInvoiceWhereInput = {
      organizationId,
      ...(filters?.status && { status: { in: filters.status } }),
      ...(filters?.customerId && { customerId: filters.customerId }),
      ...(filters?.startDate && { invoiceDate: { gte: filters.startDate } }),
      ...(filters?.endDate && { invoiceDate: { lte: filters.endDate } }),
    };

    const [invoices, total] = await Promise.all([
      this.prisma.erpARInvoice.findMany({
        where,
        orderBy: { invoiceDate: 'desc' },
        skip: pagination ? (pagination.page - 1) * pagination.perPage : 0,
        take: pagination?.perPage,
      }),
      this.prisma.erpARInvoice.count({ where }),
    ]);

    return { invoices, total };
  });
}

async getInvoice(invoiceId: string): Promise<ErpARInvoice | null> {
  return this.executeWithErrorHandling('getInvoice', async () => {
    return this.prisma.erpARInvoice.findUnique({
      where: { id: invoiceId },
      include: {
        shipment: {
          include: {
            lines: { include: { item: true, lot: true } },
          },
        },
        payments: {
          orderBy: { paymentDate: 'desc' },
          include: { bankAccount: true },
        },
      },
    });
  });
}
```

#### Additional AP Service Methods (if not present)

```typescript
// Add to APService class
async listInvoices(
  organizationId: string,
  filters?: {
    status?: ErpInvoiceStatus[];
    supplierId?: string;
    startDate?: Date;
    endDate?: Date;
  },
  pagination?: { page: number; perPage: number }
): Promise<{ invoices: ErpAPInvoice[]; total: number }> {
  return this.executeWithErrorHandling('listInvoices', async () => {
    const where: Prisma.ErpAPInvoiceWhereInput = {
      organizationId,
      ...(filters?.status && { status: { in: filters.status } }),
      ...(filters?.supplierId && { supplierId: filters.supplierId }),
      ...(filters?.startDate && { invoiceDate: { gte: filters.startDate } }),
      ...(filters?.endDate && { invoiceDate: { lte: filters.endDate } }),
    };

    const [invoices, total] = await Promise.all([
      this.prisma.erpAPInvoice.findMany({
        where,
        include: { supplier: true },
        orderBy: { invoiceDate: 'desc' },
        skip: pagination ? (pagination.page - 1) * pagination.perPage : 0,
        take: pagination?.perPage,
      }),
      this.prisma.erpAPInvoice.count({ where }),
    ]);

    return { invoices, total };
  });
}

async getInvoice(invoiceId: string): Promise<ErpAPInvoice | null> {
  return this.executeWithErrorHandling('getInvoice', async () => {
    return this.prisma.erpAPInvoice.findUnique({
      where: { id: invoiceId },
      include: {
        supplier: true,
        grn: {
          include: {
            lines: { include: { item: true, lot: true } },
          },
        },
        payments: {
          orderBy: { paymentDate: 'desc' },
          include: { bankAccount: true },
        },
      },
    });
  });
}
```

---

### Phase 3: Create Payment Service

**File**: `src/lib/services/erp/payment.service.ts` (NEW)

```typescript
/**
 * PaymentService - Generic payment management
 * Handles payments for AR/AP invoices with GL integration
 * 
 * @module PaymentService
 */

import { ErpBaseService } from './erp-base.service';
import { ARService } from './ar.service';
import { APService } from './ap.service';
import { GLJournalService } from './gl-journal.service';
import type { ErpPayment, ErpPaymentMethod, Prisma } from '@prisma/client';

export interface CreatePaymentParams {
  organizationId: string;
  paymentNumber?: string;
  paymentDate: Date;
  paymentMethod: ErpPaymentMethod;
  amount: number;
  bankAccountId?: string;
  apInvoiceId?: string;
  arInvoiceId?: string;
  notes?: string;
}

export class PaymentService extends ErpBaseService {
  private static instance: PaymentService;

  private constructor() {
    super('PaymentService');
  }

  static getInstance(): PaymentService {
    if (!PaymentService.instance) {
      PaymentService.instance = new PaymentService();
    }
    return PaymentService.instance;
  }

  async createPayment(params: CreatePaymentParams, userId: string): Promise<ErpPayment> {
    return this.executeWithTransaction('createPayment', async (tx) => {
      const { 
        organizationId, 
        paymentDate, 
        paymentMethod, 
        amount, 
        bankAccountId,
        apInvoiceId,
        arInvoiceId,
        notes 
      } = params;

      // Generate payment number
      const paymentNumber = params.paymentNumber || await this.generatePaymentNumber(tx, organizationId);

      // Validate bank account if provided
      if (bankAccountId) {
        const bankAccount = await tx.erpBankAccount.findUnique({
          where: { id: bankAccountId },
          include: { glAccount: true },
        });
        
        if (!bankAccount) {
          throw new Error('Bank account not found');
        }
        
        if (!bankAccount.isActive) {
          throw new Error('Bank account is inactive');
        }
      }

      // Create payment record
      const payment = await tx.erpPayment.create({
        data: {
          organizationId,
          paymentNumber,
          paymentDate,
          paymentMethod,
          amount,
          bankAccountId: bankAccountId || null,
          apInvoiceId: apInvoiceId || null,
          arInvoiceId: arInvoiceId || null,
          notes: notes || null,
        },
      });

      // Update invoice status (AP or AR)
      if (apInvoiceId) {
        const apService = APService.getInstance();
        await apService.recordPayment(apInvoiceId, amount);
        
        // Create GL Journal: Dr AP / Cr Bank (or Cash)
        await this.createAPPaymentJournal(tx, payment, userId);
      } else if (arInvoiceId) {
        const arService = ARService.getInstance();
        await arService.recordPayment(arInvoiceId, amount);
        
        // Create GL Journal: Dr Bank (or Cash) / Cr AR
        await this.createARPaymentJournal(tx, payment, userId);
      }

      this.logger.info('Payment created', { paymentId: payment.id, paymentNumber });
      return payment;
    }, { isolationLevel: 'Serializable' });
  }

  private async createAPPaymentJournal(
    tx: Prisma.TransactionClient, 
    payment: ErpPayment, 
    userId: string
  ): Promise<void> {
    // Get posting rules
    const postingRules = await tx.erpPostingRule.findFirst({
      where: {
        organizationId: payment.organizationId,
        eventType: 'AP_PAYMENT',
        isActive: true,
      },
    });

    if (!postingRules) {
      throw new Error('Posting rules not configured for AP payments');
    }

    const apInvoice = await tx.erpAPInvoice.findUnique({
      where: { id: payment.apInvoiceId! },
      include: { supplier: true },
    });

    // Dr: Accounts Payable (reduce liability)
    // Cr: Bank/Cash (reduce asset)
    const glService = GLJournalService.getInstance();
    await glService.createJournal({
      organizationId: payment.organizationId,
      journalDate: payment.paymentDate,
      description: `AP Payment ${payment.paymentNumber} - ${apInvoice?.supplier.name || 'Supplier'}`,
      sourceType: 'AP_PAYMENT',
      sourceId: payment.id,
      lines: [
        {
          accountId: postingRules.apAccountId!, // Dr AP (reduce liability)
          debit: payment.amount,
          credit: 0,
          description: 'Payment to supplier',
        },
        {
          accountId: payment.bankAccountId 
            ? (await tx.erpBankAccount.findUnique({ where: { id: payment.bankAccountId } }))!.glAccountId
            : postingRules.cashAccountId!, // Cr Bank or Cash
          debit: 0,
          credit: payment.amount,
          description: `Payment via ${payment.paymentMethod}`,
        },
      ],
    });

    // Update bank account balance if applicable
    if (payment.bankAccountId) {
      await tx.erpBankAccount.update({
        where: { id: payment.bankAccountId },
        data: { currentBalance: { decrement: payment.amount } },
      });
    }
  }

  private async createARPaymentJournal(
    tx: Prisma.TransactionClient, 
    payment: ErpPayment, 
    userId: string
  ): Promise<void> {
    // Get posting rules
    const postingRules = await tx.erpPostingRule.findFirst({
      where: {
        organizationId: payment.organizationId,
        eventType: 'AR_PAYMENT',
        isActive: true,
      },
    });

    if (!postingRules) {
      throw new Error('Posting rules not configured for AR payments');
    }

    const arInvoice = await tx.erpARInvoice.findUnique({
      where: { id: payment.arInvoiceId! },
    });

    // Dr: Bank/Cash (increase asset)
    // Cr: Accounts Receivable (reduce asset)
    const glService = GLJournalService.getInstance();
    await glService.createJournal({
      organizationId: payment.organizationId,
      journalDate: payment.paymentDate,
      description: `AR Payment ${payment.paymentNumber} - ${arInvoice?.customerName || 'Customer'}`,
      sourceType: 'AR_PAYMENT',
      sourceId: payment.id,
      lines: [
        {
          accountId: payment.bankAccountId 
            ? (await tx.erpBankAccount.findUnique({ where: { id: payment.bankAccountId } }))!.glAccountId
            : postingRules.cashAccountId!, // Dr Bank or Cash
          debit: payment.amount,
          credit: 0,
          description: `Payment via ${payment.paymentMethod}`,
        },
        {
          accountId: postingRules.arAccountId!, // Cr AR (reduce asset)
          debit: 0,
          credit: payment.amount,
          description: 'Customer payment received',
        },
      ],
    });

    // Update bank account balance if applicable
    if (payment.bankAccountId) {
      await tx.erpBankAccount.update({
        where: { id: payment.bankAccountId },
        data: { currentBalance: { increment: payment.amount } },
      });
    }
  }

  private async generatePaymentNumber(
    tx: Prisma.TransactionClient, 
    organizationId: string
  ): Promise<string> {
    const lastPayment = await tx.erpPayment.findFirst({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
    });

    const lastNum = lastPayment?.paymentNumber.match(/PAY-(\d+)/)?.[1];
    const nextNum = lastNum ? parseInt(lastNum) + 1 : 1;
    return `PAY-${String(nextNum).padStart(6, '0')}`;
  }

  async listPayments(
    organizationId: string,
    filters?: {
      startDate?: Date;
      endDate?: Date;
      paymentMethod?: ErpPaymentMethod;
      bankAccountId?: string;
      apInvoiceId?: string;
      arInvoiceId?: string;
    },
    pagination?: { page: number; perPage: number }
  ): Promise<{ payments: ErpPayment[]; total: number }> {
    return this.executeWithErrorHandling('listPayments', async () => {
      const where: Prisma.ErpPaymentWhereInput = {
        organizationId,
        ...(filters?.startDate && { paymentDate: { gte: filters.startDate } }),
        ...(filters?.endDate && { paymentDate: { lte: filters.endDate } }),
        ...(filters?.paymentMethod && { paymentMethod: filters.paymentMethod }),
        ...(filters?.bankAccountId && { bankAccountId: filters.bankAccountId }),
        ...(filters?.apInvoiceId && { apInvoiceId: filters.apInvoiceId }),
        ...(filters?.arInvoiceId && { arInvoiceId: filters.arInvoiceId }),
      };

      const [payments, total] = await Promise.all([
        this.prisma.erpPayment.findMany({
          where,
          include: {
            bankAccount: true,
            apInvoice: { include: { supplier: true } },
            arInvoice: true,
          },
          orderBy: { paymentDate: 'desc' },
          skip: pagination ? (pagination.page - 1) * pagination.perPage : 0,
          take: pagination?.perPage,
        }),
        this.prisma.erpPayment.count({ where }),
      ]);

      return { payments, total };
    });
  }

  async getPayment(paymentId: string): Promise<ErpPayment | null> {
    return this.executeWithErrorHandling('getPayment', async () => {
      return this.prisma.erpPayment.findUnique({
        where: { id: paymentId },
        include: {
          bankAccount: { include: { glAccount: true } },
          apInvoice: { include: { supplier: true, grn: true } },
          arInvoice: { include: { shipment: true } },
        },
      });
    });
  }
}
```

---

### Phase 4: Create Bank Account Service

**File**: `src/lib/services/erp/bank-account.service.ts` (NEW)

```typescript
/**
 * BankAccountService - Bank account management
 * Handles bank accounts with GL integration
 * 
 * @module BankAccountService
 */

import { ErpBaseService } from './erp-base.service';
import type { ErpBankAccount, Prisma } from '@prisma/client';

export interface CreateBankAccountParams {
  organizationId: string;
  accountName: string;
  accountNumber: string;
  bankName: string;
  glAccountId: string;
  currentBalance?: number;
  isActive?: boolean;
}

export class BankAccountService extends ErpBaseService {
  private static instance: BankAccountService;

  private constructor() {
    super('BankAccountService');
  }

  static getInstance(): BankAccountService {
    if (!BankAccountService.instance) {
      BankAccountService.instance = new BankAccountService();
    }
    return BankAccountService.instance;
  }

  async createBankAccount(params: CreateBankAccountParams): Promise<ErpBankAccount> {
    return this.executeWithTransaction('createBankAccount', async (tx) => {
      // Validate GL account exists and is type ASSET
      const glAccount = await tx.erpChartOfAccount.findUnique({
        where: { id: params.glAccountId },
      });

      if (!glAccount) {
        throw new Error('GL Account not found');
      }

      if (glAccount.accountType !== 'ASSET') {
        throw new Error('Bank account GL account must be of type ASSET');
      }

      if (!glAccount.isActive) {
        throw new Error('GL Account is inactive');
      }

      // Check for duplicate account number
      const existing = await tx.erpBankAccount.findUnique({
        where: {
          organizationId_accountNumber: {
            organizationId: params.organizationId,
            accountNumber: params.accountNumber,
          },
        },
      });

      if (existing) {
        throw new Error(`Bank account ${params.accountNumber} already exists`);
      }

      // Create bank account
      const bankAccount = await tx.erpBankAccount.create({
        data: {
          organizationId: params.organizationId,
          accountName: params.accountName,
          accountNumber: params.accountNumber,
          bankName: params.bankName,
          glAccountId: params.glAccountId,
          currentBalance: params.currentBalance || 0,
          isActive: params.isActive ?? true,
        },
      });

      this.logger.info('Bank account created', { bankAccountId: bankAccount.id });
      return bankAccount;
    }, { isolationLevel: 'Serializable' });
  }

  async updateBankAccount(
    bankAccountId: string,
    updates: Partial<Omit<CreateBankAccountParams, 'organizationId'>>
  ): Promise<ErpBankAccount> {
    return this.executeWithTransaction('updateBankAccount', async (tx) => {
      const bankAccount = await tx.erpBankAccount.findUnique({
        where: { id: bankAccountId },
      });

      if (!bankAccount) {
        throw new Error('Bank account not found');
      }

      // Validate GL account if being updated
      if (updates.glAccountId) {
        const glAccount = await tx.erpChartOfAccount.findUnique({
          where: { id: updates.glAccountId },
        });

        if (!glAccount) {
          throw new Error('GL Account not found');
        }

        if (glAccount.accountType !== 'ASSET') {
          throw new Error('Bank account GL account must be of type ASSET');
        }
      }

      const updated = await tx.erpBankAccount.update({
        where: { id: bankAccountId },
        data: updates,
      });

      this.logger.info('Bank account updated', { bankAccountId });
      return updated;
    }, { isolationLevel: 'Serializable' });
  }

  async listBankAccounts(
    organizationId: string,
    filters?: { isActive?: boolean },
    pagination?: { page: number; perPage: number }
  ): Promise<{ bankAccounts: ErpBankAccount[]; total: number }> {
    return this.executeWithErrorHandling('listBankAccounts', async () => {
      const where: Prisma.ErpBankAccountWhereInput = {
        organizationId,
        ...(filters?.isActive !== undefined && { isActive: filters.isActive }),
      };

      const [bankAccounts, total] = await Promise.all([
        this.prisma.erpBankAccount.findMany({
          where,
          include: { glAccount: true },
          orderBy: { accountName: 'asc' },
          skip: pagination ? (pagination.page - 1) * pagination.perPage : 0,
          take: pagination?.perPage,
        }),
        this.prisma.erpBankAccount.count({ where }),
      ]);

      return { bankAccounts, total };
    });
  }

  async getBankAccount(bankAccountId: string): Promise<ErpBankAccount | null> {
    return this.executeWithErrorHandling('getBankAccount', async () => {
      return this.prisma.erpBankAccount.findUnique({
        where: { id: bankAccountId },
        include: {
          glAccount: true,
          payments: {
            take: 10,
            orderBy: { paymentDate: 'desc' },
            include: {
              apInvoice: { select: { invoiceNumber: true } },
              arInvoice: { select: { invoiceNumber: true } },
            },
          },
        },
      });
    });
  }
}
```

---

### Phase 5: API Route Implementation

#### 5.1 AR Invoice Routes

**File**: `src/app/api/erp/accounting/ar/route.ts` (NEW)

```typescript
/**
 * ERP AR Invoices API
 * Handles customer invoice listing and creation
 */

import { NextRequest } from 'next/server';
import { ARService } from '@/lib/services/erp/ar.service';
import {
  apiHandler,
  parsePaginationParams,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { createARInvoiceSchema, invoiceFiltersSchema } from '@/lib/validations/erp.validation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/get-current-user';

// GET /api/erp/accounting/ar - List AR invoices
export const GET = apiHandler(
  { permission: 'accounting:read' },
  async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const { searchParams } = new URL(request.url);
    const { page, perPage } = parsePaginationParams(searchParams, 10, 100);

    try {
      const filters = invoiceFiltersSchema.parse({
        status: searchParams.get('status') || undefined,
        customerId: searchParams.get('customerId') || undefined,
        startDate: searchParams.get('startDate') || undefined,
        endDate: searchParams.get('endDate') || undefined,
        search: searchParams.get('search') || undefined,
      });

      const arService = ARService.getInstance();
      const { invoices, total } = await arService.listInvoices(
        user.organizationId,
        {
          status: filters.status ? [filters.status] : undefined,
          customerId: filters.customerId,
          startDate: filters.startDate ? new Date(filters.startDate) : undefined,
          endDate: filters.endDate ? new Date(filters.endDate) : undefined,
        },
        { page, perPage }
      );

      return createSuccessResponse({
        data: invoices,
        meta: {
          total,
          page,
          limit: perPage,
          totalPages: Math.ceil(total / perPage),
        },
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return createErrorResponse(
          `Validation error: ${error.issues.map((e) => e.message).join(', ')}`,
          400
        );
      }
      throw error;
    }
  }
);

// POST /api/erp/accounting/ar - Create AR invoice (manual)
export const POST = apiHandler(
  { permission: 'accounting:create' },
  async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user?.organizationId || !user?.id) {
      return createErrorResponse('Organization or user not found', 404);
    }

    try {
      const body = await request.json();
      const validated = createARInvoiceSchema.parse({
        ...body,
        organizationId: user.organizationId,
      });

      const arService = ARService.getInstance();
      const invoice = await arService.createInvoice({
        organizationId: validated.organizationId,
        customerId: validated.customerId,
        customerName: validated.customerName,
        invoiceNumber: validated.invoiceNumber,
        invoiceDate: new Date(validated.invoiceDate),
        dueDate: new Date(validated.dueDate),
        totalAmount: validated.totalAmount,
        shipmentId: validated.shipmentId,
      });

      return createSuccessResponse({ data: invoice }, 201);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return createErrorResponse(
          `Validation error: ${error.issues.map((e) => e.message).join(', ')}`,
          400
        );
      }
      throw error;
    }
  }
);
```

**File**: `src/app/api/erp/accounting/ar/[id]/route.ts` (NEW)

```typescript
/**
 * ERP AR Invoice Detail API
 */

import { NextRequest } from 'next/server';
import { ARService } from '@/lib/services/erp/ar.service';
import {
  apiHandler,
  extractParams,
  RouteContext,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { getCurrentUser } from '@/lib/get-current-user';

// GET /api/erp/accounting/ar/[id] - Get AR invoice detail
export const GET = apiHandler(
  { permission: 'accounting:read' },
  async (request: NextRequest, context?: RouteContext<{ id: string }>) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const params = await extractParams<{ id: string }>(context);
    const id = params?.id || '';

    const arService = ARService.getInstance();
    const invoice = await arService.getInvoice(id);

    if (!invoice) {
      return createErrorResponse('AR invoice not found', 404);
    }

    if (invoice.organizationId !== user.organizationId) {
      return createErrorResponse('Access denied', 403);
    }

    return createSuccessResponse({ data: invoice });
  }
);
```

**File**: `src/app/api/erp/accounting/ar/[id]/payment/route.ts` (NEW)

```typescript
/**
 * ERP AR Invoice Payment API
 * Record payment against AR invoice
 */

import { NextRequest } from 'next/server';
import { PaymentService } from '@/lib/services/erp/payment.service';
import {
  apiHandler,
  extractParams,
  RouteContext,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { recordInvoicePaymentSchema } from '@/lib/validations/erp.validation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/get-current-user';

// POST /api/erp/accounting/ar/[id]/payment
export const POST = apiHandler(
  { permission: 'accounting:create' },
  async (request: NextRequest, context?: RouteContext<{ id: string }>) => {
    const user = await getCurrentUser();
    if (!user?.organizationId || !user?.id) {
      return createErrorResponse('Organization or user not found', 404);
    }

    const params = await extractParams<{ id: string }>(context);
    const arInvoiceId = params?.id || '';

    try {
      const body = await request.json();
      const validated = recordInvoicePaymentSchema.parse(body);

      const paymentService = PaymentService.getInstance();
      const payment = await paymentService.createPayment({
        organizationId: user.organizationId,
        paymentDate: new Date(validated.paymentDate),
        paymentMethod: validated.paymentMethod,
        amount: validated.amount,
        bankAccountId: validated.bankAccountId,
        arInvoiceId,
        notes: validated.notes,
      }, user.id);

      return createSuccessResponse({ data: payment }, 201);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return createErrorResponse(
          `Validation error: ${error.issues.map((e) => e.message).join(', ')}`,
          400
        );
      }
      throw error;
    }
  }
);
```

**File**: `src/app/api/erp/accounting/ar/aging/route.ts` (NEW)

```typescript
/**
 * ERP AR Aging Report API
 */

import { NextRequest } from 'next/server';
import { ARService } from '@/lib/services/erp/ar.service';
import {
  apiHandler,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { getCurrentUser } from '@/lib/get-current-user';

// GET /api/erp/accounting/ar/aging
export const GET = apiHandler(
  { permission: 'accounting:read' },
  async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const arService = ARService.getInstance();
    const agingReport = await arService.getAgingReport(user.organizationId);

    return createSuccessResponse({ data: agingReport });
  }
);
```

---

#### 5.2 AP Invoice Routes

**Files**: Create similar structure as AR:
- `src/app/api/erp/accounting/ap/route.ts` (LIST + CREATE)
- `src/app/api/erp/accounting/ap/[id]/route.ts` (GET DETAIL)
- `src/app/api/erp/accounting/ap/[id]/payment/route.ts` (RECORD PAYMENT)
- `src/app/api/erp/accounting/ap/aging/route.ts` (AGING REPORT)

**Code**: Mirror AR implementation, replace `ARService` with `APService`, adjust to `supplierId` instead of `customerId`.

---

#### 5.3 Payment Routes

**File**: `src/app/api/erp/accounting/payments/route.ts` (NEW)

```typescript
/**
 * ERP Payments API
 * Generic payment listing and creation
 */

import { NextRequest } from 'next/server';
import { PaymentService } from '@/lib/services/erp/payment.service';
import {
  apiHandler,
  parsePaginationParams,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { createPaymentApiSchema, paymentFiltersSchema } from '@/lib/validations/erp.validation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/get-current-user';

// GET /api/erp/accounting/payments - List payments
export const GET = apiHandler(
  { permission: 'accounting:read' },
  async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const { searchParams } = new URL(request.url);
    const { page, perPage } = parsePaginationParams(searchParams, 10, 100);

    try {
      const filters = paymentFiltersSchema.parse({
        startDate: searchParams.get('startDate') || undefined,
        endDate: searchParams.get('endDate') || undefined,
        paymentMethod: searchParams.get('paymentMethod') || undefined,
        bankAccountId: searchParams.get('bankAccountId') || undefined,
        apInvoiceId: searchParams.get('apInvoiceId') || undefined,
        arInvoiceId: searchParams.get('arInvoiceId') || undefined,
        search: searchParams.get('search') || undefined,
      });

      const paymentService = PaymentService.getInstance();
      const { payments, total } = await paymentService.listPayments(
        user.organizationId,
        {
          startDate: filters.startDate ? new Date(filters.startDate) : undefined,
          endDate: filters.endDate ? new Date(filters.endDate) : undefined,
          paymentMethod: filters.paymentMethod,
          bankAccountId: filters.bankAccountId,
          apInvoiceId: filters.apInvoiceId,
          arInvoiceId: filters.arInvoiceId,
        },
        { page, perPage }
      );

      return createSuccessResponse({
        data: payments,
        meta: {
          total,
          page,
          limit: perPage,
          totalPages: Math.ceil(total / perPage),
        },
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return createErrorResponse(
          `Validation error: ${error.issues.map((e) => e.message).join(', ')}`,
          400
        );
      }
      throw error;
    }
  }
);

// POST /api/erp/accounting/payments - Create payment
export const POST = apiHandler(
  { permission: 'accounting:create' },
  async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user?.organizationId || !user?.id) {
      return createErrorResponse('Organization or user not found', 404);
    }

    try {
      const body = await request.json();
      const validated = createPaymentApiSchema.parse({
        ...body,
        organizationId: user.organizationId,
      });

      const paymentService = PaymentService.getInstance();
      const payment = await paymentService.createPayment({
        organizationId: validated.organizationId,
        paymentNumber: validated.paymentNumber,
        paymentDate: new Date(validated.paymentDate),
        paymentMethod: validated.paymentMethod,
        amount: validated.amount,
        bankAccountId: validated.bankAccountId,
        apInvoiceId: validated.apInvoiceId,
        arInvoiceId: validated.arInvoiceId,
        notes: validated.notes,
      }, user.id);

      return createSuccessResponse({ data: payment }, 201);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return createErrorResponse(
          `Validation error: ${error.issues.map((e) => e.message).join(', ')}`,
          400
        );
      }
      throw error;
    }
  }
);
```

**File**: `src/app/api/erp/accounting/payments/[id]/route.ts` (NEW)

```typescript
/**
 * ERP Payment Detail API
 */

import { NextRequest } from 'next/server';
import { PaymentService } from '@/lib/services/erp/payment.service';
import {
  apiHandler,
  extractParams,
  RouteContext,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { getCurrentUser } from '@/lib/get-current-user';

// GET /api/erp/accounting/payments/[id]
export const GET = apiHandler(
  { permission: 'accounting:read' },
  async (request: NextRequest, context?: RouteContext<{ id: string }>) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const params = await extractParams<{ id: string }>(context);
    const id = params?.id || '';

    const paymentService = PaymentService.getInstance();
    const payment = await paymentService.getPayment(id);

    if (!payment) {
      return createErrorResponse('Payment not found', 404);
    }

    if (payment.organizationId !== user.organizationId) {
      return createErrorResponse('Access denied', 403);
    }

    return createSuccessResponse({ data: payment });
  }
);
```

---

#### 5.4 Bank Account Routes

**File**: `src/app/api/erp/accounting/bank-accounts/route.ts` (NEW)

```typescript
/**
 * ERP Bank Accounts API
 */

import { NextRequest } from 'next/server';
import { BankAccountService } from '@/lib/services/erp/bank-account.service';
import {
  apiHandler,
  parsePaginationParams,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { createBankAccountSchema, bankAccountFiltersSchema } from '@/lib/validations/erp.validation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/get-current-user';

// GET /api/erp/accounting/bank-accounts
export const GET = apiHandler(
  { permission: 'accounting:read' },
  async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const { searchParams } = new URL(request.url);
    const { page, perPage } = parsePaginationParams(searchParams, 10, 100);

    try {
      const filters = bankAccountFiltersSchema.parse({
        isActive: searchParams.get('isActive') === 'true' ? true : 
                 searchParams.get('isActive') === 'false' ? false : undefined,
        search: searchParams.get('search') || undefined,
      });

      const bankAccountService = BankAccountService.getInstance();
      const { bankAccounts, total } = await bankAccountService.listBankAccounts(
        user.organizationId,
        { isActive: filters.isActive },
        { page, perPage }
      );

      return createSuccessResponse({
        data: bankAccounts,
        meta: {
          total,
          page,
          limit: perPage,
          totalPages: Math.ceil(total / perPage),
        },
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return createErrorResponse(
          `Validation error: ${error.issues.map((e) => e.message).join(', ')}`,
          400
        );
      }
      throw error;
    }
  }
);

// POST /api/erp/accounting/bank-accounts
export const POST = apiHandler(
  { permission: 'accounting:create' },
  async (request: NextRequest) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    try {
      const body = await request.json();
      const validated = createBankAccountSchema.parse({
        ...body,
        organizationId: user.organizationId,
      });

      const bankAccountService = BankAccountService.getInstance();
      const bankAccount = await bankAccountService.createBankAccount(validated);

      return createSuccessResponse({ data: bankAccount }, 201);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return createErrorResponse(
          `Validation error: ${error.issues.map((e) => e.message).join(', ')}`,
          400
        );
      }
      throw error;
    }
  }
);
```

**File**: `src/app/api/erp/accounting/bank-accounts/[id]/route.ts` (NEW)

```typescript
/**
 * ERP Bank Account Detail API
 */

import { NextRequest } from 'next/server';
import { BankAccountService } from '@/lib/services/erp/bank-account.service';
import {
  apiHandler,
  extractParams,
  RouteContext,
  createErrorResponse,
  createSuccessResponse,
} from '@/lib/api-middleware';
import { updateBankAccountSchema } from '@/lib/validations/erp.validation';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/get-current-user';

// GET /api/erp/accounting/bank-accounts/[id]
export const GET = apiHandler(
  { permission: 'accounting:read' },
  async (request: NextRequest, context?: RouteContext<{ id: string }>) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const params = await extractParams<{ id: string }>(context);
    const id = params?.id || '';

    const bankAccountService = BankAccountService.getInstance();
    const bankAccount = await bankAccountService.getBankAccount(id);

    if (!bankAccount) {
      return createErrorResponse('Bank account not found', 404);
    }

    if (bankAccount.organizationId !== user.organizationId) {
      return createErrorResponse('Access denied', 403);
    }

    return createSuccessResponse({ data: bankAccount });
  }
);

// PUT /api/erp/accounting/bank-accounts/[id]
export const PUT = apiHandler(
  { permission: 'accounting:update' },
  async (request: NextRequest, context?: RouteContext<{ id: string }>) => {
    const user = await getCurrentUser();
    if (!user?.organizationId) {
      return createErrorResponse('Organization not found', 404);
    }

    const params = await extractParams<{ id: string }>(context);
    const id = params?.id || '';

    try {
      const body = await request.json();
      const validated = updateBankAccountSchema.parse(body);

      const bankAccountService = BankAccountService.getInstance();
      const bankAccount = await bankAccountService.updateBankAccount(id, validated);

      if (bankAccount.organizationId !== user.organizationId) {
        return createErrorResponse('Access denied', 403);
      }

      return createSuccessResponse({ data: bankAccount });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return createErrorResponse(
          `Validation error: ${error.issues.map((e) => e.message).join(', ')}`,
          400
        );
      }
      throw error;
    }
  }
);
```

---

## Integration with GL Journal Posting

### Automated GL Entries

Payments automatically create GL journal entries via the `PaymentService`:

**AP Payment** (Payment to Supplier):
```
Dr: Accounts Payable (reduce liability)
Cr: Bank/Cash (reduce asset)
```

**AR Payment** (Receipt from Customer):
```
Dr: Bank/Cash (increase asset)
Cr: Accounts Receivable (reduce asset)
```

### Posting Rules Configuration

Ensure `ErpPostingRule` records exist for:
- `eventType: 'AP_PAYMENT'` → requires `apAccountId`, `cashAccountId`
- `eventType: 'AR_PAYMENT'` → requires `arAccountId`, `cashAccountId`

---

## Error Handling Patterns

All services use `ErpBaseService` error handling:

```typescript
// Automatic logging + transaction rollback
try {
  return await service.createPayment(params, userId);
} catch (error) {
  // Logged automatically by service layer
  return createErrorResponse(error.message, 400);
}
```

---

## Response Formats

### Standard Success Response
```json
{
  "data": { /* entity */ },
  "meta": {
    "total": 100,
    "page": 1,
    "limit": 10,
    "totalPages": 10
  }
}
```

### Standard Error Response
```json
{
  "error": "Validation error: amount must be positive"
}
```

---

## Aging Report Logic

**Aging Buckets**:
- **Current**: 0-30 days overdue
- **30-60 Days**: 31-60 days overdue
- **60-90 Days**: 61-90 days overdue
- **Over 90 Days**: >90 days overdue

**Implementation** (already in `ARService`/`APService`):
```typescript
const daysOverdue = Math.floor(
  (today.getTime() - invoice.dueDate.getTime()) / (1000 * 60 * 60 * 24)
);

if (daysOverdue < 0) {
  // Not yet due - not included in aging buckets
} else if (daysOverdue <= 30) {
  report.current += outstanding;
} else if (daysOverdue <= 60) {
  report.days30to60 += outstanding;
} else if (daysOverdue <= 90) {
  report.days60to90 += outstanding;
} else {
  report.over90Days += outstanding;
}
```

---

## Required Permissions

**Existing Permissions** (no changes needed):
- `accounting:read` - View invoices, payments, bank accounts
- `accounting:create` - Create invoices, payments, bank accounts
- `accounting:update` - Update bank accounts
- `journals:read` - View generated GL journals
- `journals:post` - Post journals (auto-posted by payments)

**Role Access**:
- **OWNER/ADMIN**: Full access
- **MEMBER**: Read-only access
- **STORE_ADMIN**: Read-only access

---

## Testing Checklist

Before implementation, validate:

1. ✅ **Database**: Confirm all models exist with proper indexes
2. ✅ **Services**: Verify `ARService`, `APService` have required methods
3. ✅ **Posting Rules**: Create `ErpPostingRule` records for AP/AR payments
4. ✅ **GL Accounts**: Set up Chart of Accounts (AR, AP, Cash, Bank accounts)
5. ✅ **Permissions**: Confirm role permissions are configured

---

## Next Steps for Implementation

1. **Add Validation Schemas** to `src/lib/validations/erp.validation.ts`
2. **Create PaymentService** (`src/lib/services/erp/payment.service.ts`)
3. **Create BankAccountService** (`src/lib/services/erp/bank-account.service.ts`)
4. **Extend AR/AP Services** with list/get methods (if missing)
5. **Implement AR Routes** (6 files total)
6. **Implement AP Routes** (6 files total)
7. **Implement Payment Routes** (2 files)
8. **Implement Bank Account Routes** (2 files)
9. **Test with Postman** or API client
10. **Create UI components** (if needed)

---

## Estimated LOC

- **Validation Schemas**: ~200 lines
- **PaymentService**: ~250 lines
- **BankAccountService**: ~150 lines
- **AR Routes**: ~400 lines (6 files)
- **AP Routes**: ~400 lines (6 files)
- **Payment Routes**: ~150 lines (2 files)
- **Bank Account Routes**: ~150 lines (2 files)

**Total**: ~1,700 lines of new code

---

## Notes

- ❌ **DO NOT implement yet** - this is a planning document
- ✅ All services follow singleton pattern
- ✅ All routes use `apiHandler()` middleware
- ✅ All transactions use `executeWithTransaction()` for atomicity
- ✅ Multi-tenancy enforced via `organizationId` filtering
- ✅ GL journal posting is automatic for all payments
- ✅ Bank account balances auto-update on payment creation
