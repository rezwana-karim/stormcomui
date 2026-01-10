# Pharma ERP SRS Cross-Validation Report (StormCom)

Date: 2026-01-10
Repository: CodeStorm-Hub/stormcomui (branch: main)

## Overview

Goal: Cross-validate the "Software Requirements Specification (SRS) for a Pharma Inventory + Accounts ERP" against the current StormCom codebase across API, UI, and database; identify implemented vs missing features; and outline an implementation-ready plan with references.

Methodology:
- Prepared local environment and started Next.js dev server, then verified UI via browser automation and captured console messages.
- Scanned Prisma schema and API folders to assess domain coverage.
- Mapped each SRS requirement to current capabilities (Implemented / Partial / Missing).
- Compiled an implementation roadmap to add ERP modules alongside the existing SaaS.

## Environment & Runtime Verification

- .env.local present with required keys (NEXTAUTH_SECRET, NEXTAUTH_URL, RESEND_API_KEY, DATABASE_URL → PostgreSQL).
- npm install executed; Prisma Client generated successfully.
- Prisma migrate dev detected drift (applied migrations exist in DB but missing locally); not reset at this time.
- Dev server started (Next.js 16.1, Turbopack) and loaded landing page.
- Browser console messages captured:
  - Download React DevTools hint
  - HMR connected; Fast Refresh rebuilding
  - Vercel Analytics/Speed Insights debug mode messages

## Current Architecture Summary (from codebase)

- Next.js 16 App Router, React 19, TypeScript 5, shadcn/ui components.
- Multi-tenancy via Organization and Store models; proxy-based subdomain routing.
- Authentication: NextAuth (Email magic link + Credentials), JWT session enrichment with roles/permissions.
- RBAC: Centralized permission system and API middleware enforcing authentication, store access, and permissions.
- Prisma schema: E-commerce domain (Store, Product, Category, Brand, Orders, Customers, InventoryLog, InventoryReservation, Webhooks, Reviews). No pharma-specific models (lots/expiry, FEFO, quarantine), no procurement (PO/GRN), no finance (GL/AP/AR).

## SRS Crosswalk (Implemented / Partial / Missing)

### 3.1 Authentication & Authorization
- FR-AUTH-001 (Email/password auth): Implemented (NextAuth Credentials + Email).
- FR-AUTH-002 (Password reset tokens): Partial. VerificationToken exists; dedicated reset flow not found.
- FR-AUTH-003 (Login attempt logs with IP/timestamp): Missing.
- FR-RBAC-001 (Route/API access per role/permission): Implemented (API middleware + permissions.ts).
- FR-RBAC-002 (Maker-checker workflows): Missing.

### 3.2 Master Data Management
- FR-MDM-ITEM-001 (Pharma attributes on Items): Missing (Product lacks dosage, strength, storage_condition, shelf-life fields).
- FR-MDM-ITEM-002 (Multiple barcodes, unit conversions): Partial (Variants include SKU/barcode; no item_barcodes/uom conversions).
- FR-MDM-BP-001 (Customer credit terms/limits): Missing (customers table lacks credit policy fields).
- FR-MDM-BP-002 (Supplier approvals/lead times): Missing (supplier model absent).
- FR-MDM-WH-001 (Multi-warehouse/bin locations): Missing.
- FR-MDM-WH-002 (Storage condition compatibility): Missing.

### 3.3 Inventory Management (Pharma Controls)
- FR-INV-LOT-001/002 (Lot + expiry required, genealogy): Missing.
- FR-INV-LDG-001/002 (Immutable inventory ledger; reversals-only): Partial → InventoryLog exists (not append-only enforced, limited linkage); Missing ledger with source document references and immutability triggers.
- FR-INV-STAT-001/002 (Sellable vs non-sellable statuses; QA approval): Missing.
- FR-INV-FEFO-001/002 (FEFO allocation; shelf-life rules enforcement): Missing.
- FR-INV-CNT-001 (Cycle/full counts): Missing.
- FR-INV-ADJ-001 (Reason codes + approval thresholds): Partial (Reason codes exist); Missing maker-checker approvals.
- FR-INV-TRN-001 (Transfers with in-transit): Missing.
- FR-INV-RET-001/002 (Returns to quarantine; disposition outcomes linked to inventory/GL): Missing.
- FR-INV-RCL-001/002 (Recall support and lot lockdown): Missing.

### 3.4 Procurement (PO → GRN → AP)
- FR-PROC-PO-001 (PO lifecycle): Missing.
- FR-PROC-GRN-001/002 (GRN with lot capture + attachments): Missing.
- FR-PROC-3WM-001 (3-way match): Missing.

