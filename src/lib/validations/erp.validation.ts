/**
 * ERP & POS Validation Schemas
 * Zod schemas for validating API inputs across all ERP and POS modules
 */

import { z } from 'zod';

// ============================================================================
// COMMON SCHEMAS
// ============================================================================

export const organizationIdSchema = z.string().cuid();
export const storeIdSchema = z.string().cuid();

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const dateRangeSchema = z.object({
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

// ============================================================================
// MASTER DATA SCHEMAS
// ============================================================================

// Items
export const createItemSchema = z.object({
  organizationId: organizationIdSchema,
  storeId: storeIdSchema.optional(),
  sku: z.string().min(1).max(100),
  name: z.string().min(1).max(255),
  genericName: z.string().max(255).optional(),
  brandName: z.string().max(255).optional(),
  dosageForm: z.string().max(100).optional(),
  strength: z.string().max(100).optional(),
  packSize: z.coerce.number().optional(),
  uom: z.string().max(50),
  storageCondition: z.enum(['ROOM_TEMP', 'REFRIGERATED', 'FROZEN', 'CONTROLLED']).optional(),
  isControlledSubstance: z.boolean().default(false),
  scheduleClass: z.string().max(50).optional(),
  shelfLifeDays: z.number().int().min(0).optional(),
  minShelfLifeDays: z.number().int().min(0).optional(),
  barcodes: z.array(z.string()).default([]),
  description: z.string().optional(),
  categoryId: z.string().cuid().optional(),
  supplierId: z.string().cuid().optional(),
  reorderPoint: z.number().int().min(0).default(0),
  reorderQuantity: z.number().int().min(0).default(0),
  unitCost: z.number().min(0).optional(),
  sellingPrice: z.number().min(0).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'DISCONTINUED']).default('ACTIVE'),
});

export const updateItemSchema = createItemSchema.partial().omit({ organizationId: true });

export const itemFiltersSchema = z.object({
  search: z.string().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'DISCONTINUED']).optional(),
  categoryId: z.string().cuid().optional(),
  supplierId: z.string().cuid().optional(),
  isControlledSubstance: z.boolean().optional(),
  storageCondition: z.enum(['ROOM_TEMP', 'REFRIGERATED', 'FROZEN', 'CONTROLLED']).optional(),
});

// Suppliers
const supplierContactInfoSchema = z.object({
  primaryContact: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  alternatePhone: z.string().optional(),
  alternateEmail: z.string().email().optional(),
  website: z.string().url().optional(),
}).optional();

export const createSupplierSchema = z.object({
  organizationId: organizationIdSchema,
  code: z.string().min(1).max(50),
  name: z.string().min(1).max(255),
  contactInfo: supplierContactInfoSchema,
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  taxId: z.string().optional(),
  paymentTermsDays: z.number().int().min(0).default(30),
  leadTimeDays: z.number().int().min(0).default(7),
  approvalStatus: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED']).default('PENDING'),
  notes: z.string().optional(),
});

export const updateSupplierSchema = createSupplierSchema.partial().omit({ organizationId: true });

// Warehouses
export const createWarehouseSchema = z.object({
  organizationId: organizationIdSchema,
  code: z.string().min(1).max(50),
  name: z.string().min(1).max(255),
  address: z.string().optional(),
  isActive: z.boolean().default(true),
});

export const updateWarehouseSchema = createWarehouseSchema.partial().omit({ organizationId: true });

export const createLocationSchema = z.object({
  warehouseId: z.string().cuid(),
  code: z.string().min(1).max(50),
  zone: z.string().max(50).optional(),
  aisle: z.string().max(50).optional(),
  bin: z.string().max(50).optional(),
  storageCondition: z.enum(['ROOM_TEMP', 'REFRIGERATED', 'FROZEN', 'CONTROLLED']).optional(),
  isRestricted: z.boolean().default(false),
  capacity: z.number().min(0).optional(),
});

// Chart of Accounts
export const createAccountSchema = z.object({
  organizationId: organizationIdSchema,
  accountCode: z.string().min(1).max(50),
  accountName: z.string().min(1).max(255),
  accountType: z.enum(['ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE']),
  isControl: z.boolean().default(false),
  parentId: z.string().cuid().optional(),
  isActive: z.boolean().default(true),
  description: z.string().optional(),
});

export const updateAccountSchema = createAccountSchema.partial().omit({ organizationId: true });

// ============================================================================
// INVENTORY SCHEMAS
// ============================================================================

