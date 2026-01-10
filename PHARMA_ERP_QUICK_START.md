# Pharma ERP + POS - Quick Start Guide

## 📋 Overview

This guide provides a quick reference for implementing the Pharma ERP + POS system based on the Software Requirements Specification (SRS).

---

## 🎯 Key Features Summary

### ✅ Existing (Reusable)
- Multi-tenant architecture (Organizations, Stores)
- Authentication & RBAC (NextAuth, permissions)
- E-commerce platform (Products, Orders, Customers)
- Inventory adjustments with reason codes
- Audit logging framework

### 🚀 New (To Be Built)

#### ERP Modules
1. **Master Data**: Pharma items, Suppliers, Warehouses, Chart of Accounts
2. **Inventory**: Lot tracking, FEFO allocation, Quarantine/Release workflows
3. **Procurement**: PO → GRN → 3-way match → Supplier bills
4. **Sales**: SO → FEFO allocation → Shipment → AR invoicing
5. **Accounting**: GL, AP/AR, Bank reconciliation, Auto-posting
6. **Approvals**: Maker-checker workflows
7. **Reports**: Near-expiry, Batch trace, Financial statements

#### POS Module
1. **Transaction Processing**: Quick sale, barcode scanning, multiple payment methods
2. **Prescription Management**: Rx verification, pharmacist approval
3. **Shift Management**: Open/close shifts, cash reconciliation
4. **Offline Support**: Service workers, IndexedDB sync queue
5. **Receipt Printing**: ESC/POS protocol

---

## 📂 Project Structure (New)

```
src/
├── app/
│   ├── (erp)/erp/          # ERP route group (protected)
│   └── pos/                # POS module
├── lib/
│   ├── services/erp/       # ERP business logic
│   └── services/pos/       # POS services
└── components/erp/         # ERP UI components
```

---

## 🗄️ Database Schema (Key Tables)

### Master Data
- `ErpItem` - Pharma items with dosage, strength, storage conditions
- `ErpSupplier` - Vendor management
- `ErpWarehouse` + `ErpLocation` - Multi-warehouse with bin locations
- `ErpChartOfAccount` - GL accounts

### Inventory
- `ErpLot` - Lot/batch tracking with expiry dates
- `ErpInventoryLedger` - **Append-only** ledger (immutable)
- `ErpStockBalance` - Materialized view for performance

### Procurement
- `ErpPurchaseOrder` + `ErpPurchaseOrderLine`
- `ErpGRN` + `ErpGRNLine` - Goods receipt with lot capture
- `ErpSupplierBill` - Vendor invoices

### Sales
- `ErpSalesOrder` + `ErpSalesOrderLine`
- `ErpAllocation` - FEFO lot allocations
- `ErpShipment` + `ErpShipmentLine`
- `ErpReturn` + `ErpReturnDisposition`

### Accounting
- `ErpGLJournal` + `ErpGLJournalLine` - General ledger
- `ErpARInvoice` / `ErpAPInvoice` - Receivables/Payables
- `ErpPayment` - Payment tracking
- `ErpBankAccount` - Bank accounts

### POS
- `PosCashierShift` - Shift management
- `PosPrescription` - Prescription tracking
- `PosTransaction` + `PosTransactionLine` - Sales transactions
- `PosSyncQueue` - Offline sync queue

---

## 🔧 Core Services

### InventoryLedgerService
```typescript
// Append-only ledger entries
createLedgerEntry({ lotId, quantityDelta, sourceType, sourceId, ... })
reverseEntry(entryId, reason) // Creates opposing entry
getStockBalance({ itemId, lotId, warehouseId, status })
```

### FEFOAllocationService
```typescript
// Allocate stock by earliest expiry
allocateStock({ itemId, quantity, warehouseId, minShelfLifeDays })
// Returns: [{ lotId, quantity }, ...]
```

### PostingService
```typescript
// Atomic posting with inventory + GL
postGRN(grnId, userId) // Dr Inventory / Cr GRNI
postShipment(shipmentId, userId) // Dr COGS / Cr Inventory + create AR invoice
postAdjustment(adjustmentId, userId) // With maker-checker
```

### POSService
```typescript
// POS transaction processing
processSale({ shiftId, items, paymentMethod, ... })
voidTransaction(transactionId, userId, reason) // Manager approval
closeShift(shiftId, closingCash) // Cash reconciliation
```

---

## 🚀 Implementation Roadmap

### Phase 1: Database & Services (Weeks 1-4)
- [ ] Create Prisma schema with all ERP tables
- [ ] Write SQL migrations (constraints, triggers for immutability)
- [ ] Implement core services (Inventory, FEFO, Posting, POS)
- [ ] Unit tests (>80% coverage)

### Phase 2: ERP API (Weeks 5-7)
- [ ] Build API routes for all ERP modules
- [ ] Add middleware for permissions
- [ ] Integration tests

### Phase 3: ERP UI (Weeks 8-11)
- [ ] Create ERP route group and layout
- [ ] Build CRUD UIs for master data
- [ ] Implement workflow UIs (PO → GRN, SO → Shipment)
- [ ] Add reporting dashboards

### Phase 4: POS (Weeks 12-14)
- [ ] Build POS database schema
- [ ] Implement POS services and API
- [ ] Create POS UI (register, prescriptions, shifts)
- [ ] Add offline-first capability

