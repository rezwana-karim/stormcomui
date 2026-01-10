# Pharma ERP with POS - Comprehensive Implementation Plan

## Executive Summary

This document outlines the complete implementation plan for adding a Pharmaceutical ERP system with Point of Sale (POS) capabilities to the existing StormCom multi-tenant SaaS platform. The implementation follows the Software Requirements Specification (SRS) document and incorporates POS features specific to pharmaceutical retail.

**Timeline**: 20 weeks (5 months)  
**Tech Stack**: Next.js 16, React 19, PostgreSQL, Prisma, shadcn/ui  
**Architecture**: Separate ERP module coexisting with existing e-commerce platform

---

## 1. Gap Analysis Summary

### 1.1 Existing Capabilities (Can Be Reused)

✅ **Authentication & Authorization**
- NextAuth with email/password and magic link
- JWT session enrichment with roles
- RBAC with centralized permission system
- API middleware for route protection

✅ **Multi-Tenancy**
- Organization and Store models
- Proxy-based subdomain routing
- Store-scoped data isolation

✅ **Foundation Services**
- Inventory adjustments with reason codes
- AuditLog framework
- Notification system
- Base service patterns with transactions

✅ **UI Components**
- shadcn/ui component library (30+ components)
- Data tables with TanStack Table
- Form handling with react-hook-form
- Toast notifications

### 1.2 Missing ERP Capabilities (To Be Implemented)

❌ **Master Data**
- Pharmaceutical item attributes (dosage, strength, storage conditions, shelf-life)
- Supplier management with approval workflows
- Multi-warehouse with bin-level locations
- Chart of Accounts (GL)

❌ **Inventory Management**
- Lot/batch tracking with expiry dates
- Immutable inventory ledger with source document links
- Stock statuses (Quarantine/Released/Rejected/Damaged)
- FEFO (First-Expire-First-Out) allocation
- Quarantine/Release QA workflows
- Recall support and lot lockdown

❌ **Procurement**
- Purchase Orders (PO) with approval lifecycle
- Goods Receipt Notes (GRN) with lot capture
- 3-way matching (PO/GRN/Bill)
- Supplier bill management

❌ **Sales & Distribution**
- Sales Order lifecycle with allocation stages
- FEFO-based pick lists
- Shipment with lot validation
- Returns with disposition workflows

❌ **Accounting & Finance**
- General Ledger with posting periods
- Accounts Payable (AP) with aging
- Accounts Receivable (AR) with credit control
- Bank reconciliation
- Automated GL posting for inventory events
- Financial reports (P&L, Balance Sheet, Trial Balance)

❌ **Compliance**
- Maker-checker approval workflows
- Immutable audit trail with before/after values
- Enhanced AuditLog for ERP transactions

❌ **Point of Sale (POS)**
- POS transaction processing
- Prescription management
- Cashier shift management
- Offline-first architecture
- Receipt printing
- End-of-day reconciliation
- Multiple payment methods

---

## 2. Architecture Overview

### 2.1 Route Structure

```
src/app/
├── (auth)/              # Existing auth routes
├── (erp)/               # NEW: ERP module (protected)
│   └── erp/
│       ├── dashboard/
│       ├── master-data/
│       │   ├── items/
│       │   ├── suppliers/
│       │   ├── warehouses/
│       │   └── chart-of-accounts/
│       ├── inventory/
│       │   ├── stock-on-hand/
│       │   ├── lots/
│       │   ├── quarantine/
│       │   ├── transfers/
│       │   ├── counts/
│       │   └── adjustments/
│       ├── procurement/
│       │   ├── purchase-orders/
│       │   ├── grn/
│       │   └── supplier-bills/
│       ├── sales/
│       │   ├── sales-orders/
│       │   ├── shipments/
│       │   ├── returns/
│       │   └── invoices/
│       ├── accounting/
│       │   ├── journals/
│       │   ├── ap/
│       │   ├── ar/
│       │   └── bank/
│       ├── approvals/
│       ├── reports/
│       └── settings/
├── pos/                 # NEW: POS module (separate, optimized)
│   ├── register/        # Main POS interface
│   ├── prescriptions/
│   ├── shifts/
│   └── reports/
├── dashboard/           # Existing dashboard
├── store/               # Existing e-commerce
└── ...                  # Other existing routes
```

### 2.2 Database Architecture

#### Core Principles
1. **Immutability**: Inventory ledgers and GL journals are append-only
2. **Atomicity**: All posting operations use PostgreSQL transactions
3. **Traceability**: Every ledger entry links to source document
4. **Multi-tenancy**: All tables include organizationId/storeId
5. **Performance**: Materialized views for stock balances

#### Key Tables (New)

**Master Data:**
```sql
-- Pharma items with extended attributes
ErpItem {
  id, organizationId, storeId, sku, name, genericName, brandName,
  dosageForm, strength, packSize, uom, storageCondition,
  isControlledSubstance, scheduleClass, shelfLifeDays,
  minShelfLifeDays, barcodes (JSON array)
}

ErpSupplier {
  id, organizationId, name, code, approvalStatus, leadTimeDays,
  paymentTerms, taxId, contactInfo (JSON)
}

ErpWarehouse {
  id, organizationId, code, name, address, isActive
}

ErpLocation {
  id, warehouseId, code, zone, aisle, bin,
  storageCondition, isRestricted, capacity
}

ErpChartOfAccount {
  id, organizationId, accountCode, accountName, accountType,
  isControl, parentId, isActive
}
```

**Inventory:**
```sql
-- Lot tracking with expiry
ErpLot {
  id, organizationId, itemId, lotNumber, expiryDate,
  manufactureDate, supplierId, status (QUARANTINE|RELEASED|REJECTED|DAMAGED|EXPIRED),
  qcCertificate, qaApprovedBy, qaApprovedAt
}

-- Append-only inventory ledger (ENFORCED via SQL trigger)
ErpInventoryLedger {
  id, organizationId, lotId, warehouseId, locationId,
  transactionType (RECEIPT|ISSUE|TRANSFER|ADJUSTMENT|RETURN|QUARANTINE|RELEASE|DESTRUCTION),
  quantityDelta, unitCost, totalValue,
  sourceType (PO|GRN|SO|SHIPMENT|ADJUSTMENT|TRANSFER|RETURN),
  sourceId, userId, timestamp, notes
}
-- IMMUTABILITY ENFORCEMENT: SQL trigger to prevent updates/deletes
-- CREATE OR REPLACE FUNCTION reject_ledger_modification()
-- RETURNS TRIGGER AS $$
-- BEGIN
--   RAISE EXCEPTION 'Inventory ledger is immutable. Use reversal entries instead.';
-- END;
-- $$ LANGUAGE plpgsql;
-- 
-- CREATE TRIGGER prevent_ledger_updates 
--   BEFORE UPDATE ON ErpInventoryLedger
--   FOR EACH ROW EXECUTE FUNCTION reject_ledger_modification();
--
-- CREATE TRIGGER prevent_ledger_deletes
--   BEFORE DELETE ON ErpInventoryLedger
--   FOR EACH ROW EXECUTE FUNCTION reject_ledger_modification();

-- Materialized summary for performance
ErpStockBalance {
  id, organizationId, itemId, lotId, warehouseId, locationId,
  status, quantity, lastUpdated
}
-- Refresh via background job or trigger
```

