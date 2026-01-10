# Pharma ERP + POS Database Schema Documentation

## Overview

This document describes the complete database schema for the Pharmaceutical ERP and Point of Sale system integrated into StormCom.

**Schema Version**: 1.0  
**Migration**: `20260110212732_add_pharma_erp_pos_schema`  
**Total Tables**: 30+  
**Total Enums**: 21

---

## Architecture Principles

### 1. Multi-Tenancy
All ERP and POS tables include `organizationId` and/or `storeId` for complete data isolation between tenants.

### 2. Immutability
Critical financial tables are append-only and enforced by PostgreSQL triggers:
- **ErpInventoryLedger**: No updates/deletes allowed. Use reversal entries for corrections.
- **ErpGLJournal**: No modifications after `status = 'POSTED'`. Create reversal journals instead.

### 3. Traceability
Every inventory and financial transaction links back to a source document via:
- `sourceType`: Document type (GRN, SHIPMENT, ADJUSTMENT, etc.)
- `sourceId`: Document ID

### 4. Performance Optimization
- **Materialized View**: `erp_stock_balance_mv` provides pre-computed stock balances
- **Indexes**: Strategic indexes on multi-tenant queries (organizationId + filters)

---

## Schema Sections

## Master Data Models

### ErpItem
Pharmaceutical items with extended attributes.

**Key Features:**
- Generic and brand name tracking
- Dosage form, strength, pack size
- Storage conditions (room temp, refrigerated, frozen)
- Controlled substance classification
- Shelf life management
- Multiple barcode support (JSON array)

**Important Fields:**
- `isControlledSubstance`: Flag for regulatory tracking
- `scheduleClass`: DEA schedule (I-V) or local equivalent
- `shelfLifeDays`: Expected shelf life from manufacture
- `minShelfLifeDays`: Minimum acceptable on receipt

**Relations:**
- Links to lots, purchase orders, sales orders, inventory ledger

---

### ErpSupplier
Supplier master with approval workflow.

**Status Workflow:**
- `PENDING` → `APPROVED` → `SUSPENDED` (if needed)
- `REJECTED` for denied suppliers

**Important Fields:**
- `leadTimeDays`: Expected delivery time
- `paymentTermsDays`: Payment terms (e.g., Net 30)
- `contactInfo`: JSON object with contact details

---

### ErpWarehouse
Physical storage facilities.

**Features:**
- Multi-warehouse support
- Links to bin-level locations
- Active/inactive status

---

### ErpLocation
Bin-level locations within warehouses.

**Features:**
- Hierarchical: zone → aisle → bin
- Storage condition matching (must match item requirements)
- Restricted areas for controlled substances
- Capacity tracking

---

### ErpChartOfAccount
Chart of accounts for general ledger.

**Account Types:**
- ASSET
- LIABILITY
- EQUITY
- REVENUE
- EXPENSE

**Features:**
- Hierarchical structure (parent-child)
- Control account flags (AR, AP, Inventory)
- Active/inactive status

---

## Inventory Models

### ErpLot
Lot/batch tracking with expiry and QA status.

**Lot Status Workflow:**
```
QUARANTINE → RELEASED (via QA approval)
         ↓
    REJECTED / DAMAGED / EXPIRED / RECALLED / LOCKED
```

**Key Features:**
- Expiry date tracking (critical for pharma)
- Manufacture date
- QA certificate reference
- Approval tracking (who, when)

**Important:**
- All inventory transactions reference a specific lot
- FEFO allocation uses expiry date for picking strategy

---

### ErpInventoryLedger
**IMMUTABLE** append-only inventory transaction ledger.

**Transaction Types:**
- `RECEIPT`: GRN receipt
- `ISSUE`: Sale/shipment
- `TRANSFER`: Location/warehouse transfer
- `ADJUSTMENT`: Manual adjustment
- `RETURN`: Customer/supplier return
- `QUARANTINE`: Move to quarantine
- `RELEASE`: QA release from quarantine
- `DESTRUCTION`: Disposal/destruction
- `POS_SALE`: POS transaction