### Phase 5: Testing (Weeks 15-17)
- [ ] E2E tests for critical workflows
- [ ] Performance testing (1M ledger entries)
- [ ] Security testing

### Phase 6: Deployment (Weeks 18-20)
- [ ] Staging deployment
- [ ] User training
- [ ] Production rollout
- [ ] Monitoring and support

---

## 🔐 Security & Compliance

### Security
- ✅ NextAuth with JWT sessions
- ✅ RBAC at API middleware level
- ✅ Zod validation on all inputs
- ✅ Prisma parameterized queries (SQL injection protection)
- ✅ Immutable audit logs with before/after values

### Pharma Compliance
- ✅ Lot traceability (forward/backward trace)
- ✅ Controlled substance tracking
- ✅ Prescription verification (pharmacist approval)
- ✅ Expiry enforcement at POS
- ✅ Quarantine control (prevent sale of non-released stock)
- ✅ Recall support (lot lockdown)

### Financial Controls
- ✅ Double-entry accounting (balanced journals)
- ✅ Maker-checker approvals
- ✅ Immutable ledgers (SQL triggers)
- ✅ Period close enforcement
- ✅ Bank reconciliation

---

## 📊 Key Reports

### Inventory Reports
1. **Near-Expiry Dashboard**: 30/60/90/180 days
2. **Quarantine Stock**: Items awaiting QA release
3. **Batch Trace**: Forward/backward traceability
4. **Inventory Valuation**: Total stock value by item/lot
5. **Stock On Hand**: Real-time balances by warehouse/location

### Financial Reports
1. **Trial Balance**: Account balances for period
2. **Profit & Loss**: Revenue vs expenses
3. **Balance Sheet**: Assets, liabilities, equity
4. **AP Aging**: Vendor payables by age buckets
5. **AR Aging**: Customer receivables by age buckets
6. **Inventory-to-GL Reconciliation**: Ledger vs GL account balances

### POS Reports
1. **Daily Sales Summary**: Transactions, revenue, payment methods
2. **Shift Report**: Cashier performance, cash variance
3. **Pharmacist Performance**: Prescriptions filled, approval time
4. **Top-Selling Products**: By quantity and revenue

---

## 🛠️ Technology Stack

### Frontend
- Next.js 16 (App Router, React Server Components)
- shadcn/ui (Radix UI primitives)
- TanStack Table (data tables)
- react-hook-form + zod (forms)
- Tailwind CSS v4

### Backend
- Node.js 20+
- Prisma 6.19 (ORM)
- PostgreSQL 15+ (database)
- NextAuth 4.24 (authentication)

### Infrastructure
- Vercel or Docker (hosting)
- S3-compatible storage (attachments)
- pg_cron or Node worker (background jobs)

---

## 📈 Performance Targets

- **Page Load**: < 2 seconds (95th percentile)
- **API Response**: < 500ms (95th percentile)
- **Stock Query**: < 2 seconds for 1M ledger entries
- **Uptime**: > 99.5%
- **Offline POS**: Sync within 30 seconds on reconnection

---

## 📞 Support & Training

### User Training
1. **Master Data Entry**: Items, suppliers, warehouses (2 hours)
2. **Procurement Workflow**: PO → GRN → Posting (3 hours)
3. **Sales Workflow**: SO → Allocation → Shipment (3 hours)
4. **POS Operation**: Register, prescriptions, shifts (4 hours)
5. **Accounting**: Journals, AP/AR, reconciliation (4 hours)

### Documentation
- User guides (PDF + video tutorials)
- API documentation (OpenAPI spec)
- Developer handbook
- Troubleshooting guides

---

## 🚨 Common Issues & Solutions

### Database
**Issue**: Slow stock queries  
**Solution**: Refresh materialized view, add indexes

### POS
**Issue**: Offline sync conflicts  
**Solution**: Last-write-wins with user notification

### Posting
**Issue**: Unbalanced journal entry  
**Solution**: SQL constraint will reject; fix posting rules

### Inventory
**Issue**: Negative stock balance  
**Solution**: Check inventory reservations, run reconciliation

---

## 📝 Next Steps

1. **Review SRS**: [Software-Requirements-Specification-Pharma-Inventory-and-Accounts-ERP.md](./Software-Requirements-Specification-Pharma-Inventory-and-Accounts-ERP.md)
2. **Review Cross-Validation**: [docs/ERP_SRS_CrossValidation.md](./docs/ERP_SRS_CrossValidation.md)
3. **Read Full Plan**: [PHARMA_ERP_POS_IMPLEMENTATION_PLAN.md](./PHARMA_ERP_POS_IMPLEMENTATION_PLAN.md)
4. **Set Up Environment**: Install dependencies, create `.env.local`
5. **Start Phase 1**: Database schema design

---

## 📚 Additional Resources

- **Next.js 16 Docs**: https://nextjs.org/docs
- **Prisma Docs**: https://www.prisma.io/docs
- **shadcn/ui**: https://ui.shadcn.com
- **PostgreSQL Docs**: https://www.postgresql.org/docs

---

**Version**: 1.0  
**Last Updated**: 2026-01-10  
**Status**: Ready for Development