// Lots
export const createLotSchema = z.object({
  organizationId: organizationIdSchema,
  itemId: z.string().cuid(),
  lotNumber: z.string().min(1).max(100),
  expiryDate: z.string().datetime(),
  manufactureDate: z.string().datetime().optional(),
  supplierId: z.string().cuid().optional(),
  status: z.enum(['QUARANTINE', 'RELEASED', 'REJECTED', 'DAMAGED', 'EXPIRED', 'RECALLED', 'LOCKED']).default('QUARANTINE'),
  qcCertificate: z.string().optional(),
  qaApprovedBy: z.string().cuid().optional(),
  qaApprovedAt: z.string().datetime().optional(),
});

export const updateLotStatusSchema = z.object({
  status: z.enum(['QUARANTINE', 'RELEASED', 'REJECTED', 'DAMAGED', 'EXPIRED', 'RECALLED', 'LOCKED']),
  qaApprovedBy: z.string().cuid().optional(),
  notes: z.string().optional(),
});

export const stockFiltersSchema = z.object({
  itemId: z.string().cuid().optional(),
  lotId: z.string().cuid().optional(),
  warehouseId: z.string().cuid().optional(),
  locationId: z.string().cuid().optional(),
  status: z.enum(['QUARANTINE', 'RELEASED', 'REJECTED', 'DAMAGED', 'EXPIRED', 'RECALLED', 'LOCKED']).optional(),
  minQuantity: z.number().optional(),
  nearExpiry: z.boolean().optional(),
  expiryDays: z.number().int().min(0).optional(), // Items expiring within X days
});

// Adjustments
export const createAdjustmentSchema = z.object({
  organizationId: organizationIdSchema,
  warehouseId: z.string().cuid(),
  adjustmentNumber: z.string().min(1).max(50).optional(),
  adjustmentDate: z.string().datetime(),
  reason: z.string().min(1),
  notes: z.string().optional(),
  requiresApproval: z.boolean().default(true),
  lines: z.array(z.object({
    itemId: z.string().cuid(),
    lotId: z.string().cuid(),
    locationId: z.string().cuid().optional(),
    quantityDelta: z.number().int(),
    unitCost: z.number().min(0),
    reason: z.string().optional(),
  })).min(1),
});

// Transfers
export const createTransferSchema = z.object({
  organizationId: organizationIdSchema,
  fromWarehouseId: z.string().cuid(),
  toWarehouseId: z.string().cuid(),
  transferNumber: z.string().min(1).max(50).optional(),
  transferDate: z.string().datetime(),
  expectedDate: z.string().datetime().optional(),
  notes: z.string().optional(),
  lines: z.array(z.object({
    itemId: z.string().cuid(),
    lotId: z.string().cuid(),
    fromLocationId: z.string().cuid().optional(),
    toLocationId: z.string().cuid().optional(),
    quantity: z.number().int().min(1),
  })).min(1),
});

// ============================================================================
// PROCUREMENT SCHEMAS
// ============================================================================

export const createPurchaseOrderSchema = z.object({
  organizationId: organizationIdSchema,
  supplierId: z.string().cuid(),
  poNumber: z.string().min(1).max(50).optional(),
  orderDate: z.string().datetime(),
  expectedDate: z.string().datetime().optional(),
  notes: z.string().optional(),
  lines: z.array(z.object({
    itemId: z.string().cuid(),
    quantity: z.number().int().min(1),
    unitPrice: z.number().min(0),
  })).min(1),
});

export const createGRNSchema = z.object({
  organizationId: organizationIdSchema,
  purchaseOrderId: z.string().cuid(),
  supplierId: z.string().cuid(),
  grnNumber: z.string().min(1).max(50).optional(),
  receiveDate: z.string().datetime(),
  warehouseId: z.string().cuid(),
  notes: z.string().optional(),
  lines: z.array(z.object({
    poLineId: z.string().cuid(),
    itemId: z.string().cuid(),
    lotNumber: z.string().min(1),
    expiryDate: z.string().datetime(),
    manufactureDate: z.string().datetime().optional(),
    quantityReceived: z.number().int().min(1),
    unitCost: z.number().min(0),
    locationId: z.string().cuid().optional(),
    status: z.enum(['QUARANTINE', 'RELEASED']).default('QUARANTINE'),
  })).min(1),
});