**Important Rules:**
1. **No updates or deletes** - enforced by database trigger
2. Use reversal entries for corrections
3. Every entry has `sourceType` and `sourceId` for traceability
4. `quantityDelta`: Positive = receipt, Negative = issue

**Columns:**
- `itemId`: For direct item queries (denormalized)
- `lotId`: Specific lot/batch
- `warehouseId`, `locationId`: Physical location
- `unitCost`, `totalValue`: Financial tracking
- `timestamp`: Transaction timestamp (may differ from createdAt)

---

### ErpStockBalance
Stock balance summary table (populated from materialized view).

**Materialized View: `erp_stock_balance_mv`**

```sql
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
```

**Refresh Strategy:**
- Call `refresh_stock_balance_mv()` after inventory posting
- Uses `REFRESH MATERIALIZED VIEW CONCURRENTLY` to avoid blocking
- Indexed for FEFO queries (lot expiry date sorting)

---

## Procurement Models

### ErpPurchaseOrder
Purchase orders with approval lifecycle.

**Status Workflow:**
```
DRAFT → SUBMITTED → APPROVED → PARTIAL → CLOSED
                              ↓
                         CANCELLED
```

**Features:**
- Multi-line support (ErpPurchaseOrderLine)
- Approval tracking
- Expected delivery date
- Total amount calculation

---

### ErpGRN (Goods Receipt Note)
Receiving documents for inventory receipt.

**Status:**
- `DRAFT`: Entry in progress
- `POSTED`: Inventory posted to ledger, immutable

**Process:**
1. Create GRN linked to PO
2. Add lines with lot info (lot number, expiry)
3. Assign to warehouse/location
4. Set status to QUARANTINE by default
5. Post GRN → creates inventory ledger entries + GL journal

**3-Way Matching:**
- PO → GRN → Supplier Bill (ErpSupplierBill or ErpAPInvoice)

---

### ErpPurchaseOrderLine
Line items for purchase orders.

**Tracking:**
- `quantity`: Ordered quantity
- `receivedQuantity`: Total received via GRNs
- `remainingQuantity`: Still outstanding

---

### ErpGRNLine
Receipt lines with lot capture.

**Important:**
- Each line creates a new lot or references existing lot
- Captures `expiryDate`, `manufactureDate` at receipt
- Initial status: `QUARANTINE` (requires QA release)
- Links to PO line for 3-way matching

---

## Sales & Distribution Models

### ErpSalesOrder
Sales orders with FEFO allocation.

**Status Workflow:**
```
DRAFT → CONFIRMED → ALLOCATED → SHIPPED → INVOICED → CLOSED
                   ↓
              CANCELLED
```

**Features:**
- Customer shelf-life requirements (`minShelfLifeDays`)
- Multi-line support
- Allocation tracking per line

---

### ErpSalesOrderLine
Line items for sales orders.

**Tracking:**
- `quantity`: Ordered quantity
- `allocatedQuantity`: Stock allocated (soft reservation)
- `shippedQuantity`: Actually shipped

---

### ErpAllocation
FEFO (First-Expire-First-Out) soft allocation.

**Purpose:**
- Reserve stock for specific sales order line
- Enable picking list generation
- Not hard commitment (can be reallocated)

**FEFO Logic:**
1. Find all RELEASED lots for item in warehouse
2. Filter by customer shelf-life requirement
3. Sort by expiry date ASC (earliest first)
4. Allocate across multiple lots if needed

---

### ErpShipment
Shipment documents with lot validation.

**Status:**
- `DRAFT`: Packing in progress
- `POSTED`: Inventory issued, AR invoice created, immutable

**Process:**
1. Create shipment for sales order
2. Add lines with specific lots (must match allocations)
3. Validate lot status (RELEASED) and shelf life
4. Post shipment → creates:
   - Inventory ledger entries (ISSUE)
   - GL journal (COGS entry)
   - AR invoice

---

### ErpReturn
Customer returns with QA disposition.

**Status Workflow:**
```
RECEIVED → INSPECTED → DISPOSED
```