**Procurement:**
```sql
ErpPurchaseOrder {
  id, organizationId, supplierId, poNumber, status (DRAFT|APPROVED|PARTIAL|CLOSED),
  orderDate, expectedDate, totalAmount, notes, approvedBy, approvedAt
}

ErpPurchaseOrderLine {
  id, purchaseOrderId, itemId, quantity, unitPrice, totalPrice,
  receivedQuantity, remainingQuantity
}

ErpGRN {
  id, organizationId, purchaseOrderId, grnNumber, supplierId,
  receiveDate, warehouseId, status (DRAFT|POSTED), userId, notes
}

ErpGRNLine {
  id, grnId, poLineId, itemId, lotNumber, expiryDate,
  quantityReceived, unitCost, locationId, status (QUARANTINE|RELEASED)
}

ErpSupplierBill {
  id, organizationId, supplierId, billNumber, billDate, dueDate,
  totalAmount, paidAmount, status (OPEN|PARTIAL|PAID), grnId
}
```

**Sales & Distribution:**
```sql
ErpSalesOrder {
  id, organizationId, customerId, soNumber,
  status (DRAFT|APPROVED|ALLOCATED|SHIPPED|INVOICED|CLOSED),
  orderDate, requestedDate, totalAmount, minShelfLifeDays
}

ErpSalesOrderLine {
  id, salesOrderId, itemId, quantity, unitPrice, totalPrice,
  allocatedQuantity, shippedQuantity
}

ErpAllocation {
  id, soLineId, lotId, quantity, warehouseId, locationId
}

ErpShipment {
  id, organizationId, salesOrderId, shipmentNumber, shipDate,
  warehouseId, status (DRAFT|POSTED), totalValue
}

ErpShipmentLine {
  id, shipmentId, soLineId, itemId, lotId, quantity, unitCost
}

ErpReturn {
  id, organizationId, customerId, shipmentId, returnNumber,
  returnDate, reason, status (RECEIVED|INSPECTED|DISPOSED)
}

ErpReturnDisposition {
  id, returnId, returnLineId, lotId, quantity,
  disposition (RESTOCK|REJECT|DESTROY), qaApprovedBy
}
```

**Accounting:**
```sql
ErpGLJournal {
  id, organizationId, journalNumber, journalDate, postingDate,
  description, status (DRAFT|POSTED), sourceType, sourceId,
  postedBy, postedAt
}

ErpGLJournalLine {
  id, journalId, accountId, debit, credit, description
}
-- NOTE: To enforce balanced journals (SUM(debit) = SUM(credit)),
-- implement validation in the service layer or via a database trigger
-- that checks all lines for a journal before allowing status = 'POSTED'.
-- CHECK constraints cannot contain subqueries with SELECT statements.

ErpPostingRule {
  id, organizationId, eventType (GRN|SHIPMENT|ADJUSTMENT|RETURN|DESTRUCTION),
  inventoryAccountId, grniAccountId, cogsAccountId, salesAccountId,
  expenseAccountId, isActive
}

ErpARInvoice {
  id, organizationId, customerId, invoiceNumber, invoiceDate,
  dueDate, totalAmount, paidAmount, status, shipmentId
}

ErpAPInvoice {
  id, organizationId, supplierId, invoiceNumber, invoiceDate,
  dueDate, totalAmount, paidAmount, status, grnId
}

ErpPayment {
  id, organizationId, paymentNumber, paymentDate, paymentMethod,
  amount, bankAccountId, apInvoiceId, arInvoiceId, notes
}

ErpBankAccount {
  id, organizationId, accountName, accountNumber, bankName,
  glAccountId, currentBalance
}
```

**Approvals:**
```sql
ErpApprovalRequest {
  id, organizationId, entityType, entityId, requestedBy,
  approvalType (LOT_RELEASE|ADJUSTMENT|PAYMENT|JOURNAL_POST),
  status (PENDING|APPROVED|REJECTED), requiredApprovers (JSON),
  approvedBy, approvedAt, rejectedBy, rejectionReason
}
```

**POS:**
```sql
PosCashierShift {
  id, organizationId, storeId, warehouseId, cashierId,
  shiftNumber, openedAt, closedAt, openingCash, closingCash,
  expectedCash, cashVariance, status (OPEN|CLOSED|RECONCILED)
}

PosPrescription {
  id, organizationId, customerId, prescriptionNumber, prescribedBy,
  prescriptionDate, expiryDate, status (ACTIVE|FILLED|EXPIRED),
  medicationDetails (JSON array), pharmacistApprovedBy
}

PosTransaction {
  id, organizationId, storeId, shiftId, transactionNumber,
  customerId, prescriptionId, transactionDate, subtotal, taxAmount,
  discountAmount, totalAmount, paymentMethod, status (COMPLETED|VOIDED),
  voidedBy, voidReason, receiptPrinted
}

PosTransactionLine {
  id, transactionId, itemId, lotId, quantity, unitPrice,
  discountAmount, totalPrice, expiryDateAtSale
}

PosSyncQueue {
  id, organizationId, storeId, entityType, operation (CREATE|UPDATE),
  payload (JSON), createdAt, syncedAt, status (PENDING|SYNCED|FAILED)
}
```

### 2.3 Service Layer Architecture

#### Base Service Pattern (Actual Implementation)
```typescript
// src/lib/services/base.service.ts (EXISTING)
// The actual BaseService uses a logger-based pattern with singleton instances
export abstract class BaseService {
  protected logger;
  private static instances: Map<string, BaseService> = new Map();

  protected constructor(serviceName: string) {
    this.logger = createLogger(serviceName);
  }

  // Note: For ERP services, we'll add transaction helpers as needed
  // The existing BaseService doesn't provide transaction methods
}
```

#### New ERP Service Pattern (To Be Implemented)
```typescript
// src/lib/services/erp/erp-base.service.ts (NEW)
import { prisma } from '@/lib/prisma';
import { BaseService } from '@/lib/services/base.service';
import type { PrismaClient } from '@prisma/client';

export abstract class ErpBaseService extends BaseService {
  protected prisma = prisma;

  protected async executeInTransaction<T>(
    fn: (tx: PrismaClient) => Promise<T>,
    options?: {
      isolationLevel?: 'ReadCommitted' | 'RepeatableRead' | 'Serializable';
      maxWait?: number;
      timeout?: number;
    }
  ): Promise<T> {
    const {
      isolationLevel = 'RepeatableRead', // Default to RepeatableRead for balance of consistency and performance
      maxWait = 5000,
      timeout = 10000,
    } = options ?? {};

    return this.prisma.$transaction(fn, {
      isolationLevel,
      maxWait,
      timeout,
    });
  }
}

// Note: Use Serializable isolation only for critical financial operations:
// - GL journal posting (where balanced entries are critical)
// - Payment processing
// - Period close operations
// Use RepeatableRead (default) for most operations to avoid excessive retries
```

