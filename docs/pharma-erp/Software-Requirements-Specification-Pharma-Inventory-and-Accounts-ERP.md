# Software Requirements Specification (SRS) for a Pharma Inventory + Accounts ERP

---

# Software Requirements Specification (SRS)

## Pharma Inventory & Accounts ERP

Version: 1.0

Tech Stack: Next.js 16 (Full Stack), PostgreSQL

Document Status: Draft for implementation

---

## 1. Introduction

### 1.1 Purpose

This SRS defines functional and non-functional requirements for a web-based ERP system focused on pharmaceutical inventory management and accounting. The system supports traceability (lot/expiry), FEFO, quarantine/release workflows, controlled adjustments, and integrated accounting (GL/AP/AR/cash).

### 1.2 Scope

The system will provide:

* Inventory management with pharma controls (lot/expiry/FEFO, quarantine/release, batch traceability, returns disposition, recall support).
* Procurement and sales operations required to move inventory (PO → GRN, SO → Shipment).
* Accounts management integrated with inventory (auto postings, AP/AR, bank/cash, basic financial reports).
* Role-based access control, audit logs, approvals (maker-checker).
* Reporting, dashboards, exports.

Out of scope (unless added later):

* Full manufacturing (BOM, production orders)
* Advanced HR/payroll
* Full-featured WMS (wave optimization, RF gun workflows beyond basic scanning)
* Advanced IFRS revenue recognition
* Government-specific e-invoicing unless specified later

### 1.3 Definitions & Acronyms

* FEFO: First-Expire-First-Out
* GRN: Goods Receipt Note
* SO: Sales Order
* PO: Purchase Order
* AP: Accounts Payable
* AR: Accounts Receivable
* GL: General Ledger
* QC: Quality Control
* GDP: Good Distribution Practice (pharma distribution standard)

### 1.4 References

* Pharma GDP concepts for distribution controls (general guidance)
* Standard accounting module concepts (GL/AP/AR/Cash)
---

## 2. Overall Description

### 2.1 Product Perspective

A new web ERP system accessed via browser. The system maintains a transactional inventory ledger and accounting ledger, linked by document references.

### 2.2 User Classes

1. System Admin: configuration, user/role management, master data
2. Warehouse Operator: receive, pick/pack, transfers, counts
3. QA/QC Officer: quarantine/release/reject, inspection records, deviations notes
4. Sales User: create SO, pricing, allocations, returns initiation
5. Procurement User: create PO, vendor bills coordination
6. Finance User: AR/AP/GL postings, receipts, payments, reconciliation
7. Finance Manager / Auditor: approvals, period close, audit review, reporting
8. Management: dashboards, KPIs, exports

⠀
### 2.3 Operating Environment

* Web app: Next.js 16 (App Router)
* Backend: Next.js server components + server actions + API routes (as needed)
* Database: PostgreSQL (primary)
* Storage: object storage for attachments (S3-compatible) (required)
* Authentication: Email/password + optional SSO (future)
* Deployment: containerized or managed hosting (e.g., Vercel + managed Postgres)

### 2.4 Assumptions & Dependencies

* Users have stable internet access.
* Barcode scanning works via keyboard wedge scanners (no native mobile app required).
* Tax rules are configurable; jurisdiction-specific compliance may require additional work.
* The system is not claiming certification for any regulation; it supports best-practice controls (audit trails, approvals, traceability).
---

## 3. System Features and Functional Requirements

### 3.1 Authentication & Authorization

#### 3.1.1 Login & Session

* Users authenticate via email + password (MFA optional).
* Session timeout configurable (default 30 minutes idle).
* Password reset via email token.

FR-AUTH-001: The system shall authenticate users via email/password.

FR-AUTH-002: The system shall support password reset with time-limited tokens.

FR-AUTH-003: The system shall log login attempts (success/fail) with IP and timestamp.

#### 3.1.2 RBAC (Role-Based Access Control)

* Roles assigned to users (e.g., Warehouse, QA, Finance).
* Fine-grained permissions: view/create/update/approve/post/void/export.