**Process:**
1. Receive return (create ErpReturn + ErpReturnLine)
2. QA inspection
3. Disposition decision (ErpReturnDisposition):
   - `RESTOCK`: Return to inventory (RELEASED status)
   - `REJECT`: Dispose as waste
   - `DESTROY`: Destroy (controlled substances)
   - `VENDOR_RETURN`: Return to supplier

---

## Accounting Models

### ErpGLJournal
General ledger journals.

**Status:**
- `DRAFT`: Editable
- `POSTED`: **IMMUTABLE** (enforced by trigger)

**Validation:**
- Debits must equal credits (checked before posting)
- Minimum 2 lines required
- Enforced by `validate_balanced_journal()` trigger

**Automated Posting:**
- GRN posting creates journal via ErpPostingRule
- Shipment posting creates COGS journal
- Source document linkage via `sourceType` and `sourceId`

---

### ErpGLJournalLine
Journal line items.

**Important:**
- Linked to ErpChartOfAccount
- `debit` and `credit` columns (one must be 0)
- Cannot be deleted after journal is posted

---

### ErpPostingRule
Configuration for automated GL posting.

**Event Types:**
- `GRN`: Inventory receipt
- `SHIPMENT`: Cost of goods sold
- `ADJUSTMENT`: Inventory adjustment
- `RETURN`: Return handling
- `DESTRUCTION`: Disposal/destruction

**Account Mappings:**
- `inventoryAccountId`: Inventory asset account
- `grniAccountId`: GR/IR clearing account
- `cogsAccountId`: Cost of goods sold
- `salesAccountId`: Sales revenue
- `expenseAccountId`: Adjustment/disposal expense

**Example GRN Posting:**
```
Debit:  Inventory Asset        $10,000
Credit: GR/IR Clearing Account $10,000
```

**Example Shipment Posting:**
```
Debit:  Cost of Goods Sold     $8,000
Credit: Inventory Asset         $8,000
```

---

### ErpARInvoice / ErpAPInvoice
Accounts receivable and payable invoices.

**Status Workflow:**
```
OPEN → PARTIAL → PAID
     ↓        ↓
  OVERDUE  WRITTEN_OFF
```

**Features:**
- Payment tracking (`totalAmount`, `paidAmount`)
- Due date for aging reports
- Links to source shipment (AR) or GRN (AP)

---

### ErpPayment
Payment transactions.

**Features:**
- Links to AR invoice (customer payment) or AP invoice (supplier payment)
- Links to bank account for reconciliation
- Payment method tracking (CASH, CHECK, BANK_TRANSFER, etc.)

---

### ErpBankAccount
Bank account master.

**Features:**
- Links to GL account for reconciliation
- Current balance tracking
- Active/inactive status

---

## Approval Workflow Models

### ErpApprovalRequest
Maker-checker approval workflow.

**Approval Types:**
- `LOT_RELEASE`: QA release from quarantine
- `ADJUSTMENT`: Inventory adjustment
- `PAYMENT`: Payment approval
- `JOURNAL_POST`: GL journal posting
- `PURCHASE_ORDER`: PO approval
- `RETURN_DISPOSITION`: Return disposition

**Status:**
- `PENDING`: Awaiting approval
- `APPROVED`: Approved
- `REJECTED`: Rejected

**Features:**
- Configurable required approvers (JSON array)
- Rejection reason tracking
- Timestamp tracking (requested, approved/rejected)

---

## Point of Sale Models

### PosCashierShift
Cashier shift management.

**Status Workflow:**
```
OPEN → CLOSED → RECONCILED
```

**Features:**
- Opening/closing cash tracking
- Cash variance calculation
- Total sales and transaction count
- Links to warehouse for inventory source

---

### PosPrescription
Prescription management for controlled substances.

**Status:**
- `ACTIVE`: Can be filled
- `FILLED`: Prescription filled
- `EXPIRED`: Past expiry date
- `CANCELLED`: Cancelled by pharmacist

**Features:**
- Medication details (JSON array)
- Pharmacist approval tracking
- Doctor/prescriber information