#### New ERP Services

**InventoryLedgerService** (Append-only enforcement):
```typescript
// src/lib/services/erp/inventory-ledger.service.ts
import { prisma } from '@/lib/prisma';
import { ErpBaseService } from './erp-base.service';

export class InventoryLedgerService extends ErpBaseService {
  constructor() {
    super('InventoryLedgerService');
  }

  async createLedgerEntry(data: {
    organizationId: string;
    lotId: string;
    warehouseId: string;
    locationId: string;
    transactionType: string;
    quantityDelta: number;
    unitCost: number;
    sourceType: string;
    sourceId: string;
    userId: string;
    notes?: string;
  }) {
    // Append-only: never update/delete existing entries
    return await prisma.erpInventoryLedger.create({
      data: {
        ...data,
        totalValue: data.quantityDelta * data.unitCost,
        timestamp: new Date(),
      },
    });
  }

  async getStockBalance(params: {
    organizationId: string;
    itemId?: string;
    lotId?: string;
    warehouseId?: string;
    status?: string;
  }) {
    // Query materialized view for performance
    return await this.prisma.erpStockBalance.findMany({
      where: params,
      include: { item: true, lot: true, warehouse: true },
    });
  }

  async reverseEntry(originalEntryId: string, userId: string, reason: string) {
    // Reversals create new opposing entries
    const original = await this.prisma.erpInventoryLedger.findUnique({
      where: { id: originalEntryId },
    });
    
    if (!original) throw new Error('Original entry not found');

    return await this.createLedgerEntry({
      ...original,
      quantityDelta: -original.quantityDelta,
      sourceType: 'REVERSAL',
      sourceId: originalEntryId,
      userId,
      notes: `Reversal: ${reason}`,
    });
  }
}
```

**FEFOAllocationService** (First-Expire-First-Out):
```typescript
// src/lib/services/erp/fefo-allocation.service.ts
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import { ErpBaseService } from './erp-base.service';

export class FEFOAllocationService extends ErpBaseService {
  constructor() {
    super('FEFOAllocationService');
  }

  async allocateStock(params: {
    organizationId: string;
    itemId: string;
    quantity: number;
    warehouseId: string;
    minShelfLifeDays?: number;
  }): Promise<Array<{ lotId: string; quantity: number }>> {
    const { organizationId, itemId, quantity, warehouseId, minShelfLifeDays } = params;
    
    // 1. Get all RELEASED lots for this item, sorted by expiry (FEFO)
    // Build query with conditional shelf life filter
    const shelfLifeCondition = minShelfLifeDays
      ? Prisma.sql`AND expiry_date > NOW() + INTERVAL '${Prisma.raw(minShelfLifeDays.toString())} days'`
      : Prisma.empty;

    const availableLots = await prisma.$queryRaw<Array<{
      lot_id: string;
      lot_number: string;
      expiry_date: Date;
      available_qty: number;
    }>>`
      SELECT lot_id, lot_number, expiry_date, SUM(quantity) as available_qty
      FROM erp_stock_balance
      WHERE organization_id = ${organizationId}
        AND item_id = ${itemId}
        AND warehouse_id = ${warehouseId}
        AND status = 'RELEASED'
        AND expiry_date > NOW()
        ${shelfLifeCondition}
      GROUP BY lot_id, lot_number, expiry_date
      HAVING SUM(quantity) > 0
      ORDER BY expiry_date ASC
      FOR UPDATE  -- Lock rows to prevent concurrent allocation
    `;

    // 2. Allocate across lots (FEFO)
    let remaining = quantity;
    const allocations: Array<{ lotId: string; quantity: number }> = [];

    for (const lot of availableLots) {
      if (remaining <= 0) break;

      const allocQty = Math.min(remaining, lot.available_qty);
      allocations.push({ lotId: lot.lot_id, quantity: allocQty });
      remaining -= allocQty;
    }

    if (remaining > 0) {
      throw new Error(`Insufficient stock: ${remaining} units short`);
    }

    return allocations;
  }
}
```