FR-RBAC-001: The system shall enforce access control per role/permission on every route and API.

FR-RBAC-002: The system shall support maker-checker workflows for configured actions.

---

### 3.2 Master Data Management

#### 3.2.1 Items (Products/SKUs)

* SKU code, name, generic/brand, strength, dosage form, pack size, UoM, barcode.
* Storage condition (ambient/cold/frozen), controlled substance flag.
* Shelf-life constraints and minimum dispatch shelf-life rules by customer segment.

FR-MDM-ITEM-001: The system shall maintain item master with pharma attributes (dosage form, strength, pack size, storage condition).

FR-MDM-ITEM-002: The system shall support multiple barcodes per item and unit conversion.

#### 3.2.2 Business Partners

* Customers: credit terms, credit limits, min shelf-life acceptance policy.
* Suppliers: approval status, lead time, tax IDs.

FR-MDM-BP-001: The system shall store customer credit terms/limits and enforcement settings.

FR-MDM-BP-002: The system shall store supplier approval and lead times.

#### 3.2.3 Warehouses & Locations

* Warehouses, zones, bins; restricted locations (controlled substances cage).
* Location storage condition compatibility.

FR-MDM-WH-001: The system shall support multi-warehouse and bin-level locations.

FR-MDM-WH-002: The system shall prevent storing cold-chain items in non-compliant locations unless overridden with approval.

---

### 3.3 Inventory Management (Pharma Controls)

#### 3.3.1 Lot/Batch & Expiry Tracking

* Every receipt of regulated items requires lot + expiry.
* Optional serial tracking per item.

FR-INV-LOT-001: The system shall require lot number and expiry date on receipt for lot-tracked items.

FR-INV-LOT-002: The system shall maintain lot genealogy across receipts, transfers, shipments, returns, and adjustments.

#### 3.3.2 Inventory Ledger (Single Source of Truth)

* All stock changes recorded as immutable ledger entries:

  * receipt, issue, transfer, adjustment, return, quarantine/release, destruction.
* “Stock on hand” computed from ledger (with optional materialized summary tables).

FR-INV-LDG-001: The system shall write an inventory ledger entry for every stock movement.

FR-INV-LDG-002: The system shall prevent deletion of posted ledger entries; reversals must be done via reversing transactions.

#### 3.3.3 Stock Statuses: Quarantine/Released/Rejected

* Status at lot-location level:

  * QUARANTINE (not sellable),
  * RELEASED (sellable),
  * REJECTED (non-sellable),
  * DAMAGED/EXPIRED (non-sellable).
* QA approval required for status change.

FR-INV-STAT-001: The system shall maintain sellable vs non-sellable stock by status.

FR-INV-STAT-002: The system shall require QA approval to change lot status from quarantine to released/rejected.

#### 3.3.4 FEFO Allocation & Dispatch Shelf-life Rules

* Default allocation: FEFO by expiry (earliest expiry first) among RELEASED stock.
* Customer policy can require minimum remaining shelf life at dispatch.

FR-INV-FEFO-001: The system shall allocate stock using FEFO by default.

FR-INV-FEFO-002: The system shall block allocation/shipment if remaining shelf life violates customer rules unless overridden with approval.

#### 3.3.5 Counts & Adjustments

* Cycle counts and full physical counts.
* Variance must be approved; adjustment reason codes required.

FR-INV-CNT-001: The system shall support cycle counts by warehouse/zone/item category.

FR-INV-ADJ-001: The system shall require reason codes and approval for stock adjustments above configured thresholds.

#### 3.3.6 Transfers

* Inter-bin and inter-warehouse transfers with in-transit tracking.

FR-INV-TRN-001: The system shall support transfers creating “in-transit” state until receipt confirmation.

#### 3.3.7 Returns & Disposition

* Customer returns go to quarantine by default.
* QA disposition: restock to RELEASED, REJECT, or DESTROY.

FR-INV-RET-001: The system shall route returns into quarantine status pending QA disposition.

FR-INV-RET-002: The system shall record disposition outcomes and link them to inventory and accounting entries.

#### 3.3.8 Recall Support

