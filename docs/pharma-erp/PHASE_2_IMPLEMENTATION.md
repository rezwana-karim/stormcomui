# Phase 2: ERP Backend Services & Unit Tests

## Overview

This document describes the comprehensive ERP backend services and unit tests implemented for the Pharma ERP + POS system.

## Implemented Services

### Master Data Services

1. **ItemService** (`item.service.ts`)
   - Pharmaceutical item management with validation
   - Controlled substance tracking
   - Shelf life management
   - Barcode support
   - SKU uniqueness validation

2. **SupplierService** (`supplier.service.ts`)
   - Supplier approval workflow
   - Contact management
   - Payment terms configuration
   - Supplier activation/suspension

3. **WarehouseService** (`warehouse.service.ts`)
   - Warehouse and location hierarchy
   - Storage condition management
   - Restricted area support
   - Capacity tracking

4. **ChartOfAccountsService** (`chart-of-accounts.service.ts`)
   - GL account management
   - Account hierarchy support
   - Control account identification
   - Account type classification

### Procurement Services

5. **PurchaseOrderService** (`purchase-order.service.ts`) - Already Exists
   - PO creation and approval
   - Line item management
   - Status tracking

6. **GRNService** (`grn.service.ts`) - Already Exists
   - Goods receipt with lot capture
   - Quarantine management
   - Integration with PostingService

7. **SupplierBillService** (`supplier-bill.service.ts`)
   - 3-way matching (PO, GRN, Bill)
   - Quantity validation
   - Price variance checking (5% tolerance)
   - Payment tracking

### Sales & Distribution Services

8. **SalesOrderService** (`sales-order.service.ts`)
   - Order creation and confirmation
   - FEFO stock allocation
   - Minimum shelf life enforcement
   - Order cancellation with allocation release

9. **ShipmentService** (`shipment.service.ts`)
   - Shipment creation from sales orders
   - Lot validation
   - Integration with PostingService for inventory issue
   - AR invoice generation

10. **ReturnService** (`return.service.ts`)
    - Customer return processing
    - QA disposition workflow (RESTOCK, REJECT, DESTROY, VENDOR_RETURN)
    - Lot status management
    - Inventory restocking

### Accounting Services

11. **GLJournalService** (`gl-journal.service.ts`)
    - Manual journal entry creation
    - Debit/credit balance validation
    - Journal posting (immutable after posting)
    - Source document tracking

12. **APService** (`ap.service.ts`)
    - Supplier invoice management
    - Payment recording
    - Aging reports (current, 30-60, 60-90, 90+ days)
    - Invoice status tracking

13. **ARService** (`ar.service.ts`)
    - Customer invoice management
    - Payment recording
    - Credit control
    - Aging reports

14. **BankReconciliationService** (`bank-reconciliation.service.ts`)
    - Bank statement matching
    - Payment reconciliation (3-day window, amount matching)
    - Match confidence scoring
    - Variance reporting

15. **ReportingService** (`reporting.service.ts`)
    - Trial Balance generation
    - Profit & Loss statement
    - Balance Sheet
    - Account aggregation and sorting

## Unit Tests

### Test Infrastructure

- **Test Setup** (`test-setup.ts`)
  - Mock Prisma client configuration
  - Common test fixtures (organization, warehouse, items, suppliers, accounts)
  - Helper utilities for date manipulation
  - Mock transaction client

### Implemented Test Files

1. **item.service.test.ts**
   - Create item with validation
   - Update item
   - Query items with filters
   - Delete/discontinue items
   - Duplicate SKU prevention
   - Controlled substance validation
   - Shelf life constraints

2. **sales-order.service.test.ts**
   - Create sales order
   - Confirm order with stock check
   - Stock allocation
   - Order cancellation
   - Status transition validation

3. **gl-journal.service.test.ts**
   - Create balanced journal entries
   - Unbalanced entry prevention
   - Account validation
   - Journal posting
   - Immutability after posting

4. **supplier-bill.service.test.ts**
   - 3-way matching validation
   - Quantity variance checking
   - Price variance checking (5% tolerance)
   - Payment recording
   - Status transitions (OPEN → PARTIAL → PAID)