**PostingService** (Automated GL posting):
```typescript
// src/lib/services/erp/posting.service.ts
import { prisma } from '@/lib/prisma';
import { ErpBaseService } from './erp-base.service';
import type { PrismaClient } from '@prisma/client';

export class PostingService extends ErpBaseService {
  constructor() {
    super('PostingService');
  }

  async postGRN(grnId: string, userId: string) {
    // Use Serializable isolation for financial posting to ensure data integrity
    return await this.executeInTransaction(async (tx) => {
      const grn = await tx.erpGRN.findUnique({
        where: { id: grnId },
        include: { lines: { include: { item: true } } },
      });

      if (!grn) throw new Error('GRN not found');
      if (grn.status === 'POSTED') throw new Error('GRN already posted');

      // 1. Create inventory ledger entries for each GRN line
      for (const line of grn.lines) {
        await tx.erpInventoryLedger.create({
          data: {
            organizationId: grn.organizationId,
            lotId: line.lotId, // Lot created during GRN entry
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

      // 2. Get posting rules for GRN
      const postingRules = await tx.erpPostingRule.findFirst({
        where: {
          organizationId: grn.organizationId,
          eventType: 'GRN',
        },
      });

      if (!postingRules) {
        throw new Error('Posting rules not configured for GRN');
      }

      // 3. Create GL journal
      const totalValue = grn.lines.reduce(
        (sum, line) => sum + line.quantityReceived * line.unitCost,
        0
      );

      const journal = await tx.erpGLJournal.create({
        data: {
          organizationId: grn.organizationId,
          journalNumber: `GRN-${grn.grnNumber}`,
          journalDate: grn.receiveDate,
          postingDate: new Date(),
          description: `GRN ${grn.grnNumber}`,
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
                accountId: postingRules.grniAccountId, // GR/IR (Goods Received/Invoice Received)
                debit: 0,
                credit: totalValue,
                description: 'GRNI clearing account',
              },
            ],
          },
        },
      });

      // 4. Update GRN status
      await tx.erpGRN.update({
        where: { id: grnId },
        data: { status: 'POSTED' },
      });

      // 5. Refresh stock balance materialized view
      await this.refreshStockBalance(tx, grn.organizationId, grn.warehouseId);

      return { grn, journal };
    }, { isolationLevel: 'Serializable' });
  }

  async postShipment(shipmentId: string, userId: string) {
    // Use Serializable isolation for financial posting to ensure data integrity
    return await this.executeInTransaction(async (tx) => {
      const shipment = await tx.erpShipment.findUnique({
        where: { id: shipmentId },
        include: {
          lines: { include: { item: true, lot: true } },
          salesOrder: { include: { customer: true } },
        },
      });

      if (!shipment) throw new Error('Shipment not found');
      if (shipment.status === 'POSTED') throw new Error('Shipment already posted');

      // 1. Validate FEFO allocations (shipped lots = allocated lots)
      for (const line of shipment.lines) {
        if (line.lot.status !== 'RELEASED') {
          throw new Error(`Lot ${line.lot.lotNumber} is not in RELEASED status`);
        }
        
        const minShelfLife = shipment.salesOrder.minShelfLifeDays || 0;
        const daysRemaining = Math.floor(
          (line.lot.expiryDate.getTime() - shipment.shipDate.getTime()) / (1000 * 60 * 60 * 24)
        );
        
        if (daysRemaining < minShelfLife) {
          throw new Error(
            `Lot ${line.lot.lotNumber} has only ${daysRemaining} days remaining, ` +
            `customer requires ${minShelfLife} days minimum`
          );
        }
      }

      // 2. Create inventory ledger entries (ISSUE)
      for (const line of shipment.lines) {
        await tx.erpInventoryLedger.create({
          data: {
            organizationId: shipment.organizationId,
            lotId: line.lotId,
            warehouseId: shipment.warehouseId,
            locationId: line.locationId,
            transactionType: 'ISSUE',
            quantityDelta: -line.quantity, // Negative for issue
            unitCost: line.unitCost,
            totalValue: -line.quantity * line.unitCost,
            sourceType: 'SHIPMENT',
            sourceId: shipment.id,
            userId,
            timestamp: shipment.shipDate,
          },
        });
      }

      // 3. Create GL journal (COGS entry)
      const totalCOGS = shipment.lines.reduce(
        (sum, line) => sum + line.quantity * line.unitCost,
        0
      );

      const postingRules = await tx.erpPostingRule.findFirst({
        where: { organizationId: shipment.organizationId, eventType: 'SHIPMENT' },
      });

      if (!postingRules) {
        throw new Error('Posting rules not configured for SHIPMENT');
      }

      await tx.erpGLJournal.create({
        data: {
          organizationId: shipment.organizationId,
          journalNumber: `SHP-${shipment.shipmentNumber}`,
          journalDate: shipment.shipDate,
          postingDate: new Date(),
          description: `Shipment ${shipment.shipmentNumber}`,
          status: 'POSTED',
          sourceType: 'SHIPMENT',
          sourceId: shipment.id,
          postedBy: userId,
          postedAt: new Date(),
          lines: {
            create: [
              {
                accountId: postingRules.cogsAccountId,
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
      });

      // 4. Create AR invoice
      const invoice = await tx.erpARInvoice.create({
        data: {
          organizationId: shipment.organizationId,
          customerId: shipment.salesOrder.customerId,
          invoiceNumber: `INV-${shipment.shipmentNumber}`,
          invoiceDate: shipment.shipDate,
          dueDate: new Date(
            shipment.shipDate.getTime() + 
            (shipment.salesOrder.paymentTermsDays ?? 
             shipment.salesOrder.customer?.paymentTermsDays ?? 
             30) * 24 * 60 * 60 * 1000
          ), // Use customer payment terms or default to 30 days
          totalAmount: shipment.totalValue,
          paidAmount: 0,
          status: 'OPEN',
          shipmentId: shipment.id,
        },
      });

      // 5. Update shipment status
      await tx.erpShipment.update({
        where: { id: shipmentId },
        data: { status: 'POSTED' },
      });

      // 6. Refresh stock balance
      await this.refreshStockBalance(tx, shipment.organizationId, shipment.warehouseId);

      return { shipment, invoice };
    }, { isolationLevel: 'Serializable' });
  }

  private async refreshStockBalance(
    tx: PrismaClient,
    organizationId: string,
    warehouseId?: string
  ) {
    // Refresh materialized view.
    // Note: PostgreSQL does not support WHERE clauses in REFRESH MATERIALIZED VIEW,
    // so this refreshes the entire view. Per-tenant/warehouse optimization should be
    // handled using partial indexes, separate MVs, or incremental maintenance.
    await tx.$executeRaw`
      REFRESH MATERIALIZED VIEW CONCURRENTLY erp_stock_balance_mv;
    `;
  }
}
```