* Identify customers/shipments affected by a lot.
* Lock remaining stock for a recalled lot.

FR-INV-RCL-001: The system shall generate forward trace reports for any lot showing all outbound shipments and customers.

FR-INV-RCL-002: The system shall support marking a lot as “recalled” and prevent further shipment.

---

### 3.4 Procurement (PO → GRN → AP)

#### 3.4.1 Purchase Orders

* Create/approve PO, partial receipts.

FR-PROC-PO-001: The system shall support PO lifecycle: Draft → Approved → Partially Received → Closed.

#### 3.4.2 Receiving (GRN)

* Capture lot/expiry, storage location, QC quarantine.
* Attach COA documents.

FR-PROC-GRN-001: The system shall create GRN lines per lot with expiry and quantity.

FR-PROC-GRN-002: The system shall store attachments per GRN or lot (COA, invoice scans).

#### 3.4.3 3-Way Match (Optional but recommended)

* Match PO, GRN, supplier bill before posting.

FR-PROC-3WM-001: The system shall support matching bill quantities/prices against PO and GRN and flag variances.

---

### 3.5 Sales & Distribution (SO → Shipment → AR)

#### 3.5.1 Sales Orders

* Pricing, discounts/schemes, reservation/allocation.

FR-SALES-SO-001: The system shall support SO lifecycle: Draft → Approved → Allocated → Shipped → Invoiced → Closed.

#### 3.5.2 Picking, Packing, Shipping

* Pick lists based on FEFO.
* Validate shipped lots vs allocated lots.
* Generate packing list and batch list.

FR-SALES-SHP-001: The system shall generate pick lists by FEFO and warehouse location.

FR-SALES-SHP-002: The system shall prevent shipping non-released stock.

#### 3.5.3 Customer Invoicing (AR)

* Invoice from shipment, tax calculation, credit notes.

FR-AR-INV-001: The system shall generate AR invoices from shipped documents with itemized taxes/discounts.

FR-AR-CN-001: The system shall support credit notes linked to returns or price adjustments.

---

### 3.6 Accounting & Finance

#### 3.6.1 Chart of Accounts & GL

* CoA, journals, posting periods, period close.

FR-GL-001: The system shall maintain a chart of accounts with account types and control flags.

FR-GL-002: The system shall support posting periods and prevent posting to closed periods.

#### 3.6.2 AP (Payables)

* Vendor bills, debit notes, payment runs, aging.

FR-AP-001: The system shall record vendor bills and apply them to GRNs/POs where applicable.

FR-AP-002: The system shall generate vendor aging reports and payment proposals.

#### 3.6.3 AR (Receivables)

* Customer invoices, receipts, credit control, aging.

FR-AR-001: The system shall track AR balances by customer and enforce credit holds based on configuration.

FR-AR-002: The system shall produce AR aging (30/60/90+) and customer statements.

#### 3.6.4 Cash & Bank

* Bank accounts, receipts, payments, reconciliation.

FR-CB-001: The system shall support bank reconciliation via statement import (CSV) and manual matching.

#### 3.6.5 Inventory ↔ Accounting Integration (Auto Posting)

Configurable posting rules:

* GRN: Dr Inventory / Cr GRNI (or AP Clearing)
* Vendor Bill: Dr GRNI / Cr AP
* Shipment/COGS: Dr COGS / Cr Inventory
* Adjustments: Dr/Cr Inventory / Expense accounts based on reason
* Destruction/Expiry: Dr Expiry Write-off / Cr Inventory

FR-INT-POST-001: The system shall create GL journal entries automatically for configured inventory events.

FR-INT-POST-002: The system shall link each journal entry to the source document for audit drill-down.

#### 3.6.6 Financial Reports

* Trial balance, General ledger, P&L, Balance Sheet, Cash flow (basic).
* Inventory valuation and reconciliation reports.

FR-REP-FIN-001: The system shall generate Trial Balance, P&L, and Balance Sheet for a selected period.

FR-REP-FIN-002: The system shall provide inventory-to-GL reconciliation reports.

---

### 3.7 Approvals, Audit Trail, and Compliance Controls

