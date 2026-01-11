# Phase 4: ERP & POS UI Implementation Plan

## Executive Summary

**Objective**: Implement 52 UI screens across 7 ERP modules + POS for StormCom pharma ERP system (Issue #140)

**Approach**: Concurrent API + UI development, module-by-module, with reusable patterns and comprehensive test data

**Duration**: 11 weeks across 4 phases (4a–4d)

**Critical Path**: Master Data → Procurement (PO→GRN→Post) = 10 days minimum viable workflow

## Current State

### ✅ Completed (Phases 1–3)
- 31 Prisma models with multi-tenancy, immutability, FEFO support
- 21 domain enums for entity statuses
- 21 ERP services (InventoryLedger, FEFO, Posting, Approval, etc.)
- 18 API endpoints with Zod validation, RBAC, error handling
- Database migrations with SQL triggers for ledger immutability
- Materialized view (`erp_stock_balance_mv`) for stock query performance

### ❌ Not Started (Phase 4)
- Zero ERP/POS UI pages
- No route group or layout structure
- No shadcn/ui components specific to workflows
- No pagination, filtering, or approval UIs
- 40+ missing API endpoints

## Implementation Decisions

1. **Concurrent API+UI**: Build endpoints and screens together for faster feedback
2. **Test Data Seeding**: Create comprehensive demo data for workflow showcasing
3. **Security Patterns**: Document RBAC, multi-tenancy, audit trail patterns upfront

## Module Build Matrix

| Module | Phase | Weeks | APIs | UI Screens | Effort | Dependencies |
|--------|-------|-------|------|-----------|--------|--------------|
| Master Data (Items, Suppliers, Warehouses, COA) | 4a | 1 | 12 | 10 | 4d | None |
| Procurement (PO, GRN, Supplier Bills) | 4b | 2–3 | 15 | 9 | 6d | Master Data |
| Sales (SO, Allocate, Shipment, Returns) | 4c | 4–5 | 13 | 10 | 6d | Master Data, Procurement |
| Inventory (Lots, Adjustments, Transfers, Quarantine) | 4c | 6–7 | 8 | 6 | 4d | Master Data, Procurement |
| Accounting (GL, AP, AR, Bank Reconciliation) | 4d | 8–9 | 12 | 8 | 5d | All above |
| Approvals Dashboard | 4d | 9 | 2 | 1 | 1d | All above |
| POS (Register, Prescriptions, Shifts, Transactions) | 4d | 10 | 10 | 5 | 4d | Inventory |
| Reports & Exports | 4d | 11 | 2 | 6 | 2d | All above |

**Total**: 74 API endpoints, 55 UI screens, 32 days effort (11 weeks with parallelization)

## Required UI Screens by Module (52 total)

### Master Data (10 screens)
1. Items: List, Create, Edit, Bulk actions
2. Suppliers: List, Create, Edit, Approval status
3. Warehouses: List, Create, Edit
4. Locations: Browser (tree view), Create, Edit
5. Chart of Accounts: Tree view, Create, Edit

### Inventory Management (12 screens)
6. Stock On Hand: Data table (filters), FEFO view, drill-down
7. Lot Management: Browser, Status changes, QA approval
8. Lot Traceability: Forward/Backward trace
9. Quarantine Queue: List, Approval form, Rejection reasons
10. Adjustments: Form, Approval workflow, History
11. Transfers: Create, Receive (in-transit tracking)

### Procurement (9 screens)
12. Purchase Orders: List, Create, Edit, Approval workflow
13. GRN: Create, Attachments (COA, packing slip), Post button
14. GRN Lines: Lot/expiry capture per line
15. Supplier Bills: Create, 3-way match view, Variance resolution

### Sales & Distribution (10 screens)
16. Sales Orders: Create, Approval workflow
17. Allocations: FEFO assignment table (SO → Lots)
18. Shipments: Create, Pick list, Post button
19. Returns: Create, QA disposition (restock/reject/destroy)

### Accounting (8 screens)
20. GL Journals: Manual entry, List, Posting period
21. AP: Invoice list, Aging, Payment form
22. AR: Invoice list, Aging, Receipt form
23. Bank Reconciliation: Statement import, Matching, Variance

### Approvals & Reports (3 screens)
24. Approval Dashboard: Pending requests by type
25. Dashboard: Near-expiry, Quarantine, Low stock, Pending approvals
26. Reports: Near-expiry, Quarantine, Batch trace, Financial (Trial Balance, P&L, Balance Sheet)

### POS Module (7 screens)
27. Register: Product search, Barcode scan, Cart, Payment, Receipt
28. Prescription Lookup: Search, Patient profile, Pharmacist approval
29. Prescription Management: Create, Verify, Drug interactions
30. Shift Management: Open, Close (cash reconciliation), Report
31. Transaction History: List, Void (manager), Reprint

## API Endpoints Summary

### 18 Implemented (Phase 3)
- Items (5): List, Create, Get, Update, Delete
- Procurement (7): POs (CRUD + approve), GRN (CRUD + post)
- Sales (2): SOs (CRUD), Allocate (FEFO)
- Inventory (2): Stock balance, Ledger history
- POS (4): Shifts (open/current/close), Sale transaction
- Reports (1): Near-expiry

### 56 Missing (Phase 4—to build)
#### Master Data APIs (12)
- Suppliers: CRUD (4)
- Warehouses: CRUD (4)
- Locations: CRUD + tree navigation (4)
- Chart of Accounts: CRUD + tree navigation (4)

#### Inventory APIs (9)
- Lots: List, Get, Update status, QA approve/reject (4)
- Adjustments: CRUD + approval workflow (3)
- Transfers: Create, Receive, List (3)

#### Procurement APIs (4)
- Supplier Bills: CRUD + 3-way match (4)

#### Sales APIs (6)
- Shipments: CRUD + post (4)
- Returns: CRUD + disposition (4)

#### Accounting APIs (12)
- GL Journals: CRUD + post (4)
- AP: Invoice list, Create payment, Aging report (3)
- AR: Invoice list, Create receipt, Aging report (3)
- Bank Reconciliation: List, Match transactions, Reconcile (3)

#### Approvals APIs (2)
- List pending requests (1)
- Approve/Reject action (1)

#### POS APIs (6)
- Prescriptions: CRUD + verify (4)
- Transactions: List, Void (2)
- Sync Queue: List, Retry (2)

## Database Schema for UI (Key Models)

**Master Data**: ErpItem, ErpSupplier, ErpWarehouse, ErpLocation, ErpChartOfAccount

**Inventory**: ErpLot (status: QUARANTINE→RELEASED→REJECTED/DAMAGED/EXPIRED), ErpInventoryLedger (append-only), ErpStockBalance (materialized view), ErpInventoryAdjustment

**Procurement**: ErpPurchaseOrder, ErpPurchaseOrderLine, ErpGRN, ErpGRNLine, ErpSupplierBill

**Sales**: ErpSalesOrder, ErpSalesOrderLine, ErpAllocation, ErpShipment, ErpShipmentLine, ErpReturn, ErpReturnDisposition

**Accounting**: ErpGLJournal, ErpGLJournalLine, ErpARInvoice, ErpAPInvoice, ErpPayment, ErpBankAccount

**Approvals**: ErpApprovalRequest (status: PENDING→APPROVED/REJECTED)

**POS**: PosCashierShift, PosPrescription, PosTransaction, PosTransactionLine, PosSyncQueue

## Critical Implementation Constraints

1. **Multi-Tenancy**: ALL queries must filter by `organizationId` AND (`userId` or context-specific scope)
2. **Immutability**: ErpInventoryLedger & ErpGLJournal are append-only (SQL triggers prevent updates/deletes)
3. **Atomicity**: GRN posting, Shipment posting, Adjustment posting use `Serializable` isolation level
4. **FEFO Compliance**: Sales/Shipments must allocate lots by earliest expiry date
5. **Approval Workflows**: Lot release, Adjustments >threshold, Journal postings require maker-checker
6. **Expiry Enforcement**: Cannot sell expired lots; block near-expiry per customer requirement
7. **RBAC**: All endpoints require permission checks (role-based access)
8. **Audit Trail**: Immutable logs with user, IP, before/after values (AuditLog framework exists)

## Existing UI/Component Inventory

### Available shadcn/ui Components (44+ primitives)
- Data: table, data-table, enhanced-data-table, pagination
- Forms: form, input, textarea, select, checkbox, radio-group, toggle
- Dialogs: dialog, alert-dialog, sheet, drawer
- Navigation: breadcrumb, navigation-menu, sidebar, tabs
- Display: card, badge, avatar, progress, chart, skeleton, scroll-area
- Feedback: alert, toast (via sonner), tooltip, hover-card, popover
- Layout: separator, aspect-ratio, carousel

### Components to Add (High Priority)
- **Combobox** (for item/supplier/customer lookups)
- **Command** (for global search + quick actions)
- **Resizable panels** (master-detail layouts)
- **Treeview** (for COA/warehouse hierarchy)
- Date range picker (for report filters)
- Multi-select component (batch actions)

### Current App Structure
- ERP API routes exist: `/api/erp/` with 12 endpoint files
- POS API routes exist: `/api/pos/` (shifts/, register/)
- NO ERP route group or pages (`src/app/(erp)/erp/` needs creation)
- Existing dashboard pattern reusable: SidebarProvider + AppSidebar + SiteHeader

## Recommended File Structure

```
src/app/
├── (erp)/erp/
│   ├── layout.tsx                 # ERP-specific layout (breadcrumbs, search)
│   ├── dashboard/page.tsx         # ERP dashboard
│   ├── components/
│   │   └── patterns/              # Reusable UI patterns
│   │       ├── list-page.tsx
│   │       ├── detail-page.tsx
│   │       ├── approval-workflow.tsx
│   │       ├── master-detail.tsx
│   │       └── error-boundary.tsx
│   ├── master-data/
│   │   ├── items/
│   │   │   ├── page.tsx           # List view
│   │   │   ├── [id]/page.tsx      # Detail/Edit view
│   │   │   └── new/page.tsx       # Create view
│   │   ├── suppliers/[...slug]/page.tsx
│   │   ├── warehouses/[...slug]/page.tsx
│   │   └── chart-of-accounts/[...slug]/page.tsx
│   ├── inventory/
│   │   ├── stock-on-hand/page.tsx
│   │   ├── lots/[...slug]/page.tsx
│   │   ├── quarantine/page.tsx
│   │   ├── adjustments/[...slug]/page.tsx
│   │   └── transfers/[...slug]/page.tsx
│   ├── procurement/
│   │   ├── purchase-orders/[...slug]/page.tsx
│   │   ├── grn/[...slug]/page.tsx
│   │   └── supplier-bills/[...slug]/page.tsx
│   ├── sales/
│   │   ├── sales-orders/[...slug]/page.tsx
│   │   ├── shipments/[...slug]/page.tsx
│   │   └── returns/[...slug]/page.tsx
│   ├── accounting/
│   │   ├── journals/[...slug]/page.tsx
│   │   ├── ap/[...slug]/page.tsx
│   │   ├── ar/[...slug]/page.tsx
│   │   └── bank/[...slug]/page.tsx
│   ├── approvals/page.tsx
│   └── reports/
│       ├── near-expiry/page.tsx
│       ├── quarantine/page.tsx
│       ├── financial/[...slug]/page.tsx
│       └── exports/page.tsx
├── pos/
│   ├── register/page.tsx
│   ├── prescriptions/[...slug]/page.tsx
│   ├── shifts/[...slug]/page.tsx
│   └── transactions/[...slug]/page.tsx
└── api/
    ├── erp/
    │   ├── master-data/
    │   │   ├── suppliers/route.ts
    │   │   ├── warehouses/route.ts
    │   │   ├── locations/route.ts
    │   │   └── chart-of-accounts/route.ts
    │   ├── inventory/
    │   │   ├── lots/route.ts
    │   │   ├── adjustments/route.ts
    │   │   └── transfers/route.ts
    │   ├── procurement/
    │   │   └── supplier-bills/route.ts
    │   ├── sales/
    │   │   ├── shipments/route.ts
    │   │   └── returns/route.ts
    │   ├── accounting/
    │   │   ├── journals/route.ts
    │   │   ├── ap/route.ts
    │   │   ├── ar/route.ts
    │   │   └── bank/route.ts
    │   └── approvals/route.ts
    └── pos/
        ├── prescriptions/route.ts
        └── transactions/route.ts
```

## 5 Reusable UI Patterns

### 1. List Page Pattern
- **Components**: Data table with filters, pagination, bulk actions, row actions
- **Features**: Search bar, column sorting, multi-select, export CSV
- **Security**: Role-based action visibility, multi-tenant filtering
- **Template**: `src/app/(erp)/components/patterns/list-page.tsx`

### 2. Detail/Edit Page Pattern
- **Components**: Form layout with validation, save/cancel flow
- **Features**: Field-level validation (Zod), dirty state tracking, discard changes warning
- **Security**: Permission checks (create/edit), audit logging on save
- **Template**: `src/app/(erp)/components/patterns/detail-page.tsx`

### 3. Approval Workflow Pattern
- **Components**: Pending requests table, approve/reject modals, reason text area
- **Features**: Bulk approve/reject, comment history, notification on action
- **Security**: Approver role check, maker-checker separation
- **Template**: `src/app/(erp)/components/patterns/approval-workflow.tsx`

### 4. Master-Detail Pattern
- **Components**: Tree navigation (left) + detail pane (right), resizable panels
- **Features**: Lazy loading, expand/collapse, breadcrumb trail
- **Security**: Node-level permissions, hide restricted branches
- **Template**: `src/app/(erp)/components/patterns/master-detail.tsx`

### 5. Error Handling Pattern
- **Components**: Error boundary, validation message display, permission denied page
- **Features**: Toast notifications, inline field errors, retry button
- **Security**: Sanitize error messages (no DB details), log to audit trail
- **Template**: `src/app/(erp)/components/patterns/error-boundary.tsx`

## Data Flow Examples

### Procurement Workflow (PO→GRN→Post)
```
API: POST /api/erp/procurement/purchase-orders
  ↓ (Service: PurchaseOrderService)
  ↓ (Database: ErpPurchaseOrder + ErpPurchaseOrderLine)
UI: /erp/procurement/purchase-orders/[id] (show created PO)
  ↓ (User clicks "Receive")
API: POST /api/erp/procurement/grn
  ↓ (Service: GRNService + InventoryLedgerService)
  ↓ (Database: ErpGRN + ErpGRNLine + ErpLot)
UI: /erp/procurement/grn/[id] (GRN form with lot capture)
  ↓ (User clicks "Post GRN")
API: POST /api/erp/procurement/grn/[id]/post
  ↓ (Service: PostingService, Serializable isolation)
  ↓ (Creates: ErpInventoryLedger + ErpGLJournal + updates ErpStockBalance)
UI: Show confirmation + GL journal preview
```

### POS Sale Workflow
```
UI: /pos/register (scan items → cart)
  ↓ (Client queries: /api/erp/inventory/stock)
API: GET /api/erp/inventory/stock?itemId=X&status=RELEASED
  ↓ (Service: InventoryLedgerService.getStockBalance from materialized view)
UI: Display available quantities by lot/expiry
  ↓ (User selects payment → click "Charge")
API: POST /api/pos/register/sale
  ↓ (Service: POSService.processSale, Serializable isolation)
  ↓ (Creates: PosTransaction + ErpInventoryLedger entries)
UI: Receipt preview + print button
```

## Seed Data Structure

**Script Location**: `scripts/seed-erp-demo.ts`

### Organizations (1)
- Demo Org: "Acme Pharma" (organizationId: fixed UUID for tests)

### Users (5 with roles)
1. **Operator**: Basic data entry (create PO, GRN, SO)
2. **Manager**: Can approve POs/SOs, view reports
3. **Approver**: Can approve lot releases, adjustments, journal posts
4. **Auditor**: Read-only access to all modules
5. **Admin**: Full access

### Master Data
- **Items** (10): 5 drugs (with schedules), 3 supplies, 2 equipment
- **Suppliers** (3): Local supplier, International supplier, Backup supplier
- **Warehouses** (2): Main warehouse, Backup warehouse
- **Locations** (6): 3 per warehouse (Receiving, Storage, Quarantine)
- **Chart of Accounts** (8): Revenue, COGS, Inventory Asset, AP, AR, Cash, Expenses

### Transactional Data (Demo Workflows)
- **POs** (3): 1 DRAFT, 1 APPROVED, 1 with GRN posted
- **GRNs** (2): 1 with lots in quarantine, 1 with lots released
- **SOs** (2): 1 DRAFT, 1 allocated and shipped
- **Lots** (15): 5 QUARANTINE, 8 RELEASED, 2 EXPIRED
- **GL Journals** (3): Opening balance, GRN posting, Shipment posting

## Security & RBAC Patterns Document

### Multi-Tenancy Filtering Rules
```typescript
// ✅ Correct: Filter by organizationId + userId/context
const items = await prisma.erpItem.findMany({
  where: {
    organizationId: session.user.organizationId,
    deletedAt: null
  }
});

// ❌ Incorrect: Missing organizationId filter
const items = await prisma.erpItem.findMany();
```

### RBAC Matrix

| Module | Create | Edit | Delete | Approve | View |
|--------|--------|------|--------|---------|------|
| Items | Manager+ | Manager+ | Admin | N/A | All |
| Suppliers | Manager+ | Manager+ | Admin | Manager+ | All |
| POs | Operator+ | Operator+ | Manager+ | Manager+ | All |
| GRN | Operator+ | Operator+ | Never | N/A | All |
| GRN Post | Manager+ | N/A | N/A | N/A | All |
| Lots | N/A | Manager+ | Never | Approver+ | All |
| Adjustments | Operator+ | Operator+ | Never | Approver+ | All |
| SOs | Operator+ | Operator+ | Manager+ | Manager+ | All |
| Shipments | Operator+ | Operator+ | Never | N/A | All |
| GL Journals | Manager+ | Manager+ | Never | Approver+ | All |
| Approvals | N/A | N/A | N/A | Approver+ | All |

**Role Hierarchy**: Operator < Manager < Approver < Auditor < Admin

### Audit Logging Requirements
- **What to log**: Entity name, action (CREATE/UPDATE/DELETE), before/after values, userId, IP, timestamp
- **Immutable models**: ErpInventoryLedger, ErpGLJournal, ErpAuditLog (SQL triggers enforce)
- **When to log**: On all write operations, approval actions, status changes
- **How to log**: Use `AuditLogService.log()` in all API endpoints

### Serializable Isolation Checkpoints
Use `Serializable` isolation level for:
- GRN posting (prevents concurrent lot creation conflicts)
- Shipment posting (prevents overselling)
- Adjustment posting (prevents double-posting)
- POS sale transaction (prevents negative stock)

```typescript
await prisma.$transaction(async (tx) => {
  // Critical operations
}, {
  isolationLevel: Prisma.TransactionIsolationLevel.Serializable
});
```

### API Middleware Checklist
1. **Authentication**: `getServerSession(authOptions)` in all API routes
2. **Multi-Tenancy**: Extract `organizationId` from session, add to all queries
3. **RBAC**: Check user role against RBAC matrix for action
4. **Validation**: Zod schema validation on request body
5. **Audit Logging**: Log action before returning response
6. **Error Handling**: Catch errors, sanitize messages, return appropriate HTTP codes

## Week-by-Week Roadmap

### Week 1: Master Data + Foundations (Phase 4a)
**Deliverables**:
- Create `src/app/(erp)/erp/` route group + layout
- Build 5 reusable UI pattern templates
- Add shadcn components: combobox, treeview, resizable panels
- Create seed data script (`scripts/seed-erp-demo.ts`)
- Document security patterns (`docs/pharma-erp/SECURITY_PATTERNS.md`)
- **Master Data APIs** (12 endpoints): Suppliers CRUD, Warehouses CRUD, Locations CRUD, COA CRUD
- **Master Data UIs** (10 screens): Items, Suppliers, Warehouses, Locations (tree), COA (tree)

**Acceptance**: Can create/edit items, suppliers, warehouses via UI; data persists with audit logs; role-based permissions enforced

---

### Weeks 2–3: Procurement (Phase 4b)
**Deliverables**:
- **Procurement APIs** (15 endpoints): PO approve endpoint (1), Supplier Bills CRUD + 3-way match (4)
- **Procurement UIs** (9 screens): PO list/detail/approval, GRN list/detail/post, Supplier Bill list/detail/match
- GRN lot capture form (per line: lot number, expiry, quantity)
- 3-way match view (PO vs GRN vs Bill, variance highlighting)
- Post GRN workflow: atomicity, ledger entry, GL journal creation

**Acceptance**: Can complete PO → GRN → Post → Supplier Bill workflow; lot created in QUARANTINE; ledger and journal entries created; audit logs captured

---

### Weeks 4–5: Sales & Distribution (Phase 4c)
**Deliverables**:
- **Sales APIs** (13 endpoints): SO approve (1), Shipments CRUD + post (4), Returns CRUD + disposition (4)
- **Sales UIs** (10 screens): SO list/detail/approval, FEFO allocation table, Shipment list/detail/post, Returns list/detail/disposition
- FEFO allocation algorithm UI (shows lot selection by earliest expiry)
- Return disposition workflow (QA approve: restock/reject/destroy)

**Acceptance**: Can create SO → allocate (FEFO) → ship → post; stock deducted from correct lots; expired lots blocked; returns processed with QA disposition

---

### Weeks 6–7: Inventory Management (Phase 4c cont.)
**Deliverables**:
- **Inventory APIs** (9 endpoints): Lots list/get/update status/approve-reject (4), Adjustments CRUD + approve (3), Transfers CRUD + receive (3)
- **Inventory UIs** (6 screens): Stock on hand (data table), Lot management (status changes), Quarantine queue (approval), Adjustments (form + approval), Transfers (create/receive)
- Lot traceability: Forward trace (shipments), Backward trace (source GRN)

**Acceptance**: Can view stock by item/lot/warehouse; move lots from QUARANTINE → RELEASED; create adjustments with approval workflow; transfer stock between warehouses

---

### Weeks 8–9: Accounting (Phase 4d)
**Deliverables**:
- **Accounting APIs** (12 endpoints): GL Journals CRUD + post (4), AP invoice list + payment + aging (3), AR invoice list + receipt + aging (3), Bank reconciliation CRUD + match (3)
- **Accounting UIs** (8 screens): GL journal entry/list/post, AP invoice list/payment/aging, AR invoice list/receipt/aging, Bank reconciliation

**Acceptance**: Can create manual GL journals, post them; create AP/AR payments/receipts; reconcile bank statements with variance tracking

---

### Week 9: Approvals Dashboard (Phase 4d cont.)
**Deliverables**:
- **Approvals APIs** (2 endpoints): List pending requests (1), Approve/Reject action (1)
- **Approvals UI** (1 screen): Dashboard showing pending requests grouped by type (LOT_RELEASE, ADJUSTMENT, JOURNAL_POST)
- Bulk approve/reject functionality
- Comment/reason modal for rejections

**Acceptance**: Approvers can see pending requests, approve/reject with comments; email notifications sent; maker-checker separation enforced

---

### Week 10: POS Module (Phase 4d cont.)
**Deliverables**:
- **POS APIs** (10 endpoints): Prescriptions CRUD + verify (4), Transactions list/void (2), Sync queue list/retry (2)
- **POS UIs** (5 screens): Register (product search, cart, payment, receipt), Prescription lookup/verify, Shift management (open/close), Transaction history (void/reprint)
- Barcode scanning integration
- Receipt printing (browser print API)
- Offline support prep (sync queue display)

**Acceptance**: Can search/scan products, add to cart, complete sale with payment, print receipt; pharmacist can verify prescriptions; manager can open/close shifts with cash reconciliation

---

### Week 11: Reports & Exports (Phase 4d cont.)
**Deliverables**:
- **Reports APIs** (2 endpoints): Quarantine report (1), Financial reports (Trial Balance, P&L, Balance Sheet) (1)
- **Reports UIs** (6 screens): Near-expiry report (exists), Quarantine report, Batch trace report, Trial Balance, P&L, Balance Sheet
- Export functionality (CSV, PDF)
- Dashboard widgets: Near-expiry count, Quarantine count, Low stock alerts, Pending approvals count, AR/AP balances

**Acceptance**: Can generate all reports with filters, export to CSV/PDF; dashboard shows real-time metrics; batch traceability shows full forward/backward trace

---

## Critical Path: Master Data → Procurement (10 Days)

**Why This Path?**:
- Demonstrates end-to-end workflow: API → UI → Database → Audit
- Covers critical constraints: multi-tenancy, RBAC, immutability, atomicity
- Delivers tangible business value (can receive inventory)
- Establishes patterns for remaining 40+ screens

**Minimal Viable Workflow**:
1. Create 2 items (drugs) via Master Data UI
2. Create 1 supplier via Master Data UI
3. Create 1 warehouse + 2 locations (Receiving, Storage) via Master Data UI
4. Create PO for 2 items via Procurement UI
5. Approve PO (Manager role)
6. Create GRN from PO, capture lot details (expiry, lot number)
7. Post GRN → verify lot created in QUARANTINE, ledger entry, GL journal
8. Approve lot release (Approver role) → lot moves to RELEASED
9. View stock on hand → see available quantities

**Success Criteria**:
- All operations complete without errors
- Multi-tenant filtering works (cannot see other org data)
- Role-based permissions enforced (Operator cannot approve)
- Audit logs captured for all actions
- Immutability enforced (cannot edit ledger entries)
- Data integrity maintained (stock balances match ledger)

---

## Next Steps

1. **Clarify remaining decisions**:
   - Seed data complexity: Include 2–3 completed workflows (PO→GRN→Post, SO→Allocate→Ship)?
   - UI pattern library location: `src/app/(erp)/components/patterns/` or `src/components/erp-patterns/`?
   - API completion dependency: Mock responses in UI tests if API slower, or block UI until API ready?

2. **Begin Phase 4a (Week 1)**:
   - Create route group structure
   - Build 5 reusable UI patterns
   - Document security patterns
   - Create seed data script
   - Implement Master Data APIs + UIs

3. **Set up validation & testing**:
   - Browser automation tests for critical paths
   - Accessibility audits (WCAG AA compliance)
   - Load testing (100+ concurrent users)
   - Multi-tenancy leak tests (cross-org data access attempts)

4. **Establish team workflow**:
   - API development → UI development → Integration testing (per module)
   - Daily standups to resolve blockers
   - Weekly demos to stakeholders
   - Continuous deployment to staging environment

---

## Open Questions

1. **Seed Data**: Should include pre-created workflows (PO→GRN→Post) or keep minimal for performance?
   - **Recommendation**: Include 2–3 completed workflows for easier demo/testing

2. **UI Pattern Library**: Where to store reusable components?
   - **Recommendation**: `src/app/(erp)/components/patterns/` for now; extract to shared if POS reuses

3. **API Completion**: Build all endpoints before UI or concurrent?
   - **Recommendation**: Concurrent per module (faster feedback, user confirmed this approach)

4. **Multi-Organization Testing**: Should seed data include 2+ orgs to test multi-tenancy?
   - **Recommendation**: Yes, create 2 demo orgs with separate data for leak testing

5. **Offline Support**: POS sync queue is listed, but offline-first implementation not detailed. Should Week 10 include service worker + IndexedDB setup?
   - **Recommendation**: Phase 4 prepares UI (sync queue display); actual offline sync deferred to Phase 5

6. **Accessibility**: Should all screens be WCAG AA compliant from start, or refine in later pass?
   - **Recommendation**: Build with accessibility from start (shadcn/ui provides good baseline)

---

## Success Metrics

- **Functional**: 52/52 screens implemented, all workflows operational
- **Quality**: Zero critical bugs, <5% P1 bugs at launch
- **Performance**: <2s page load, <500ms API response (P95)
- **Accessibility**: WCAG AA compliance (automated + manual audits)
- **Security**: Zero multi-tenancy leaks, all RBAC rules enforced
- **Audit**: 100% coverage for write operations (create/update/delete/approve)
- **Adoption**: 80%+ user acceptance rate in UAT

---

## References

- [Implementation Plan Section 4](https://github.com/CodeStorm-Hub/stormcomui/blob/copilot/implement-pharma-erp-pos-system/docs/pharma-erp/PHARMA_ERP_POS_IMPLEMENTATION_PLAN.md#4-ui-components--screens)
- [Quick Start Project Structure](https://github.com/CodeStorm-Hub/stormcomui/blob/copilot/implement-pharma-erp-pos-system/docs/pharma-erp/PHARMA_ERP_QUICK_START.md)
- [Database Schema](https://github.com/CodeStorm-Hub/stormcomui/blob/copilot/implement-pharma-erp-pos-system/docs/pharma-erp/DATABASE_SCHEMA.md)
- [Phase 3 API Implementation](https://github.com/CodeStorm-Hub/stormcomui/blob/copilot/implement-pharma-erp-pos-system/docs/pharma-erp/PHASE_3_API_IMPLEMENTATION.md)
- [GitHub Issue #140](https://github.com/CodeStorm-Hub/stormcomui/issues/140)