export const createSupplierBillSchema = z.object({
  organizationId: organizationIdSchema,
  supplierId: z.string().cuid(),
  grnId: z.string().cuid().optional(),
  billNumber: z.string().min(1).max(50),
  billDate: z.string().datetime(),
  dueDate: z.string().datetime(),
  totalAmount: z.number().min(0),
  notes: z.string().optional(),
});

// ============================================================================
// SALES SCHEMAS
// ============================================================================

export const createSalesOrderSchema = z.object({
  organizationId: organizationIdSchema,
  customerId: z.string().cuid().optional(),
  customerName: z.string().min(1).max(255),
  soNumber: z.string().min(1).max(50).optional(),
  orderDate: z.string().datetime(),
  requestedDate: z.string().datetime().optional(),
  minShelfLifeDays: z.number().int().min(0).optional(),
  notes: z.string().optional(),
  lines: z.array(z.object({
    itemId: z.string().cuid(),
    quantity: z.number().int().min(1),
    unitPrice: z.number().min(0),
  })).min(1),
});

export const allocateSalesOrderSchema = z.object({
  warehouseId: z.string().cuid(),
  soLineId: z.string().cuid().optional(), // If empty, allocate all lines
});

export const createShipmentSchema = z.object({
  organizationId: organizationIdSchema,
  salesOrderId: z.string().cuid(),
  shipmentNumber: z.string().min(1).max(50).optional(),
  shipDate: z.string().datetime(),
  warehouseId: z.string().cuid(),
  notes: z.string().optional(),
  lines: z.array(z.object({
    soLineId: z.string().cuid(),
    itemId: z.string().cuid(),
    lotId: z.string().cuid(),
    locationId: z.string().cuid().optional(),
    quantity: z.number().int().min(1),
    unitCost: z.number().min(0),
  })).min(1),
});

export const createReturnSchema = z.object({
  organizationId: organizationIdSchema,
  customerId: z.string().cuid(),
  shipmentId: z.string().cuid().optional(),
  returnNumber: z.string().min(1).max(50).optional(),
  returnDate: z.string().datetime(),
  reason: z.string().min(1),
  notes: z.string().optional(),
  lines: z.array(z.object({
    itemId: z.string().cuid(),
    lotId: z.string().cuid(),
    quantity: z.number().int().min(1),
  })).min(1),
});

export const returnDispositionSchema = z.object({
  returnLineId: z.string().cuid(),
  disposition: z.enum(['RESTOCK', 'REJECT', 'DESTROY', 'VENDOR_RETURN']),
  warehouseId: z.string().cuid().optional(),
  locationId: z.string().cuid().optional(),
  qaApprovedBy: z.string().cuid().optional(),
  notes: z.string().optional(),
});

// ============================================================================
// ACCOUNTING SCHEMAS
// ============================================================================

// Journal Line Schema with Validation
const journalLineSchema = z.object({
  accountId: z.string().cuid(),
  debit: z.number().min(0).default(0),
  credit: z.number().min(0).default(0),
  description: z.string().max(500).optional(),
}).refine(
  (line) => !(line.debit > 0 && line.credit > 0),
  { message: 'A line cannot have both debit and credit amounts' }
).refine(
  (line) => line.debit > 0 || line.credit > 0,
  { message: 'A line must have either debit or credit amount' }
);

// Base Journal Creation Schema (used by service layer)
export const createJournalSchema = z.object({
  organizationId: organizationIdSchema,
  journalNumber: z.string().min(1).max(50).optional(),
  journalDate: z.string().datetime(),
  postingDate: z.string().datetime().optional(),
  description: z.string().min(1),
  sourceType: z.string().optional(),
  sourceId: z.string().cuid().optional(),
  lines: z.array(z.object({
    accountId: z.string().cuid(),
    debit: z.number().min(0).default(0),
    credit: z.number().min(0).default(0),
    description: z.string().optional(),
  })).min(2), // Minimum 2 lines for balanced double-entry bookkeeping (configurable per business rules)
});

// Enhanced API Journal Creation Schema with Balance Validation
export const createJournalApiSchema = z.object({
  organizationId: organizationIdSchema,
  journalDate: z.string().datetime(),
  description: z.string().min(1).max(500),
  sourceType: z.string().max(50).optional(),
  sourceId: z.string().cuid().optional(),
  lines: z.array(journalLineSchema).min(2, {
    message: 'Journal must have at least 2 lines for double-entry bookkeeping'
  }),
}).refine(
  (journal) => {
    const totalDebit = journal.lines.reduce((sum, line) => sum + line.debit, 0);
    const totalCredit = journal.lines.reduce((sum, line) => sum + line.credit, 0);
    return Math.abs(totalDebit - totalCredit) < 0.01;
  },
  {
    message: 'Journal must be balanced: total debits must equal total credits',
    path: ['lines'],
  }
);