---

### PosTransaction
Point of sale transactions.

**Status:**
- `COMPLETED`: Successful sale
- `VOIDED`: Cancelled (requires manager approval)

**Features:**
- Links to cashier shift
- Optional prescription link
- Payment method tracking
- Void tracking (who, when, why)
- Receipt printing status

**Inventory Impact:**
- Immediately creates inventory ledger entries (ISSUE)
- Updates shift totals

---

### PosTransactionLine
Transaction line items.

**Features:**
- Links to item and specific lot
- Captures expiry date at time of sale (for audit)
- Discount tracking per line

---

### PosSyncQueue
Offline sync queue for POS terminals.

**Purpose:**
- Enable offline POS operation
- Queue transactions for sync when connection available

**Status:**
- `PENDING`: Waiting to sync
- `SYNCED`: Successfully synced
- `FAILED`: Sync error (retry logic)

**Payload:**
- JSON payload with transaction data
- Entity type and operation (CREATE, UPDATE)

---

## Database Triggers

### 1. Immutability Triggers

#### `prevent_inventory_ledger_updates`
Prevents any UPDATE on `erp_inventory_ledger`.

**Function:** `reject_ledger_modification()`

```sql
CREATE TRIGGER prevent_inventory_ledger_updates
  BEFORE UPDATE ON "erp_inventory_ledger"
  FOR EACH ROW EXECUTE FUNCTION reject_ledger_modification();
```

**Correction Strategy:** Create reversal entry with opposite `quantityDelta`.

---

#### `prevent_inventory_ledger_deletes`
Prevents any DELETE on `erp_inventory_ledger`.

**Function:** `reject_ledger_modification()`

---

#### `prevent_posted_journal_updates`
Prevents UPDATE on `erp_gl_journals` when `status = 'POSTED'`.

**Function:** `reject_posted_journal_modification()`

**Allows:**
- Updates to DRAFT journals
- Posting (DRAFT → POSTED)

**Blocks:**
- Any modification to POSTED journals

---

#### `prevent_posted_journal_deletes`
Prevents DELETE on `erp_gl_journals` when `status = 'POSTED'`.

**Function:** `reject_posted_journal_modification()`

---

### 2. Validation Triggers

#### `validate_journal_balance`
Ensures debits equal credits before allowing `status = 'POSTED'`.

**Function:** `validate_balanced_journal()`

**Checks:**
1. SUM(debit) = SUM(credit)
2. At least 2 journal lines exist

**Trigger Timing:** `BEFORE UPDATE` when `NEW.status = 'POSTED'`

---

## Materialized View

### erp_stock_balance_mv

**Purpose:**
Pre-computed stock balances for fast FEFO allocation queries.

**Refresh Strategy:**
```sql
REFRESH MATERIALIZED VIEW CONCURRENTLY erp_stock_balance_mv;
```

**When to Refresh:**
- After GRN posting
- After shipment posting
- After inventory adjustments
- After POS transactions

**Helper Function:**
```sql
SELECT refresh_stock_balance_mv();
```

**Indexes:**
- Unique index on `(lotId, warehouseId, locationId, status)`
- Query indexes on `(organizationId, itemId, status)`
- Query indexes on `(warehouseId, status)` and `(lotId, status)`

---

## Multi-Tenant Query Patterns

### ✅ Correct: Always filter by organizationId

```typescript
// Get items for organization
const items = await prisma.erpItem.findMany({
  where: {
    organizationId: user.organizationId,
    status: 'ACTIVE',
  },
});

// Get stock balance
const stock = await prisma.$queryRaw`
  SELECT * FROM erp_stock_balance_mv
  WHERE "organizationId" = ${organizationId}
    AND "itemId" = ${itemId}
    AND status = 'RELEASED'
  ORDER BY quantity DESC
`;
```

### ❌ Incorrect: Missing tenant filter

```typescript
// WRONG: Cross-tenant query
const items = await prisma.erpItem.findMany({
  where: { status: 'ACTIVE' }, // Missing organizationId!
});
```

---

## FEFO Allocation Example