#### 3.7.1 Audit Trail

* Immutable audit events for create/update/approve/post/void.
* Capture who, when, what changed, from/to values.

FR-AUD-001: The system shall record an audit event for every material change and approval action.

#### 3.7.2 Maker-Checker

* Configurable approvals for:

  * Stock adjustments
  * Lot status changes (QA)
  * Payments
  * Posting GL journals
  * Master data edits (optional)

FR-APP-001: The system shall support maker-checker workflows with configurable thresholds.

---

### 3.8 Reporting & Dashboards

* Near-expiry dashboard by days remaining (30/60/90/180)
* Quarantine stock report
* Batch trace report (forward/backward)
* Slow/non-moving inventory
* AR/AP aging dashboards
* Export CSV/XLSX

FR-REP-001: The system shall support filters (date range, warehouse, item, lot, customer, supplier) and exports.

---

### 3.9 Attachments & Document Management

* Attach COA, invoices, QC reports to documents/lots.
* Virus scan optional (future).

FR-DOC-001: The system shall store and retrieve attachments with access control and audit logging.

---

## 4. External Interface Requirements

### 4.1 User Interface (Web)

Core pages:

* Login / Reset Password
* Dashboard
* Master Data: Items, Customers, Suppliers, Warehouses, Tax, CoA
* Inventory: Stock On Hand, Lot Browser, Quarantine, Transfers, Counts, Adjustments
* Procurement: PO, GRN, Vendor Bills
* Sales: SO, Pick/Pack/Ship, Invoices, Returns/Credit Notes
* Finance: GL Journals, AP/AR, Cash/Bank, Reconciliation, Period Close
* Reports: Financial + Inventory + Compliance
* Admin: Users/Roles/Permissions, Approval rules, Audit logs

UI-001: The UI shall provide drill-down navigation from summary → document → lot/journal entry.

### 4.2 API Interfaces (Internal)

* Prefer server actions for trusted operations.
* Use REST/JSON endpoints for integrations and scanning flows.

API-001: All API endpoints shall require auth and enforce RBAC.

### 4.3 Integration Interfaces (Optional / Future)

* Barcode label printing
* Accounting exports to external systems
* SMS/email notifications for near-expiry, approvals
---

## 5. Data Requirements (PostgreSQL)

### 5.1 Core Entities (High-Level)

Identity & Control

* users, roles, permissions, role_permissions, user_roles
* approval_requests, approval_steps, audit_logs

Master Data

* items, item_barcodes, uoms, item_uom_conversions
* customers, suppliers
* warehouses, locations

Inventory

* lots (lot_no, expiry_date, item_id, status)
* inventory_ledger (immutable movements)
* stock_balances (optional materialized summary per item/lot/location/status)

Procurement

* purchase_orders, purchase_order_lines
* grns, grn_lines
* supplier_bills, supplier_bill_lines

Sales

* sales_orders, sales_order_lines
* shipments, shipment_lines
* ar_invoices, ar_invoice_lines
* returns, return_lines, credit_notes

Finance

* gl_accounts, journals, journal_lines
* bank_accounts, payments, receipts, bank_reconciliations
* tax_codes, tax_rates

Documents

* attachments (metadata), attachment_links (polymorphic link to entity)

### 5.2 Key Data Rules

* Inventory ledger is append-only.
* Every ledger entry references a source document (PO/GRN/SO/Shipment/Adjustment/etc.).
* Lots require item_id, lot_no, expiry_date.
* Status controls sale eligibility (only RELEASED is sellable).
---

## 6. Non-Functional Requirements

### 6.1 Security

* TLS everywhere
* Password hashing (argon2/bcrypt)
* RBAC enforced server-side
* CSRF protection (where relevant)
* Input validation, output encoding
* Encryption at rest for sensitive fields (optional)
* Audit log retention policy configurable

NFR-SEC-001: The system shall enforce least-privilege access and log all privileged actions.

### 6.2 Performance

* Common pages load < 2s under normal load (target)
* Ledger queries optimized with indexes and summaries
* Pagination for all lists