// Filter Schema for Listing Journals
export const journalFiltersSchema = z.object({
  status: z.enum(['DRAFT', 'POSTED']).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  sourceType: z.string().optional(),
  sourceId: z.string().cuid().optional(),
  search: z.string().optional(), // Search in description or journal number
});

// Schema for Posting a Journal
export const postJournalSchema = z.object({
  confirm: z.boolean().refine(val => val === true, {
    message: 'Must confirm journal posting',
  }),
});

export const createPaymentSchema = z.object({
  organizationId: organizationIdSchema,
  paymentNumber: z.string().min(1).max(50).optional(),
  paymentDate: z.string().datetime(),
  paymentMethod: z.enum(['CASH', 'CHECK', 'BANK_TRANSFER', 'CARD', 'OTHER']),
  amount: z.number().min(0),
  bankAccountId: z.string().cuid().optional(),
  apInvoiceId: z.string().cuid().optional(),
  arInvoiceId: z.string().cuid().optional(),
  notes: z.string().optional(),
});

// AR Invoice Schemas
export const arInvoiceFiltersSchema = z.object({
  status: z.enum(['OPEN', 'PARTIAL', 'PAID', 'OVERDUE', 'WRITTEN_OFF']).optional(),
  customerId: z.string().cuid().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  search: z.string().optional(),
});

export const recordArPaymentSchema = z.object({
  paymentDate: z.string().datetime(),
  amount: z.number().min(0).positive(),
  paymentMethod: z.enum(['CASH', 'CHECK', 'BANK_TRANSFER', 'CARD', 'OTHER']),
  bankAccountId: z.string().cuid().optional(),
  notes: z.string().optional(),
});

// AP Invoice Schemas
export const apInvoiceFiltersSchema = z.object({
  status: z.enum(['OPEN', 'PARTIAL', 'PAID', 'OVERDUE', 'WRITTEN_OFF']).optional(),
  supplierId: z.string().cuid().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  search: z.string().optional(),
});

export const recordApPaymentSchema = z.object({
  paymentDate: z.string().datetime(),
  amount: z.number().min(0).positive(),
  paymentMethod: z.enum(['CASH', 'CHECK', 'BANK_TRANSFER', 'CARD', 'OTHER']),
  bankAccountId: z.string().cuid().optional(),
  notes: z.string().optional(),
});

// Bank Account Schemas
export const createBankAccountSchema = z.object({
  organizationId: organizationIdSchema,
  accountName: z.string().min(1).max(255),
  accountNumber: z.string().min(1).max(100),
  bankName: z.string().min(1).max(255),
  glAccountId: z.string().cuid(),
  isActive: z.boolean().default(true).optional(),
});

export const updateBankAccountSchema = z.object({
  accountName: z.string().min(1).max(255).optional(),
  accountNumber: z.string().min(1).max(100).optional(),
  bankName: z.string().min(1).max(255).optional(),
  glAccountId: z.string().cuid().optional(),
  isActive: z.boolean().optional(),
});

export const bankReconciliationSchema = z.object({
  bankAccountId: z.string().cuid(),
  statementDate: z.string().datetime(),
  statementBalance: z.number(),
  transactions: z.array(z.object({
    date: z.string().datetime(),
    description: z.string(),
    amount: z.number(),
    reference: z.string().optional(),
  })),
});

// ============================================================================
// APPROVAL SCHEMAS
// ============================================================================

export const createApprovalRequestSchema = z.object({
  organizationId: organizationIdSchema,
  entityType: z.string().min(1),
  entityId: z.string().cuid(),
  approvalType: z.enum(['LOT_RELEASE', 'ADJUSTMENT', 'PAYMENT', 'JOURNAL_POST', 'PURCHASE_ORDER', 'RETURN_DISPOSITION']),
  requiredApprovers: z.array(z.string().cuid()).optional(),
  notes: z.string().optional(),
});

export const approveRejectSchema = z.object({
  notes: z.string().optional(),
  reason: z.string().optional(), // Required for rejection
});

// ============================================================================
// POS SCHEMAS
// ============================================================================