**Scenario:** Allocate 100 units of Item X with minimum 60 days shelf life.

**Query:**
```sql
SELECT 
  lot.id AS lot_id,
  lot."lotNumber",
  lot."expiryDate",
  SUM(sb.quantity) AS available_qty
FROM erp_stock_balance_mv sb
INNER JOIN erp_lots lot ON lot.id = sb."lotId"
WHERE sb."organizationId" = $1
  AND sb."itemId" = $2
  AND sb."warehouseId" = $3
  AND sb.status = 'RELEASED'
  AND lot."expiryDate" > NOW() + INTERVAL '60 days'
GROUP BY lot.id, lot."lotNumber", lot."expiryDate"
HAVING SUM(sb.quantity) > 0
ORDER BY lot."expiryDate" ASC -- FEFO: First-Expire-First-Out
FOR UPDATE; -- Lock rows during allocation
```

**Allocation Logic:**
1. Sort lots by expiry date (earliest first)
2. Allocate from first lot until exhausted
3. Move to next lot if more quantity needed
4. Continue until full quantity allocated or insufficient stock

---

## Performance Considerations

### 1. Indexes
All multi-tenant queries have composite indexes starting with `organizationId`:
- `(organizationId, status, ...)`
- `(organizationId, itemId, ...)`
- `(organizationId, createdAt, ...)`

### 2. Materialized View Refresh
- Use `CONCURRENTLY` to avoid blocking reads
- Schedule periodic refresh (e.g., every 5 minutes) OR
- Refresh after inventory posting transactions

### 3. Partition Strategy (Future)
Consider partitioning large tables by:
- `organizationId` (tenant-based partitioning)
- `timestamp` or `createdAt` (time-based partitioning for ledgers)

---

## Migration Status

✅ **Phase 1: Schema Design** - COMPLETE
- All 30+ tables created
- 21 enums defined
- Immutability triggers implemented
- Materialized view created
- Comprehensive indexes

⏳ **Phase 2: Service Layer** - PENDING
- ErpBaseService with transaction support
- InventoryLedgerService (append-only)
- FEFOAllocationService
- PostingService (automated GL)
- POSService (offline-first)

⏳ **Phase 3: API Routes** - PENDING

⏳ **Phase 4: UI Components** - PENDING

---

## Related Documentation

- [Implementation Plan](./PHARMA_ERP_POS_IMPLEMENTATION_PLAN.md)
- [Quick Start Guide](./PHARMA_ERP_QUICK_START.md)
- [Executive Summary](./PHARMA_ERP_EXECUTIVE_SUMMARY.md)
- [Software Requirements Specification](../Software-Requirements-Specification-Pharma-Inventory-and-Accounts-ERP.md)

---

## Maintenance

### Adding New Fields
When adding fields to existing ERP tables:
1. Update Prisma schema
2. Run `npx prisma migrate dev --name descriptive_name`
3. Update TypeScript types
4. Update service layer if needed
5. Update API routes and UI

### Modifying Enums
To add enum values:
1. Update Prisma schema
2. Migration will use `ALTER TYPE ... ADD VALUE`
3. No breaking changes for existing values

**Note:** PostgreSQL does not support removing enum values. Create new enum if needed.

### Refreshing Materialized View
Manual refresh:
```sql
REFRESH MATERIALIZED VIEW CONCURRENTLY erp_stock_balance_mv;
```

Or use helper:
```sql
SELECT refresh_stock_balance_mv();
```

---

## Support

For questions or issues with the ERP schema:
1. Check this documentation
2. Review [PHARMA_ERP_POS_IMPLEMENTATION_PLAN.md](./PHARMA_ERP_POS_IMPLEMENTATION_PLAN.md)
3. Check migration SQL: `prisma/migrations/20260110212732_add_pharma_erp_pos_schema/migration.sql`
4. Review Prisma schema: `prisma/schema.prisma` (starting line ~1270)

---

**Last Updated:** January 10, 2026  
**Schema Version:** 1.0  
**Status:** ✅ Production Ready (Phase 1 Complete)