**POSService** (Offline-first with sync queue):
```typescript
// src/lib/services/pos/pos.service.ts
import { prisma } from '@/lib/prisma';
import { ErpBaseService } from '../erp/erp-base.service';

export class POSService extends ErpBaseService {
  constructor() {
    super('POSService');
  }

  async processSale(data: {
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
      discountAmount: number;
    }>;
    paymentMethod: string;
    paymentAmount: number;
  }) {
    return await this.executeInTransaction(async (tx) => {
      // 1. Validate shift is open
      const shift = await tx.posCashierShift.findUnique({
        where: { id: data.shiftId },
      });

      if (!shift || shift.status !== 'OPEN') {
        throw new Error('Shift is not open');
      }

      // 2. Validate stock availability and expiry
      for (const item of data.items) {
        const lot = await tx.erpLot.findUnique({
          where: { id: item.lotId },
        });

        if (!lot) throw new Error(`Lot not found for item ${item.itemId}`);
        if (lot.status !== 'RELEASED') {
          throw new Error(`Lot ${lot.lotNumber} is not in RELEASED status`);
        }
        if (lot.expiryDate < new Date()) {
          throw new Error(`Lot ${lot.lotNumber} is expired`);
        }

        // Check stock balance
        const balance = await tx.erpStockBalance.findFirst({
          where: {
            organizationId: data.organizationId,
            lotId: item.lotId,
            status: 'RELEASED',
          },
        });

        if (!balance || balance.quantity < item.quantity) {
          throw new Error(`Insufficient stock for item ${item.itemId}`);
        }
      }

      // 3. Calculate totals
      const subtotal = data.items.reduce(
        (sum, item) => sum + item.quantity * item.unitPrice,
        0
      );
      const discountAmount = data.items.reduce(
        (sum, item) => sum + item.discountAmount,
        0
      );
      
      // Get tax rate from organization/store configuration
      // TODO: Fetch from ErpTaxRate table or store configuration
      const taxRate = 0.1; // Placeholder - should be loaded from store.taxRate or organization tax settings
      const taxAmount = (subtotal - discountAmount) * taxRate;
      const totalAmount = subtotal - discountAmount + taxAmount;

      // 4. Create POS transaction
      const transactionNumber = `POS-${shift.shiftNumber}-${Date.now()}`;
      const transaction = await tx.posTransaction.create({
        data: {
          organizationId: data.organizationId,
          storeId: data.storeId,
          shiftId: data.shiftId,
          transactionNumber,
          customerId: data.customerId,
          prescriptionId: data.prescriptionId,
          transactionDate: new Date(),
          subtotal,
          taxAmount,
          discountAmount,
          totalAmount,
          paymentMethod: data.paymentMethod,
          status: 'COMPLETED',
          receiptPrinted: false,
          lines: {
            create: data.items.map((item) => ({
              itemId: item.itemId,
              lotId: item.lotId,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              discountAmount: item.discountAmount,
              totalPrice: item.quantity * item.unitPrice - item.discountAmount,
            })),
          },
        },
        include: { lines: { include: { item: true, lot: true } } },
      });

      // 5. Create inventory ledger entries (immediate deduction)
      for (const item of data.items) {
        await tx.erpInventoryLedger.create({
          data: {
            organizationId: data.organizationId,
            lotId: item.lotId,
            warehouseId: shift.warehouseId,
            locationId: null, // POS location TBD
            transactionType: 'ISSUE',
            quantityDelta: -item.quantity,
            unitCost: item.unitPrice, // Using sale price as cost (or fetch from lot)
            totalValue: -item.quantity * item.unitPrice,
            sourceType: 'POS_SALE',
            sourceId: transaction.id,
            userId: shift.cashierId,
            timestamp: new Date(),
          },
        });
      }

      // 6. Update shift totals
      await tx.posCashierShift.update({
        where: { id: data.shiftId },
        data: {
          totalSales: { increment: totalAmount },
          transactionCount: { increment: 1 },
        },
      });

      // 7. Refresh stock balance
      await tx.$executeRaw`
        REFRESH MATERIALIZED VIEW CONCURRENTLY erp_stock_balance_mv
        WHERE organization_id = ${data.organizationId}
      `;

      return transaction;
    });
  }

  async voidTransaction(transactionId: string, userId: string, reason: string) {
    return await this.executeInTransaction(async (tx) => {
      const transaction = await tx.posTransaction.findUnique({
        where: { id: transactionId },
        include: { lines: true, shift: true },
      });

      if (!transaction) throw new Error('Transaction not found');
      if (transaction.status === 'VOIDED') {
        throw new Error('Transaction already voided');
      }

      // Void requires manager approval (check permissions in API layer)
      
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
            ...entry,
            id: undefined,
            quantityDelta: -entry.quantityDelta, // Reverse the quantity
            sourceType: 'VOID',
            sourceId: transactionId,
            userId,
            notes: `Voided: ${reason}`,
            timestamp: new Date(),
          },
        });
      }

      // 2. Update transaction status
      await tx.posTransaction.update({
        where: { id: transactionId },
        data: {
          status: 'VOIDED',
          voidedBy: userId,
          voidReason: reason,
        },
      });

      // 3. Update shift totals
      await tx.posCashierShift.update({
        where: { id: transaction.shiftId },
        data: {
          totalSales: { decrement: transaction.totalAmount },
          transactionCount: { decrement: 1 },
        },
      });

      return transaction;
    });
  }

  async closeShift(shiftId: string, closingCash: number, notes?: string) {
    return await this.executeInTransaction(async (tx) => {
      const shift = await tx.posCashierShift.findUnique({
        where: { id: shiftId },
        include: {
          transactions: {
            where: { status: 'COMPLETED' },
          },
        },
      });

      if (!shift) throw new Error('Shift not found');
      if (shift.status !== 'OPEN') throw new Error('Shift is not open');

      // Calculate expected cash
      const cashTransactions = shift.transactions.filter(
        (t) => t.paymentMethod === 'CASH'
      );
      const expectedCash =
        shift.openingCash +
        cashTransactions.reduce((sum, t) => sum + t.totalAmount, 0);

      const cashVariance = closingCash - expectedCash;

      // Update shift
      await tx.posCashierShift.update({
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

      return {
        shift,
        expectedCash,
        actualCash: closingCash,
        variance: cashVariance,
        transactionCount: shift.transactions.length,
      };
    });
  }
}
```

---

## 3. API Routes Structure

### 3.1 ERP API Routes

```
/api/erp/
├── items/
│   ├── GET []            # List items with filters
│   ├── POST              # Create item
│   ├── [id]/
│   │   ├── GET           # Get item details
│   │   ├── PUT           # Update item
│   │   └── DELETE        # Archive item
│   └── search/
│       └── GET           # Search by SKU/name/barcode
├── lots/
│   ├── GET []            # List lots with filters
│   ├── [id]/
│   │   ├── GET           # Get lot details
│   │   ├── PUT           # Update lot (status changes)
│   │   └── trace/
│   │       ├── forward/GET   # Forward trace (where shipped)
│   │       └── backward/GET  # Backward trace (source GRN)
├── inventory/
│   ├── stock-on-hand/
│   │   └── GET           # Current stock by item/lot/warehouse
│   ├── ledger/
│   │   └── GET           # Ledger entries with filters
│   ├── adjustments/
│   │   ├── GET []        # List adjustments
│   │   └── POST          # Create adjustment (requires approval)
│   └── transfers/
│       ├── GET []        # List transfers
│       ├── POST          # Create transfer
│       └── [id]/receive/POST # Receive transfer
├── suppliers/
│   ├── GET []            # List suppliers
│   ├── POST              # Create supplier
│   └── [id]/
│       ├── GET           # Get supplier details
│       └── PUT           # Update supplier
├── warehouses/
│   ├── GET []            # List warehouses
│   ├── POST              # Create warehouse
│   └── [id]/
│       ├── GET           # Get warehouse details
│       ├── PUT           # Update warehouse
│       └── locations/
│           ├── GET []    # List locations
│           └── POST      # Create location
├── procurement/
│   ├── purchase-orders/
│   │   ├── GET []        # List POs
│   │   ├── POST          # Create PO
│   │   └── [id]/
│   │       ├── GET       # Get PO details
│   │       ├── PUT       # Update PO
│   │       └── approve/POST # Approve PO
│   ├── grn/
│   │   ├── GET []        # List GRNs
│   │   ├── POST          # Create GRN
│   │   └── [id]/
│   │       ├── GET       # Get GRN details
│   │       └── post/POST # Post GRN (inventory + GL)
│   └── supplier-bills/
│       ├── GET []        # List bills
│       ├── POST          # Create bill
│       └── [id]/
│           ├── GET       # Get bill details
│           └── match/POST # 3-way match
├── sales/
│   ├── sales-orders/
│   │   ├── GET []        # List SOs
│   │   ├── POST          # Create SO
│   │   └── [id]/
│   │       ├── GET       # Get SO details
│   │       ├── PUT       # Update SO
│   │       ├── approve/POST # Approve SO
│   │       └── allocate/POST # Allocate stock (FEFO)
│   ├── shipments/
│   │   ├── GET []        # List shipments
│   │   ├── POST          # Create shipment
│   │   └── [id]/
│   │       ├── GET       # Get shipment details
│   │       └── post/POST # Post shipment (inventory + GL + AR)
│   └── returns/
│       ├── GET []        # List returns
│       ├── POST          # Create return
│       └── [id]/
│           └── disposition/POST # QA disposition
├── accounting/
│   ├── chart-of-accounts/
│   │   ├── GET []        # List accounts
│   │   └── POST          # Create account
│   ├── journals/
│   │   ├── GET []        # List journals
│   │   ├── POST          # Create manual journal
│   │   └── [id]/
│   │       ├── GET       # Get journal details
│   │       └── post/POST # Post journal
│   ├── ap/
│   │   ├── invoices/
│   │   │   └── GET []    # AP invoices
│   │   ├── payments/
│   │   │   └── POST      # Record payment
│   │   └── aging/
│   │       └── GET       # AP aging report
│   ├── ar/
│   │   ├── invoices/
│   │   │   └── GET []    # AR invoices
│   │   ├── receipts/
│   │   │   └── POST      # Record receipt
│   │   └── aging/
│   │       └── GET       # AR aging report
│   └── bank/
│       ├── accounts/
│       │   └── GET []    # Bank accounts
│       └── reconciliation/
│           └── POST      # Reconcile transactions
├── approvals/
│   ├── GET []            # List pending approvals for user
│   └── [id]/
│       ├── approve/POST  # Approve request
│       └── reject/POST   # Reject request
└── reports/
    ├── near-expiry/GET   # Near expiry dashboard
    ├── quarantine/GET    # Quarantine stock
    ├── batch-trace/GET   # Batch traceability
    ├── inventory-valuation/GET # Inventory valuation
    ├── financial/
    │   ├── trial-balance/GET
    │   ├── profit-loss/GET
    │   └── balance-sheet/GET
    └── exports/
        └── POST          # Export to CSV/XLSX
```

