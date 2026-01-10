/**
 * ERP Services
 * Export all ERP service modules
 */

export { ErpBaseService } from './erp-base.service';
export type { TransactionOptions } from './erp-base.service';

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