### 3.5 Sales & Distribution (SO → Shipment → AR)
- FR-SALES-SO-001 (SO lifecycle): Partial (orders exist but not SO lifecycle; lacks approvals/allocation stages).
- FR-SALES-SHP-001/002 (FEFO pick lists; prevent shipping non-released): Missing.
- FR-AR-INV-001/FR-AR-CN-001 (AR invoices/credit notes): Missing.

### 3.6 Accounting & Finance
- FR-GL-001/002 (Chart of Accounts; posting periods): Missing.
- FR-AP-001/002 (Vendor bills; aging): Missing.
- FR-AR-001/002 (Customer AR; aging): Missing.
- FR-CB-001 (Bank reconciliation): Missing.
- FR-INT-POST-001/002 (Auto GL posting for inventory events with document drill-down): Missing.
- FR-REP-FIN-001/002 (Financial reports; inventory-to-GL reconciliation): Missing.

### 3.7 Approvals, Audit Trail, Compliance
- FR-AUD-001 (Audit for create/update/approve/post/void with before/after): Partial (AuditLog exists; needs immutable events + before/after JSON and linkage).
- FR-APP-001 (Maker-checker): Missing.

### 3.8 Reporting & Dashboards
- FR-REP-001 (Filters + exports; pharma dashboards): Missing (e-commerce analytics only).

### 3.9 Attachments & Document Management
- FR-DOC-001 (Attachments with access control & audit): Missing (only product images JSON).

### Non-Functional & Architecture
- Transactions & consistency: Partial (InventoryService uses transactions); Full atomic posting across ERP events Missing.
- Performance (stock query ≤2s): Missing (requires stock_balances and indexes).
- Auditability: Partial (AuditLog present; needs expansion and immutability).

## What Exists and Can Be Reused

- AuthN/AuthZ foundation (NextAuth + Credentials + JWT enrichment).
- RBAC and API middleware for permission enforcement.
- Proxy-based multi-tenant routing (subdomain/custom domain).
- Inventory adjustments with reason codes and audit entries (extendable).
- AuditLog framework and Notification system (extendable for ERP approvals).

## Proposed ERP Implementation Roadmap (alongside existing SaaS)

Phased plan to minimize risk and preserve current features.

Phase 0: Foundations
- Create ERP route group: `src/app/(erp)/erp/*` protected via proxy matcher; reuse RBAC scopes.
- Add attachments infra: S3 client, presigned uploads; tables `attachments`, `attachment_links`.
- Seed initial GL accounts and posting rules per organization.

Phase 1: Database Schema (Prisma + SQL enforcement)
- Core tables:
  - Master data: `items` (pharma attributes), `item_barcodes`, `uoms`, `item_uom_conversions`, `suppliers`, `warehouses`, `locations`, `shelf_life_policies`.
  - Inventory: `lots` (lot_no, expiry, status), `inventory_ledger` (append-only with source refs), `stock_balances` (materialized summaries), `inventory_adjustments`, `inventory_transfers`, `cycle_counts`.
  - Procurement: `purchase_orders`, `purchase_order_lines`, `grns`, `grn_lines`.
  - Sales: `sales_orders`, `sales_order_lines`, `shipments`, `shipment_lines`, `returns`.
  - Finance: `gl_accounts`, `gl_journals`, `gl_journal_lines`, `gl_posting_rules`, `ap_invoices`, `ar_invoices`, `payments`, `receipts`, `bank_accounts`, `bank_reconciliations`, `tax_codes`, `tax_rates`.
  - Compliance: `approval_requests`, enhanced `audit_logs` (before/after).
- Enforcement via raw SQL migrations:
  - Immutable `inventory_ledger` and `gl_journal_lines` (reject UPDATE/DELETE).
  - Balanced journal check (sum debit = sum credit).
  - Useful CHECK constraints (non-negative quantities where applicable).

Phase 2: Services & Server Actions (Atomic Posting)
- Inventory service v2:
  - Lot status transitions: quarantine → released/rejected/damaged/expired (QA approval required).
  - FEFO allocation with min shelf-life policies; advisory locks or row locks for race-free allocation.
  - Transfers with in-transit tracking; cycle counts with approval thresholds.
- Posting services:
  - GRN posting (Dr Inventory / Cr GR/IR) per posting rules.
  - Shipment posting (Dr COGS / Cr Inventory) using FEFO lots.
  - Adjustments posting with maker-checker threshold approvals.
  - Returns → quarantine; disposition (write-off) posting.

