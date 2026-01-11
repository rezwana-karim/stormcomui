-- ============================================================================
-- PHARMA ERP + POS SCHEMA MIGRATION
-- ============================================================================
-- This migration adds all tables, enums, triggers, and views for the
-- Pharmaceutical ERP and Point of Sale system.
--
-- Features:
-- - Master data (items, suppliers, warehouses, chart of accounts)
-- - Inventory management with lot tracking and FEFO allocation
-- - Procurement (purchase orders, GRN, supplier bills)
-- - Sales & distribution (sales orders, shipments, returns)
-- - Accounting (GL journals, AR/AP invoices, payments)
-- - Approval workflows
-- - Point of Sale (cashier shifts, prescriptions, transactions)
-- - Immutability triggers for ledgers and journals
-- - Materialized view for stock balances
-- ============================================================================

-- ============================================================================
-- ENUMS
-- ============================================================================

CREATE TYPE "ErpItemStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'DISCONTINUED');

CREATE TYPE "ErpSupplierStatus" AS ENUM ('PENDING', 'APPROVED', 'SUSPENDED', 'REJECTED');

CREATE TYPE "ErpLotStatus" AS ENUM ('QUARANTINE', 'RELEASED', 'REJECTED', 'DAMAGED', 'EXPIRED', 'RECALLED', 'LOCKED');

CREATE TYPE "ErpInventoryTransactionType" AS ENUM ('RECEIPT', 'ISSUE', 'TRANSFER', 'ADJUSTMENT', 'RETURN', 'QUARANTINE', 'RELEASE', 'DESTRUCTION', 'POS_SALE');

CREATE TYPE "ErpPurchaseOrderStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'APPROVED', 'PARTIAL', 'CLOSED', 'CANCELLED');

CREATE TYPE "ErpGRNStatus" AS ENUM ('DRAFT', 'POSTED');

CREATE TYPE "ErpSalesOrderStatus" AS ENUM ('DRAFT', 'CONFIRMED', 'ALLOCATED', 'SHIPPED', 'INVOICED', 'CLOSED', 'CANCELLED');

CREATE TYPE "ErpShipmentStatus" AS ENUM ('DRAFT', 'POSTED');

CREATE TYPE "ErpReturnStatus" AS ENUM ('RECEIVED', 'INSPECTED', 'DISPOSED');

CREATE TYPE "ErpReturnDispositionType" AS ENUM ('RESTOCK', 'REJECT', 'DESTROY', 'VENDOR_RETURN');

CREATE TYPE "ErpGLJournalStatus" AS ENUM ('DRAFT', 'POSTED');

CREATE TYPE "ErpAccountType" AS ENUM ('ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE');

CREATE TYPE "ErpInvoiceStatus" AS ENUM ('OPEN', 'PARTIAL', 'PAID', 'OVERDUE', 'WRITTEN_OFF');

CREATE TYPE "ErpPaymentMethod" AS ENUM ('CASH', 'CHECK', 'BANK_TRANSFER', 'CREDIT_CARD', 'MOBILE_MONEY');

CREATE TYPE "ErpApprovalType" AS ENUM ('LOT_RELEASE', 'ADJUSTMENT', 'PAYMENT', 'JOURNAL_POST', 'PURCHASE_ORDER', 'RETURN_DISPOSITION');

CREATE TYPE "ErpApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

CREATE TYPE "PosCashierShiftStatus" AS ENUM ('OPEN', 'CLOSED', 'RECONCILED');

CREATE TYPE "PosPrescriptionStatus" AS ENUM ('ACTIVE', 'FILLED', 'EXPIRED', 'CANCELLED');

CREATE TYPE "PosTransactionStatus" AS ENUM ('COMPLETED', 'VOIDED');

CREATE TYPE "PosSyncStatus" AS ENUM ('PENDING', 'SYNCED', 'FAILED');