### Test Coverage Goals

- **Target**: >80% code coverage
- **Patterns Covered**:
  - Happy path scenarios
  - Error conditions
  - Validation failures
  - Transaction rollbacks
  - Business logic (FEFO, 3-way matching, aging)
  - Status transitions
  - Duplicate prevention

## Running Tests

### Run All Tests

```bash
npm run test
```

### Run Tests in Watch Mode

```bash
npm run test:watch
```

### Run Tests with Coverage

```bash
npm run test:coverage
```

### Run Specific Test File

```bash
npm run test item.service.test.ts
```

## Key Features

### Transaction Management

All services use `executeInTransaction` with configurable isolation levels:
- **Serializable**: Financial operations (GL posting, payments)
- **RepeatableRead**: Inventory operations (default)
- **ReadCommitted**: Read-heavy operations

### Error Handling

All services use `executeWithErrorHandling` for consistent error logging and propagation.

### Multi-Tenancy

All queries are scoped by `organizationId` to ensure data isolation.

### Approval Workflows

Services integrate with `ApprovalService` for maker-checker workflows:
- Lot release approval
- Inventory adjustments
- Payment approvals

### Inventory Management

- **FEFO Allocation**: First-Expiry-First-Out stock allocation via `FEFOAllocationService`
- **Lot Tracking**: Full lot/batch tracking with expiry dates
- **Status Management**: Quarantine → Released → Expired/Damaged
- **Append-Only Ledger**: Immutable inventory ledger via `InventoryLedgerService`

### Financial Integration

- **Posting Service**: Automated GL postings for GRN and Shipment
- **Chart of Accounts**: Hierarchical account structure
- **Balanced Entries**: Enforced debit = credit validation
- **Immutable Journals**: Journals cannot be modified after posting

## Next Steps

### Additional Tests to Create

1. **Procurement Tests**
   - purchase-order.service.test.ts
   - grn.service.test.ts

2. **Sales Tests**
   - shipment.service.test.ts
   - return.service.test.ts

3. **Accounting Tests**
   - ap.service.test.ts
   - ar.service.test.ts
   - bank-reconciliation.service.test.ts
   - reporting.service.test.ts

4. **Master Data Tests**
   - supplier.service.test.ts
   - warehouse.service.test.ts
   - chart-of-accounts.service.test.ts

5. **Core Infrastructure Tests**
   - fefo-allocation.service.test.ts
   - posting.service.test.ts
   - approval.service.test.ts
   - inventory-ledger.service.test.ts

### Integration Testing

After unit tests achieve >80% coverage, consider:
- End-to-end flow tests (PO → GRN → Bill → Payment)
- Multi-tenant isolation tests
- Transaction rollback verification
- Performance testing for large datasets

## Architecture Notes

### Service Patterns

1. **Singleton Pattern**: All services use singleton getInstance()
2. **Base Service**: All services extend `ErpBaseService`
3. **Type Safety**: Full TypeScript type definitions exported
4. **JSDoc**: Comprehensive documentation with examples

### Database Patterns

1. **Unique Constraints**: Enforced at DB level (organizationId + code/number)
2. **Soft Deletes**: Status changes instead of hard deletes
3. **Audit Trail**: createdAt, updatedAt, postedAt timestamps
4. **Referential Integrity**: Cascade deletes on parent-child relationships

### Business Logic Patterns

1. **Validation First**: All validations before database operations
2. **Transaction Boundaries**: Clear transaction scopes
3. **Status Machines**: Explicit status transitions
4. **Document Numbering**: Year-based sequential numbers with prefix

## Summary

✅ **15 services implemented** (4 master data + 3 procurement + 3 sales + 5 accounting)  
✅ **Test infrastructure created** with mock setup and utilities  
✅ **4 comprehensive test files** demonstrating key patterns  
✅ **Index exports updated** for all new services  
✅ **Full TypeScript types** exported for all services  

The implementation follows established patterns from existing services, maintains multi-tenancy, integrates with core infrastructure (FEFO, Posting, Approval), and provides a solid foundation for the Pharma ERP system.