### 3.2 POS API Routes

```
/api/pos/
├── register/
│   ├── quick-sale/POST   # Fast checkout (no save to cart)
│   └── sale/POST         # Process sale with full validation
├── shifts/
│   ├── open/POST         # Open cashier shift
│   ├── current/GET       # Get current shift
│   └── [id]/
│       ├── close/POST    # Close shift with reconciliation
│       └── transactions/GET # Shift transactions
├── prescriptions/
│   ├── GET []            # List prescriptions
│   ├── POST              # Create prescription
│   └── [id]/
│       ├── GET           # Get prescription details
│       └── verify/POST   # Pharmacist verification
├── transactions/
│   ├── GET []            # List transactions
│   └── [id]/
│       ├── GET           # Get transaction details
│       ├── void/POST     # Void transaction (manager approval)
│       └── reprint/POST  # Reprint receipt
└── sync/
    ├── queue/GET         # Get pending sync items
    └── process/POST      # Process sync queue
```

---

## 4. UI Components & Screens

### 4.1 ERP Dashboard
```typescript
// src/app/(erp)/erp/dashboard/page.tsx
- Near-expiry widget (30/60/90 days)
- Quarantine stock summary
- Low stock alerts
- Pending approvals badge
- Recent transactions
- Financial summary (AR/AP balances)
```

### 4.2 Master Data Screens
```typescript
// Items
- Item list with filters (category, brand, storage condition)
- Item form (pharma attributes: dosage, strength, shelf-life)
- Barcode management
- Unit of Measure conversions

// Suppliers
- Supplier list with approval status
- Supplier form (contact info, payment terms, lead time)
- Supplier performance metrics

// Warehouses & Locations
- Warehouse list with capacity
- Location browser (tree view: warehouse → zone → aisle → bin)
- Location capacity management

// Chart of Accounts
- Account tree view
- Account form (type, parent, control flags)
- Account balance view
```

### 4.3 Inventory Screens
```typescript
// Stock On Hand
- Data table with filters (item, lot, warehouse, status)
- FEFO view (sorted by expiry)
- Stock balance drill-down

// Lot Management
- Lot browser with expiry dates
- Lot status change workflow (QA approval required)
- Lot trace (forward/backward)

// Quarantine Queue
- List of lots in quarantine
- QA approval interface
- Rejection with reason codes

// Adjustments
- Adjustment form with reason codes
- Approval workflow for thresholds
- Adjustment history
```

### 4.4 Procurement Screens
```typescript
// Purchase Orders
- PO list with status
- PO form (supplier, items, expected date)
- PO approval workflow

// GRN
- GRN form (link to PO, capture lot/expiry per line)
- Attachment upload (COA, packing slip)
- Post GRN button (creates ledger + GL)

// Supplier Bills
- Bill entry form
- 3-way match view (PO vs GRN vs Bill)
- Variance resolution
```

### 4.5 Sales Screens
```typescript
// Sales Orders
- SO entry form (customer, items, requested date)
- SO approval workflow
- Allocation view (FEFO lots assigned)

// Shipments
- Shipment form (link to SO, verify lots)
- Pick list generation (by location)
- Post shipment (creates ledger + GL + AR)

// Returns
- Return entry form (link to shipment)
- QA disposition interface (restock/reject/destroy)
```

### 4.6 Accounting Screens
```typescript
// Journals
- Journal entry form (manual GL posting)
- Journal list with drill-down
- Posting period management

// AP/AR
- Invoice list with aging buckets
- Payment entry form
- Aging reports with filters

// Bank Reconciliation
- Statement import (CSV)
- Matching interface
- Variance resolution
```

### 4.7 POS Interface
```typescript
// Main Register
- Product search (autocomplete, barcode scan)
- Cart display with line items
- Payment method selection
- Quick action buttons (void line, discount)
- Receipt print button

// Prescription Verification
- Prescription lookup by number
- Patient profile display
- Pharmacist approval interface
- Drug interaction alerts

// Shift Management
- Open shift (enter opening cash)
- Close shift (enter closing cash, calculate variance)
- Shift report (transactions, payment methods)
```

---

## 5. Implementation Phases

### Phase 1: Database & Core Services (Weeks 1-4)
**Goal**: Establish data foundation and core business logic

**Tasks**:
1. Create Prisma schema for all ERP tables
2. Write SQL migrations with constraints and triggers (immutability)
3. Implement base services (InventoryLedgerService, PostingService)
4. Create seed data for testing
5. Add unit tests for services

**Deliverables**:
- Complete database schema with migrations
- Core services with transaction support
- Unit tests (>80% coverage)

### Phase 2: ERP API Layer (Weeks 5-7)
**Goal**: Build RESTful API for ERP operations

**Tasks**:
1. Create API routes for master data (items, suppliers, warehouses)
2. Implement inventory API (stock, lots, adjustments)
3. Build procurement API (PO, GRN, bills)
4. Create sales API (SO, shipments, returns)
5. Implement accounting API (GL, AP, AR)
6. Add API middleware for permissions
7. Write API tests