export const openShiftSchema = z.object({
  organizationId: organizationIdSchema,
  storeId: storeIdSchema,
  warehouseId: z.string().cuid(),
  cashierId: z.string().cuid(),
  shiftNumber: z.string().min(1).max(50).optional(),
  openingCash: z.number().min(0),
});

export const closeShiftSchema = z.object({
  closingCash: z.number().min(0),
  notes: z.string().optional(),
});

const medicationDetailSchema = z.object({
  drugId: z.string().cuid(),
  drugName: z.string(),
  dosage: z.string(),
  frequency: z.string(),
  duration: z.string(),
  quantity: z.number().int().min(1),
  instructions: z.string().optional(),
});

export const createPrescriptionSchema = z.object({
  organizationId: organizationIdSchema,
  customerId: z.string().cuid().optional(),
  prescriptionNumber: z.string().min(1).max(50),
  prescribedBy: z.string().min(1),
  prescriptionDate: z.string().datetime(),
  expiryDate: z.string().datetime(),
  medicationDetails: z.array(medicationDetailSchema).min(1),
  notes: z.string().optional(),
});

export const verifyPrescriptionSchema = z.object({
  pharmacistApprovedBy: z.string().cuid(),
  notes: z.string().optional(),
});

export const processSaleSchema = z.object({
  organizationId: organizationIdSchema,
  storeId: storeIdSchema,
  shiftId: z.string().cuid(),
  customerId: z.string().cuid().optional(),
  prescriptionId: z.string().cuid().optional(),
  items: z.array(z.object({
    itemId: z.string().cuid(),
    lotId: z.string().cuid(),
    quantity: z.number().int().min(1),
    unitPrice: z.number().min(0),
    discountAmount: z.number().min(0).default(0),
  })).min(1),
  paymentMethod: z.enum(['CASH', 'CARD', 'MOBILE_PAYMENT', 'INSURANCE', 'OTHER']),
  paymentAmount: z.number().min(0),
});

export const voidTransactionSchema = z.object({
  reason: z.string().min(1),
  approvedBy: z.string().cuid(), // Manager/pharmacist approval
});

// ============================================================================
// REPORT SCHEMAS
// ============================================================================

export const nearExpiryReportSchema = z.object({
  organizationId: organizationIdSchema,
  warehouseId: z.string().cuid().optional(),
  days: z.number().int().min(1).max(365).default(30),
});

export const batchTraceSchema = z.object({
  lotId: z.string().cuid(),
  direction: z.enum(['FORWARD', 'BACKWARD']).default('FORWARD'),
});

export const inventoryValuationSchema = z.object({
  organizationId: organizationIdSchema,
  warehouseId: z.string().cuid().optional(),
  asOfDate: z.string().datetime().optional(),
});

export const financialReportSchema = z.object({
  organizationId: organizationIdSchema,
  reportType: z.enum(['TRIAL_BALANCE', 'PROFIT_LOSS', 'BALANCE_SHEET']),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

// ============================================================================
// EXPORT ALL SCHEMAS
// ============================================================================

export type CreateItemInput = z.infer<typeof createItemSchema>;
export type UpdateItemInput = z.infer<typeof updateItemSchema>;
export type CreateSupplierInput = z.infer<typeof createSupplierSchema>;
export type UpdateSupplierInput = z.infer<typeof updateSupplierSchema>;
export type CreateWarehouseInput = z.infer<typeof createWarehouseSchema>;
export type CreateLocationInput = z.infer<typeof createLocationSchema>;
export type CreateAccountInput = z.infer<typeof createAccountSchema>;
export type CreateLotInput = z.infer<typeof createLotSchema>;
export type CreateAdjustmentInput = z.infer<typeof createAdjustmentSchema>;
export type CreateTransferInput = z.infer<typeof createTransferSchema>;
export type CreatePurchaseOrderInput = z.infer<typeof createPurchaseOrderSchema>;
export type CreateGRNInput = z.infer<typeof createGRNSchema>;
export type CreateSupplierBillInput = z.infer<typeof createSupplierBillSchema>;
export type CreateSalesOrderInput = z.infer<typeof createSalesOrderSchema>;
export type CreateShipmentInput = z.infer<typeof createShipmentSchema>;
export type CreateReturnInput = z.infer<typeof createReturnSchema>;
export type CreateJournalInput = z.infer<typeof createJournalSchema>;
export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
export type ProcessSaleInput = z.infer<typeof processSaleSchema>;
export type CreatePrescriptionInput = z.infer<typeof createPrescriptionSchema>;