CREATE TABLE "erp_items" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "storeId" TEXT,
    "sku" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "genericName" TEXT,
    "brandName" TEXT,
    "description" TEXT,
    "dosageForm" TEXT,
    "strength" TEXT,
    "packSize" INTEGER,
    "uom" TEXT NOT NULL DEFAULT 'EA',
    "storageCondition" TEXT,
    "isControlledSubstance" BOOLEAN NOT NULL DEFAULT false,
    "scheduleClass" TEXT,
    "requiresPrescription" BOOLEAN NOT NULL DEFAULT false,
    "shelfLifeDays" INTEGER,
    "minShelfLifeDays" INTEGER,
    "barcodes" TEXT,
    "standardCost" DOUBLE PRECISION,
    "status" "ErpItemStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "erp_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_suppliers" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "approvalStatus" "ErpSupplierStatus" NOT NULL DEFAULT 'PENDING',
    "leadTimeDays" INTEGER NOT NULL DEFAULT 7,
    "paymentTermsDays" INTEGER NOT NULL DEFAULT 30,
    "taxId" TEXT,
    "contactInfo" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "erp_suppliers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_warehouses" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "erp_warehouses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_locations" (
    "id" TEXT NOT NULL,
    "warehouseId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "zone" TEXT,
    "aisle" TEXT,
    "bin" TEXT,
    "storageCondition" TEXT,
    "isRestricted" BOOLEAN NOT NULL DEFAULT false,
    "capacity" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "erp_locations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_chart_of_accounts" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "accountCode" TEXT NOT NULL,
    "accountName" TEXT NOT NULL,
    "accountType" "ErpAccountType" NOT NULL,
    "isControl" BOOLEAN NOT NULL DEFAULT false,
    "parentId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "erp_chart_of_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_lots" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "lotNumber" TEXT NOT NULL,
    "expiryDate" TIMESTAMP(3) NOT NULL,
    "manufactureDate" TIMESTAMP(3),
    "supplierId" TEXT,
    "status" "ErpLotStatus" NOT NULL DEFAULT 'QUARANTINE',
    "qcCertificate" TEXT,
    "qaApprovedBy" TEXT,
    "qaApprovedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "erp_lots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_inventory_ledger" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "lotId" TEXT NOT NULL,
    "warehouseId" TEXT NOT NULL,
    "locationId" TEXT,
    "transactionType" "ErpInventoryTransactionType" NOT NULL,
    "quantityDelta" INTEGER NOT NULL,
    "unitCost" DOUBLE PRECISION NOT NULL,
    "totalValue" DOUBLE PRECISION NOT NULL,
    "sourceType" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "userId" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "erp_inventory_ledger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_stock_balance" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "lotId" TEXT NOT NULL,
    "warehouseId" TEXT NOT NULL,
    "locationId" TEXT,
    "status" "ErpLotStatus" NOT NULL,
    "quantity" INTEGER NOT NULL,
    "lastUpdated" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "erp_stock_balance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_purchase_orders" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "poNumber" TEXT NOT NULL,
    "status" "ErpPurchaseOrderStatus" NOT NULL DEFAULT 'DRAFT',
    "orderDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expectedDate" TIMESTAMP(3),
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "notes" TEXT,
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "erp_purchase_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_purchase_order_lines" (
    "id" TEXT NOT NULL,
    "purchaseOrderId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitPrice" DOUBLE PRECISION NOT NULL,
    "totalPrice" DOUBLE PRECISION NOT NULL,
    "receivedQuantity" INTEGER NOT NULL DEFAULT 0,
    "remainingQuantity" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "erp_purchase_order_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_grns" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "purchaseOrderId" TEXT NOT NULL,
    "grnNumber" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "receiveDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "warehouseId" TEXT NOT NULL,
    "status" "ErpGRNStatus" NOT NULL DEFAULT 'DRAFT',
    "userId" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "erp_grns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_grn_lines" (
    "id" TEXT NOT NULL,
    "grnId" TEXT NOT NULL,
    "poLineId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "lotId" TEXT NOT NULL,
    "quantityReceived" INTEGER NOT NULL,
    "unitCost" DOUBLE PRECISION NOT NULL,
    "locationId" TEXT,
    "status" "ErpLotStatus" NOT NULL DEFAULT 'QUARANTINE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "erp_grn_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_supplier_bills" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "billNumber" TEXT NOT NULL,
    "billDate" TIMESTAMP(3) NOT NULL,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "paidAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "status" "ErpInvoiceStatus" NOT NULL DEFAULT 'OPEN',
    "grnId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "erp_supplier_bills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_sales_orders" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "customerId" TEXT,
    "customerName" TEXT NOT NULL,
    "soNumber" TEXT NOT NULL,
    "status" "ErpSalesOrderStatus" NOT NULL DEFAULT 'DRAFT',
    "orderDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "requestedDate" TIMESTAMP(3),
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "minShelfLifeDays" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "erp_sales_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_sales_order_lines" (
    "id" TEXT NOT NULL,
    "salesOrderId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitPrice" DOUBLE PRECISION NOT NULL,
    "totalPrice" DOUBLE PRECISION NOT NULL,
    "allocatedQuantity" INTEGER NOT NULL DEFAULT 0,
    "shippedQuantity" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "erp_sales_order_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_allocations" (
    "id" TEXT NOT NULL,
    "soLineId" TEXT NOT NULL,
    "lotId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "warehouseId" TEXT NOT NULL,
    "locationId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "erp_allocations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_shipments" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "salesOrderId" TEXT NOT NULL,
    "shipmentNumber" TEXT NOT NULL,
    "shipDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "warehouseId" TEXT NOT NULL,
    "status" "ErpShipmentStatus" NOT NULL DEFAULT 'DRAFT',
    "totalValue" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "erp_shipments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_shipment_lines" (
    "id" TEXT NOT NULL,
    "shipmentId" TEXT NOT NULL,
    "soLineId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "lotId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitCost" DOUBLE PRECISION NOT NULL,
    "locationId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "erp_shipment_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_returns" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "customerId" TEXT,
    "customerName" TEXT NOT NULL,
    "shipmentId" TEXT,
    "returnNumber" TEXT NOT NULL,
    "returnDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reason" TEXT,
    "status" "ErpReturnStatus" NOT NULL DEFAULT 'RECEIVED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "erp_returns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_return_lines" (
    "id" TEXT NOT NULL,
    "returnId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "lotId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "erp_return_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_return_dispositions" (
    "id" TEXT NOT NULL,
    "returnId" TEXT NOT NULL,
    "returnLineId" TEXT NOT NULL,
    "lotId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "disposition" "ErpReturnDispositionType" NOT NULL,
    "qaApprovedBy" TEXT,
    "qaApprovedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "erp_return_dispositions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_gl_journals" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "journalNumber" TEXT NOT NULL,
    "journalDate" TIMESTAMP(3) NOT NULL,
    "postingDate" TIMESTAMP(3),
    "description" TEXT NOT NULL,
    "status" "ErpGLJournalStatus" NOT NULL DEFAULT 'DRAFT',
    "sourceType" TEXT,
    "sourceId" TEXT,
    "postedBy" TEXT,
    "postedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "erp_gl_journals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_gl_journal_lines" (
    "id" TEXT NOT NULL,
    "journalId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "debit" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "credit" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "erp_gl_journal_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_posting_rules" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "inventoryAccountId" TEXT NOT NULL,
    "grniAccountId" TEXT,
    "cogsAccountId" TEXT,
    "salesAccountId" TEXT,
    "expenseAccountId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "erp_posting_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_ar_invoices" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "customerId" TEXT,
    "customerName" TEXT NOT NULL,
    "invoiceNumber" TEXT NOT NULL,
    "invoiceDate" TIMESTAMP(3) NOT NULL,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "paidAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "status" "ErpInvoiceStatus" NOT NULL DEFAULT 'OPEN',
    "shipmentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "erp_ar_invoices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_ap_invoices" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "invoiceNumber" TEXT NOT NULL,
    "invoiceDate" TIMESTAMP(3) NOT NULL,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "paidAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "status" "ErpInvoiceStatus" NOT NULL DEFAULT 'OPEN',
    "grnId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "erp_ap_invoices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_payments" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "paymentNumber" TEXT NOT NULL,
    "paymentDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paymentMethod" "ErpPaymentMethod" NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "bankAccountId" TEXT,
    "apInvoiceId" TEXT,
    "arInvoiceId" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "erp_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_bank_accounts" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "accountName" TEXT NOT NULL,
    "accountNumber" TEXT NOT NULL,
    "bankName" TEXT NOT NULL,
    "glAccountId" TEXT NOT NULL,
    "currentBalance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "erp_bank_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_approval_requests" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "requestedBy" TEXT NOT NULL,
    "approvalType" "ErpApprovalType" NOT NULL,
    "status" "ErpApprovalStatus" NOT NULL DEFAULT 'PENDING',
    "requiredApprovers" TEXT,
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),
    "rejectedBy" TEXT,
    "rejectedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "erp_approval_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pos_cashier_shifts" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "warehouseId" TEXT NOT NULL,
    "cashierId" TEXT NOT NULL,
    "shiftNumber" TEXT NOT NULL,
    "openedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closedAt" TIMESTAMP(3),
    "openingCash" DOUBLE PRECISION NOT NULL,
    "closingCash" DOUBLE PRECISION,
    "expectedCash" DOUBLE PRECISION,
    "cashVariance" DOUBLE PRECISION,
    "totalSales" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "transactionCount" INTEGER NOT NULL DEFAULT 0,
    "status" "PosCashierShiftStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pos_cashier_shifts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pos_prescriptions" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "customerId" TEXT,
    "customerName" TEXT NOT NULL,
    "prescriptionNumber" TEXT NOT NULL,
    "prescribedBy" TEXT NOT NULL,
    "prescriptionDate" TIMESTAMP(3) NOT NULL,
    "expiryDate" TIMESTAMP(3) NOT NULL,
    "status" "PosPrescriptionStatus" NOT NULL DEFAULT 'ACTIVE',
    "medicationDetails" TEXT NOT NULL,
    "pharmacistApprovedBy" TEXT,
    "pharmacistApprovedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pos_prescriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pos_transactions" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "shiftId" TEXT NOT NULL,
    "transactionNumber" TEXT NOT NULL,
    "customerId" TEXT,
    "customerName" TEXT,
    "prescriptionId" TEXT,
    "transactionDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "subtotal" DOUBLE PRECISION NOT NULL,
    "taxAmount" DOUBLE PRECISION NOT NULL,
    "discountAmount" DOUBLE PRECISION NOT NULL,
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "paymentMethod" TEXT NOT NULL,
    "status" "PosTransactionStatus" NOT NULL DEFAULT 'COMPLETED',
    "voidedBy" TEXT,
    "voidedAt" TIMESTAMP(3),
    "voidReason" TEXT,
    "receiptPrinted" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pos_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pos_transaction_lines" (
    "id" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "lotId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitPrice" DOUBLE PRECISION NOT NULL,
    "discountAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalPrice" DOUBLE PRECISION NOT NULL,
    "expiryDateAtSale" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pos_transaction_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
-- ============================================================================
  CREATE TABLE "pos_sync_queue" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "operation" TEXT NOT NULL,
    "payload" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "syncedAt" TIMESTAMP(3),
    "status" "PosSyncStatus" NOT NULL DEFAULT 'PENDING',
    "errorMessage" TEXT,

    CONSTRAINT "pos_sync_queue_pkey" PRIMARY KEY ("id")
  );

  -- Indexes for pos_sync_queue
  CREATE INDEX pos_sync_queue_org_store_status_idx ON "pos_sync_queue" ("organizationId", "storeId", "status");
  CREATE INDEX pos_sync_queue_status_createdAt_idx ON "pos_sync_queue" ("status", "createdAt");

  -- ============================================================================
-- IMMUTABILITY TRIGGERS
-- ============================================================================
-- These triggers enforce append-only behavior for critical financial tables

-- Function to reject any modification attempts
CREATE OR REPLACE FUNCTION reject_ledger_modification()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Inventory ledger is immutable. Use reversal entries instead.';
END;
$$ LANGUAGE plpgsql;

-- Prevent updates to inventory ledger
CREATE TRIGGER prevent_inventory_ledger_updates
  BEFORE UPDATE ON "erp_inventory_ledger"
  FOR EACH ROW EXECUTE FUNCTION reject_ledger_modification();

-- Prevent deletes from inventory ledger
CREATE TRIGGER prevent_inventory_ledger_deletes
  BEFORE DELETE ON "erp_inventory_ledger"
  FOR EACH ROW EXECUTE FUNCTION reject_ledger_modification();

-- Function to reject GL journal modifications after posting
CREATE OR REPLACE FUNCTION reject_posted_journal_modification()
RETURNS TRIGGER AS $$
BEGIN
  -- Allow updates/deletes for DRAFT journals
  IF (TG_OP = 'DELETE' AND OLD.status = 'DRAFT') OR
     (TG_OP = 'UPDATE' AND OLD.status = 'DRAFT') THEN
    IF TG_OP = 'UPDATE' THEN
      RETURN NEW;
    ELSE
      RETURN OLD;
    END IF;
  END IF;
  
  -- Block all modifications to POSTED journals
  IF (TG_OP = 'UPDATE' AND OLD.status = 'POSTED') OR
     (TG_OP = 'DELETE' AND OLD.status = 'POSTED') THEN
    RAISE EXCEPTION 'Posted GL journals are immutable. Create reversal journal instead.';
  END IF;
  
  IF TG_OP = 'UPDATE' THEN
    RETURN NEW;
  ELSE
    RETURN OLD;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Prevent modifications to posted GL journals
CREATE TRIGGER prevent_posted_journal_updates
  BEFORE UPDATE ON "erp_gl_journals"
  FOR EACH ROW EXECUTE FUNCTION reject_posted_journal_modification();

CREATE TRIGGER prevent_posted_journal_deletes
  BEFORE DELETE ON "erp_gl_journals"
  FOR EACH ROW EXECUTE FUNCTION reject_posted_journal_modification();

-- Prevent modifications to posted journal lines
CREATE TRIGGER prevent_posted_journal_line_deletes
  BEFORE DELETE ON "erp_gl_journal_lines"
  FOR EACH ROW EXECUTE FUNCTION reject_ledger_modification();

-- ============================================================================
-- BALANCED JOURNAL VALIDATION TRIGGER
-- ============================================================================
-- Ensures debits equal credits before allowing journal to be posted

CREATE OR REPLACE FUNCTION validate_balanced_journal()
RETURNS TRIGGER AS $$
DECLARE
  total_debits NUMERIC;
  total_credits NUMERIC;
BEGIN
  -- Only validate when status changes to POSTED
  IF NEW.status = 'POSTED' AND (OLD.status IS NULL OR OLD.status != 'POSTED') THEN
    -- Calculate totals
    SELECT 
      COALESCE(SUM(debit), 0),
      COALESCE(SUM(credit), 0)
    INTO total_debits, total_credits
    FROM "erp_gl_journal_lines"
    WHERE "journalId" = NEW.id;
    
    -- Check balance
    IF total_debits != total_credits THEN
      RAISE EXCEPTION 'Journal % is not balanced: debits (%) != credits (%)', 
        NEW."journalNumber", total_debits, total_credits;
    END IF;
    
    -- Check for at least 2 lines (debit and credit)
    IF (SELECT COUNT(*) FROM "erp_gl_journal_lines" WHERE "journalId" = NEW.id) < 2 THEN
      RAISE EXCEPTION 'Journal % must have at least 2 lines', NEW."journalNumber";
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER validate_journal_balance
  BEFORE UPDATE ON "erp_gl_journals"
  FOR EACH ROW
  WHEN (NEW.status = 'POSTED')
  EXECUTE FUNCTION validate_balanced_journal();

-- ============================================================================
-- MATERIALIZED VIEW FOR STOCK BALANCE
-- ============================================================================
-- Pre-computed stock balances for fast queries
-- Refresh strategy: CONCURRENTLY to avoid blocking, triggered by inventory posting

CREATE MATERIALIZED VIEW IF NOT EXISTS erp_stock_balance_mv AS
SELECT
  gen_random_uuid() AS id,
  l."organizationId",
  l."itemId",
  l."lotId",
  l."warehouseId",
  l."locationId",
  lot.status,
  SUM(l."quantityDelta") AS quantity,
  MAX(l.timestamp) AS "lastUpdated"
FROM "erp_inventory_ledger" l
INNER JOIN "erp_lots" lot ON lot.id = l."lotId"
GROUP BY 
  l."organizationId",
  l."itemId",
  l."lotId",
  l."warehouseId",
  l."locationId",
  lot.status
HAVING SUM(l."quantityDelta") != 0;

-- Create unique index for CONCURRENTLY refresh
CREATE UNIQUE INDEX erp_stock_balance_mv_unique_idx 
  ON erp_stock_balance_mv ("lotId", "warehouseId", COALESCE("locationId", ''), status);

-- Create indexes for common queries
CREATE INDEX erp_stock_balance_mv_org_item_idx 
  ON erp_stock_balance_mv ("organizationId", "itemId", status);

CREATE INDEX erp_stock_balance_mv_warehouse_idx 
  ON erp_stock_balance_mv ("warehouseId", status);

CREATE INDEX erp_stock_balance_mv_lot_idx 
  ON erp_stock_balance_mv ("lotId", status);

-- ============================================================================
-- HELPER FUNCTION: Refresh Stock Balance View
-- ============================================================================
-- Call this function after inventory transactions to update the materialized view

CREATE OR REPLACE FUNCTION refresh_stock_balance_mv()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY erp_stock_balance_mv;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't fail the transaction
    RAISE WARNING 'Failed to refresh stock balance view: %', SQLERRM;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- COMMENT DOCUMENTATION
-- ============================================================================

COMMENT ON TABLE "erp_items" IS 'Pharmaceutical items with extended attributes (dosage, strength, storage, shelf life)';
COMMENT ON TABLE "erp_suppliers" IS 'Supplier master with approval workflow';
COMMENT ON TABLE "erp_warehouses" IS 'Warehouse/storage facility master';
COMMENT ON TABLE "erp_locations" IS 'Bin-level locations within warehouses';
COMMENT ON TABLE "erp_chart_of_accounts" IS 'Chart of accounts for general ledger';
COMMENT ON TABLE "erp_lots" IS 'Lot/batch tracking with expiry dates and QA status';
COMMENT ON TABLE "erp_inventory_ledger" IS 'IMMUTABLE append-only inventory transaction ledger';
COMMENT ON TABLE "erp_stock_balance" IS 'Stock balance summary (use erp_stock_balance_mv materialized view for queries)';
COMMENT ON TABLE "erp_purchase_orders" IS 'Purchase orders with approval lifecycle';
COMMENT ON TABLE "erp_grns" IS 'Goods Receipt Notes for receiving inventory';
COMMENT ON TABLE "erp_sales_orders" IS 'Sales orders with FEFO allocation';
COMMENT ON TABLE "erp_shipments" IS 'Shipments with lot validation';
COMMENT ON TABLE "erp_returns" IS 'Customer returns with QA disposition';
COMMENT ON TABLE "erp_gl_journals" IS 'General ledger journals (IMMUTABLE after posting)';
COMMENT ON TABLE "erp_posting_rules" IS 'Automated GL posting configuration for inventory events';
COMMENT ON TABLE "erp_ar_invoices" IS 'Accounts receivable invoices';
COMMENT ON TABLE "erp_ap_invoices" IS 'Accounts payable invoices';
COMMENT ON TABLE "erp_payments" IS 'Payment transactions (AR and AP)';
COMMENT ON TABLE "erp_approval_requests" IS 'Maker-checker approval workflow';
COMMENT ON TABLE "pos_cashier_shifts" IS 'POS cashier shift management';
COMMENT ON TABLE "pos_prescriptions" IS 'Prescription management for controlled substances';
COMMENT ON TABLE "pos_transactions" IS 'Point of sale transactions';
COMMENT ON TABLE "pos_sync_queue" IS 'Offline sync queue for POS terminals';

COMMENT ON MATERIALIZED VIEW erp_stock_balance_mv IS 'Pre-computed stock balances for fast FEFO allocation queries';

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