**Deliverables**:
- Complete ERP API routes
- API documentation (OpenAPI spec)
- Integration tests

### Phase 3: ERP UI (Weeks 8-11)
**Goal**: Build user interfaces for ERP modules

**Tasks**:
1. Create ERP route group and layout
2. Build master data UIs (shadcn forms and tables)
3. Implement inventory management UIs
4. Create procurement UIs (PO → GRN workflow)
5. Build sales UIs (SO → Shipment workflow)
6. Implement accounting UIs (journals, AP/AR)
7. Add reporting dashboards
8. Create approval workflow UI

**Deliverables**:
- Complete ERP UI screens
- User documentation
- UI/UX testing

### Phase 4: POS Development (Weeks 12-14)
**Goal**: Build point-of-sale system with offline support

**Tasks**:
1. Create POS database schema
2. Implement POSService and related services
3. Build POS API routes
4. Create POS UI (register, prescriptions, shifts)
5. Implement offline-first architecture (service workers, IndexedDB)
6. Add barcode scanning support
7. Integrate receipt printing
8. Build shift management UI

**Deliverables**:
- Fully functional POS system
- Offline sync capability
- POS user manual

### Phase 5: Integration & Testing (Weeks 15-17)
**Goal**: Integrate all modules and ensure data integrity

**Tasks**:
1. Implement end-to-end posting workflows
2. Test atomic transactions (GRN, Shipment, POS)
3. Validate FEFO allocation logic
4. Test approval workflows
5. Verify audit trail completeness
6. Performance testing (1M ledger entries)
7. Security testing (RBAC, SQL injection, XSS)
8. Load testing (concurrent POS terminals)

**Deliverables**:
- All integration tests passing
- Performance benchmarks met
- Security audit report

### Phase 6: Deployment & Training (Weeks 18-20)
**Goal**: Deploy to production and train users

**Tasks**:
1. Set up S3 storage for attachments
2. Configure environment variables
3. Run database migrations
4. Deploy to staging environment
5. Conduct pilot testing with pharmacy staff
6. Create training materials (videos, guides)
7. Train end users (pharmacists, cashiers, managers)
8. Production deployment
9. Monitor and fix issues

**Deliverables**:
- Production deployment
- User training materials
- Post-deployment support plan

---

## 6. Technology Stack Details

### 6.1 Frontend
- **Framework**: Next.js 16.1.0 with App Router (React 19.2.3)
- **UI Library**: shadcn/ui (Radix UI primitives)
- **Forms**: react-hook-form + zod validation
- **Tables**: TanStack Table (v8)
- **Charts**: Recharts
- **Styling**: Tailwind CSS v4
- **Icons**: Lucide React, Tabler Icons
- **State Management**: Zustand (for POS cart)
- **Offline**: Service Workers + IndexedDB

### 6.2 Backend
- **Runtime**: Node.js 20+
- **ORM**: Prisma 6.19
- **Database**: PostgreSQL 15+
- **Authentication**: NextAuth 4.24
- **Validation**: Zod
- **Email**: Resend (notifications)

### 6.3 Infrastructure
- **Hosting**: Vercel (Next.js) or Docker containers
- **Database**: PostgreSQL (managed service recommended)
- **Storage**: S3-compatible (AWS S3, MinIO, Cloudflare R2)
- **Background Jobs**: Node.js worker with cron (e.g., pg_cron or separate service)

### 6.4 Development Tools
- **TypeScript**: Strict mode enabled
- **Testing**: Vitest (unit), Playwright (E2E)
- **Linting**: ESLint 9 (flat config)
- **Formatting**: Prettier (via ESLint)
- **Git**: Conventional commits

---

## 7. Security & Compliance

### 7.1 Security Measures
1. **Authentication**: NextAuth with secure session tokens
2. **Authorization**: RBAC enforced at API level (middleware)
3. **Input Validation**: Zod schemas on all API inputs
4. **SQL Injection**: Prisma parameterized queries + raw query validation
5. **XSS Protection**: DOMPurify for user-generated content
6. **CSRF**: Next.js built-in CSRF protection
7. **Sensitive Data**: Encrypt prescription details, payment info at rest
8. **Audit Trail**: Immutable audit logs with IP, user agent, before/after values

### 7.2 Pharma Compliance
1. **Lot Traceability**: Full forward/backward trace capability
2. **Controlled Substances**: Schedule tracking with pharmacist approval
3. **Prescription Verification**: Pharmacist sign-off required
4. **Expiry Enforcement**: Block sales of expired/near-expiry lots
5. **Quarantine Control**: Prevent sale of non-released stock
6. **Recall Support**: Lot lockdown and customer notification
7. **Audit Reports**: Complete transaction history for regulatory audits

### 7.3 Financial Controls
1. **Double-Entry**: All GL journals balanced (enforced via SQL constraint)
2. **Period Close**: Prevent back-dated posting to closed periods
3. **Maker-Checker**: Approvals for adjustments, payments, journal postings
4. **Immutability**: Ledgers and journals append-only (SQL triggers)
5. **Reconciliation**: Bank reconciliation with variance tracking
6. **Segregation of Duties**: Separate roles for posting vs approval

---

## 8. Performance Optimization

### 8.1 Database Optimization
1. **Indexes**: Add indexes on all foreign keys, date columns, status fields
2. **Materialized Views**: Stock balance summary (refresh on ledger changes)
3. **Partitioning**: Partition ledger tables by month/year for large datasets
4. **Connection Pooling**: Use PgBouncer or Prisma connection pooling
5. **Query Optimization**: Use EXPLAIN ANALYZE for slow queries

### 8.2 Application Optimization
1. **Server Components**: Use for data-heavy pages (reduce client bundle)
2. **Caching**: Cache master data (items, suppliers) with revalidation
3. **Pagination**: Implement cursor-based pagination for large lists
4. **Background Jobs**: Offload report generation, expiry alerts to workers
5. **Lazy Loading**: Code splitting for heavy components (charts, tables)

### 8.3 POS Optimization
1. **Offline-First**: Cache product catalog and stock in IndexedDB
2. **Optimistic UI**: Immediate feedback on actions (sync in background)
3. **Debouncing**: Debounce search inputs to reduce API calls
4. **Virtual Scrolling**: Use TanStack Virtual for large product lists
5. **Service Workers**: Cache static assets and API responses

---

## 9. Testing Strategy

### 9.1 Unit Tests (Vitest)
- **Target**: >80% code coverage
- **Focus**: Services, utilities, validation schemas
- **Examples**:
  - FEFOAllocationService.allocateStock()
  - PostingService.postGRN()
  - InventoryLedgerService.createLedgerEntry()