NFR-PERF-001: Stock on hand query for a warehouse shall return within 2 seconds for up to 1M ledger rows (using summary/index strategy).

### 6.3 Availability & Reliability

* Daily automated backups (DB + attachments)
* Point-in-time recovery if managed Postgres supports it
* Graceful error handling

NFR-REL-001: RPO ≤ 24 hours; RTO ≤ 8 hours (adjustable by hosting plan).

### 6.4 Maintainability

* Modular domain structure
* Automated migrations (Prisma/Drizzle or SQL migrations)
* CI with tests and linting

### 6.5 Auditability

* Immutable audit logs for key actions
* Document + journal drilldown

NFR-AUD-001: Every posted financial entry shall be traceable to a source document and user action.

### 6.6 Usability

* Role-based navigation
* Global search for SKU/Lot/Document number
* Accessibility: WCAG 2.1 AA target (recommended)
---

## 7. System Architecture Requirements (Next.js 16 Full Stack)

### 7.1 Architectural Style

* Next.js 16 App Router
* Server components for data-heavy views
* Server actions for transactional operations (create PO, post GRN, ship, post journals)
* API routes for integrations and scanning endpoints
* Background jobs (separate worker) for:

  * nightly summaries
  * scheduled alerts (expiry)
  * report generation

### 7.2 Transaction & Consistency

* Use PostgreSQL transactions for:

  * posting GRN (lot creation + ledger entries + accounting postings)
  * shipping (allocation validation + ledger + AR/COGS postings)
  * adjustments (approval + ledger + GL)

ARCH-001: Posting operations shall be atomic: either all related inventory and accounting entries commit, or none do.

---

## 8. Validation Rules (Examples of Acceptance Logic)

### 8.1 FEFO

* System sorts eligible lots by earliest expiry.
* Exclude non-RELEASED statuses.
* Apply customer minimum shelf-life constraint.

### 8.2 Quarantine

* GRN stock enters QUARANTINE by default (configurable).
* QA must approve release before sale allocation.

### 8.3 Credit Hold

* If customer AR outstanding > credit limit or overdue beyond threshold → block SO approval/shipment (configurable override with approval).
---

## 9. Acceptance Criteria (High-Level)

### Inventory

* Can receive a PO into GRN with lot/expiry and quarantine status.
* QA can release a lot; released stock becomes sellable.
* FEFO allocation happens automatically; violating shelf-life rules blocks shipment.
* Full batch trace: given a lot, list all outbound shipments and customers.

### Accounting

* Posting GRN generates correct GL entry per configuration.
* Shipment generates COGS entry and reduces inventory valuation correctly.
* AR/AP aging and statements match posted documents.
* Period close prevents back-dated postings.

### Security/Audit

* Permission checks prevent unauthorized actions.
* Audit log shows who changed what with before/after values.
---

## 10. Traceability Matrix (Sample)

|  Requirement  |  Module  |  Test Case  |
|---|---|---|
|  FR-INV-FEFO-001  |  Inventory  |  TC-INV-ALLOCATION-01  |
|  FR-INV-STAT-002  |  QA  |  TC-QA-RELEASE-02  |
|  FR-INT-POST-001  |  Finance Integration  |  TC-FIN-POST-05  |
|  FR-AUD-001  |  Audit  |  TC-AUD-LOG-01  |
---

## 11. Appendices

### A. Suggested Minimum Reports

* Stock on hand (by item/lot/location/status)
* Expiry aging (30/60/90/180)
* Quarantine stock report
* Batch forward trace / backward trace
* Inventory valuation
* Inventory vs GL reconciliation
* AR aging, AP aging
* Trial balance, P&L, Balance sheet

### B. Suggested Configuration Parameters

* Default receiving status (Quarantine/Released)
* FEFO on/off, override roles
* Customer min shelf-life days
* Approval thresholds for adjustments/payments
* Posting rules mapping (inventory accounts, COGS accounts, write-off accounts)
---

If you want, I can also provide (in the same structure) a detailed database schema (DDL-level table fields + indexes) and a test plan with concrete test cases (TC-xxx) aligned to the requirements above.
