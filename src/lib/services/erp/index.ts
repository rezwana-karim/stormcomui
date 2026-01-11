/**
 * ERP Services
 * Export all ERP service modules
 */

// Base Services
export { ErpBaseService } from './erp-base.service';
export type { TransactionOptions } from './erp-base.service';

// Core Infrastructure Services
export { InventoryLedgerService } from './inventory-ledger.service';
export type {
  CreateLedgerEntryParams,
  StockBalanceQuery,
  LedgerHistoryQuery,
} from './inventory-ledger.service';

export { FEFOAllocationService } from './fefo-allocation.service';
export type {
  AllocateStockParams,
  AllocationResult,
  CheckAvailabilityParams,
  AvailabilityResult,
  ValidateShelfLifeParams,
} from './fefo-allocation.service';

export { PostingService } from './posting.service';

export { ApprovalService } from './approval.service';
export type {
  CreateApprovalRequestParams,
  ApprovalActionParams,
  RejectRequestParams,
} from './approval.service';

// Master Data Services
export { ItemService } from './item.service';
export type {
  CreateItemParams,
  UpdateItemParams,
  QueryItemsParams,
} from './item.service';

export { SupplierService } from './supplier.service';
export type {
  CreateSupplierParams,
  UpdateSupplierParams,
  QuerySuppliersParams,
} from './supplier.service';

export { WarehouseService } from './warehouse.service';
export type {
  CreateWarehouseParams,
  CreateLocationParams,
} from './warehouse.service';

export { ChartOfAccountsService } from './chart-of-accounts.service';
export type {
  CreateAccountParams,
  UpdateAccountParams,
} from './chart-of-accounts.service';

// Procurement Services
export { PurchaseOrderService } from './purchase-order.service';
export type {
  CreatePurchaseOrderParams,
  UpdatePurchaseOrderParams,
  QueryPurchaseOrdersParams,
} from './purchase-order.service';

export { GRNService } from './grn.service';
export type {
  CreateGRNParams,
  QueryGRNsParams,
} from './grn.service';

export { SupplierBillService } from './supplier-bill.service';
export type {
  CreateSupplierBillParams,
} from './supplier-bill.service';

// Sales & Distribution Services
export { SalesOrderService } from './sales-order.service';
export type {
  CreateSalesOrderParams,
} from './sales-order.service';

export { ShipmentService } from './shipment.service';
export type {
  CreateShipmentParams,
} from './shipment.service';

export { ReturnService } from './return.service';
export type {
  CreateReturnParams,
  CreateDispositionParams,
} from './return.service';

// Accounting Services
export { GLJournalService } from './gl-journal.service';
export type {
  CreateJournalParams,
} from './gl-journal.service';

export { APService } from './ap.service';
export type {
  CreateAPInvoiceParams,
  AgingReport as APAgingReport,
} from './ap.service';

export { ARService } from './ar.service';
export type {
  CreateARInvoiceParams,
  AgingReport as ARAgingReport,
} from './ar.service';

export { BankReconciliationService } from './bank-reconciliation.service';
export type {
  BankTransaction,
  ReconciliationResult,
} from './bank-reconciliation.service';

export { ReportingService } from './reporting.service';
export type {
  TrialBalance,
  ProfitAndLoss,
  BalanceSheet,
} from './reporting.service';