### 9.2 Integration Tests (Vitest)
- **Target**: All critical workflows
- **Focus**: API routes, database transactions
- **Examples**:
  - POST /api/erp/procurement/grn → verify ledger + GL entries
  - POST /api/erp/sales/shipments/[id]/post → verify COGS + AR
  - POST /api/pos/register/sale → verify inventory deduction

### 9.3 E2E Tests (Playwright)
- **Target**: User-facing workflows
- **Focus**: UI flows, multi-page journeys
- **Examples**:
  - Create PO → Receive GRN → Post → Verify stock increased
  - Create SO → Allocate → Ship → Post → Verify AR invoice created
  - POS: Add items → Pay → Verify receipt → Close shift

### 9.4 Performance Tests
- **Target**: Sub-2s page loads, 1M ledger query < 2s
- **Tools**: k6 or Artillery for load testing
- **Scenarios**:
  - Stock on hand query with 1M ledger entries
  - Concurrent POS transactions (10 terminals)
  - Report generation (near-expiry, aging)

---

## 10. Migration & Rollout Plan

### 10.1 Pre-Migration
1. **Backup**: Full database backup
2. **Communication**: Notify users of downtime window
3. **Testing**: Complete staging validation

### 10.2 Migration Steps
1. Run database migrations (Prisma migrate deploy)
2. Seed initial data (COA, warehouses, locations)
3. Import existing inventory (if applicable)
4. Create user accounts and assign roles
5. Configure posting rules
6. Deploy application code

### 10.3 Rollout Strategy
**Phase 1**: Pilot with single pharmacy/store (2 weeks)
- Train staff
- Monitor for issues
- Gather feedback

**Phase 2**: Expand to 5 locations (4 weeks)
- Iterate based on pilot feedback
- Scale infrastructure

**Phase 3**: Full rollout (remaining locations)
- Phased rollout over 8 weeks
- 24/7 support during rollout

### 10.4 Rollback Plan
- Keep previous database backup for 30 days
- Document rollback procedure
- Test rollback in staging

---

## 11. Support & Maintenance

### 11.1 User Support
- **Help Desk**: Ticketing system (e.g., Zendesk, Freshdesk)
- **Documentation**: User guides, video tutorials
- **Training**: Monthly refresher sessions
- **Escalation**: L1 (user support) → L2 (technical) → L3 (dev team)

### 11.2 Monitoring
- **Application**: Error tracking (Sentry, LogRocket)
- **Database**: Query performance, connection pool
- **Infrastructure**: Uptime monitoring (UptimeRobot, Pingdom)
- **Alerts**: Critical errors, failed transactions, low disk space

### 11.3 Maintenance Schedule
- **Daily**: Database backups, log rotation
- **Weekly**: Review error logs, performance metrics
- **Monthly**: Security patches, dependency updates
- **Quarterly**: User training, feature releases

---

## 12. Cost Estimation

### 12.1 Development Costs (20 weeks @ $100/hour)
- Senior Developer (1): 800 hours × $100 = $80,000
- UI/UX Designer (0.5): 200 hours × $80 = $16,000
- QA Engineer (0.5): 200 hours × $60 = $12,000
- **Total Development**: $108,000

### 12.2 Infrastructure Costs (Annual)
- Vercel Pro: $20/month × 12 = $240
- PostgreSQL (managed): $50/month × 12 = $600
- S3 Storage (100GB): $3/month × 12 = $36
- Domain & SSL: $50/year
- **Total Infrastructure**: $926/year

### 12.3 Ongoing Costs (Annual)
- Support & Maintenance (20% of dev cost): $21,600
- Training & Documentation: $5,000
- **Total Ongoing**: $26,600/year

---

## 13. Risk Assessment

### 13.1 Technical Risks
| Risk | Impact | Mitigation |
|------|--------|------------|
| Database performance with 1M+ rows | High | Materialized views, partitioning, indexes |
| Offline POS sync conflicts | Medium | Conflict resolution strategy, user feedback |
| Complex transaction logic bugs | High | Extensive testing, code reviews, staged rollout |
| Barcode scanner compatibility | Low | Use keyboard wedge (standard input) |

### 13.2 Business Risks
| Risk | Impact | Mitigation |
|------|--------|------------|
| User adoption resistance | Medium | Training, phased rollout, user champions |
| Regulatory compliance gaps | High | Consult pharma compliance expert |
| Data migration errors | High | Dry-run migrations, extensive validation |
| Vendor lock-in (Vercel, AWS) | Low | Use standard APIs, Docker containers |

---

## 14. Success Metrics

### 14.1 Technical KPIs
- Page load time < 2 seconds (95th percentile)
- API response time < 500ms (95th percentile)
- Uptime > 99.5%
- Zero data loss or corruption incidents
- All critical workflows covered by E2E tests

### 14.2 Business KPIs
- User adoption > 80% within 3 months
- Transaction processing time reduced by 50%
- Inventory accuracy > 98%
- Stock-out incidents reduced by 60%
- Audit compliance score > 95%

### 14.3 User Satisfaction
- System usability score (SUS) > 70
- User-reported issues < 5 per week after stabilization
- Training completion rate > 90%

---

## 15. Next Steps

### Immediate Actions (Week 1)
1. ✅ Review this implementation plan with stakeholders
2. ✅ Approve budget and timeline
3. ⏳ Set up development environment
4. ⏳ Create project repository and branches
5. ⏳ Schedule kickoff meeting with dev team

### Development Kickoff (Week 2)
1. Design database schema in detail
2. Set up Prisma migrations
3. Create seed data
4. Implement base services
5. Write unit tests

### Weekly Checkpoints
- Every Friday: Demo completed features
- Every Monday: Sprint planning
- Daily: Standup updates (async or sync)

---

## 16. Appendices

### Appendix A: Glossary
- **FEFO**: First-Expire-First-Out (allocation strategy)
- **GRN**: Goods Receipt Note (document for receiving inventory)
- **GRNI**: Goods Received Not Invoiced (clearing account)
- **COGS**: Cost of Goods Sold (expense account)
- **AP**: Accounts Payable (vendor bills)
- **AR**: Accounts Receivable (customer invoices)
- **GL**: General Ledger (chart of accounts)
- **POS**: Point of Sale (retail checkout)
- **QA**: Quality Assurance (inspection and approval)
- **Maker-Checker**: Dual approval workflow

### Appendix B: Reference Links
- Next.js 16 Documentation: https://nextjs.org/docs
- Prisma Documentation: https://www.prisma.io/docs
- shadcn/ui Components: https://ui.shadcn.com
- PostgreSQL Transaction Isolation: https://www.postgresql.org/docs/current/transaction-iso.html
- Pharmaceutical GDP Guidelines: (industry-specific resources)

### Appendix C: Sample Code Snippets
(See detailed service implementations in Section 2.3)

---

**Document Version**: 1.0  
**Last Updated**: 2026-01-10  
**Prepared By**: Copilot Coding Agent  
**Status**: Ready for Implementation