Phase 3: UI Modules (shadcn/ui)
- Master Data: Items (pharma fields), Suppliers, Warehouses/Locations, Policies.
- Inventory: Lot Browser, Quarantine Queue, Transfers, Counts, Adjustments, Recall.
- Procurement: PO/GRN with lot capture and attachments; 3-way match (optional).
- Sales: SO lifecycle, Pick/Pack/Ship with FEFO; AR invoicing.
- Finance: GL/AP/AR/Cash & Bank; Posting Rules; Reconciliation.
- Reporting: Near-Expiry, Quarantine stock, Batch trace, Valuation, Inventory↔GL reconciliation; CSV/XLSX export.

Phase 4: Approvals & Auditability
- Maker-checker for adjustments, lot status changes, payments, journal postings.
- Immutable audit events for create/update/approve/post/void with before/after diffs.

Phase 5: Integrations & Jobs
- ASN, carrier labels, e-invoicing (API routes); background jobs for expiry transitions and alerts.

## Reference Implementation Patterns (condensed)

- Lot release (server action):
  - Validate QA approval → ledger: -qty from quarantine +qty to released; update lot status when quarantine qty hits 0; write audit.
- FEFO allocation:
  - Filter released lots by min days remaining; sort by expiry ASC; allocate across lots; protect with advisory locks.
- Inventory ledger (append-only):
  - Fields: qty_delta, unit_cost, source_type/source_id; enforce immutability via SQL triggers; corrections via reversing entries.
- Posting flows (GRN, Shipment/COGS, Adjustments, Returns/Disposition):
  - Use Prisma interactive transactions with `Serializable` isolation; GL journals via rules engine; link journals to source documents.
- Maker-checker:
  - Create `approval_request` for threshold-sensitive actions; only post upon approval; audit with before/after JSON.
- Reporting (SQL):
  - Batch trace forward/backward via ledger references; near-expiry via days remaining; reconciliation by comparing inventory valuation vs GL balances.

## UI Components to Add (shadcn/ui)

Recommended components (CLI):

```
npx shadcn@latest add @shadcn/table @shadcn/dialog @shadcn/form @shadcn/accordion @shadcn/tooltip @shadcn/toast @shadcn/select @shadcn/combobox @shadcn/data-table @shadcn/textarea @shadcn/sheet @shadcn/hover-card @shadcn/menubar @shadcn/popover @shadcn/scroll-area
```

These cover data-heavy CRUD, workflows, and approvals UX needed for ERP modules.

## Web Research & Official Docs (curated)

- Next.js 16 Server Actions: https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions
- Prisma transactions & raw SQL: https://www.prisma.io/docs/concepts/components/prisma-client/transactions
- PostgreSQL isolation levels: https://www.postgresql.org/docs/current/transaction-iso.html
- Double-entry bookkeeping overview: https://en.wikipedia.org/wiki/Double-entry_bookkeeping
- ERP patterns (references): Odoo Accounting docs; ERPNext Accounts (patterns).
- date-fns or Luxon for expiry calculations; TanStack Table for large data lists.

## Risks, Coexistence & Migration Strategy

- Coexistence: ERP modules under `/erp` route group; feature-flag per organization to avoid impacting current SaaS.
- Data alignment: For controlled pharma items, introduce lots; non-controlled can continue legacy flow.
- Multi-tenancy: Always filter by `organizationId` and `storeId` (or warehouse). Avoid cross-tenant indexes.
- Migrations: Phase-by-phase, reversible; seed GL and posting rules; backfill ledger from existing InventoryLogs with correlation IDs.
- Safety: Serializable transactions; immutable ledgers/journals; approvals required; comprehensive audit logs.

## Captured Runtime Artifacts

- Dev server: Ready at http://localhost:3000 (Turbopack). Title: "StormCom - Multi-Tenant SaaS Platform".
- Primary navigation includes Sign In and Get Started; landing hero present.
- Console messages show HMR and analytics debug; no runtime errors observed on landing.
- Prisma migrate dev: Drift detected vs DB (facebook_* tables and indexes); deferred reset.

## Next Actions (short list)

1) Scaffold `/src/app/(erp)/erp` route group and protect via proxy matcher.
2) Design Prisma schema additions and migration scripts (starting with lots, inventory_ledger, GL core, attachments).
3) Implement GRN receiving + posting server actions and UI.
4) Implement FEFO allocation service + shipment posting.
5) Implement maker-checker approvals and enhance AuditLog.
6) Add reporting endpoints and materialized views.

---

Prepared by: Agent cross-validation workflow using dev server, code scans, shadcn registry checks, sequential analysis, and supplementary research plan.
