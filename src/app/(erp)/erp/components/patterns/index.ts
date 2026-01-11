/**
 * ERP UI Pattern Library
 * 
 * Reusable patterns for building consistent ERP interfaces.
 * 
 * Usage:
 * import { ListPage, DetailPage, ApprovalWorkflow } from "@/app/(erp)/erp/components/patterns";
 */

export { ListPage } from "./list-page";
export type { 
  ListPageProps,
  ListPageColumn,
  ListPageFilter,
  ListPageAction,
  ListPageBulkAction,
} from "./list-page";

export { DetailPage } from "./detail-page";
export type { DetailPageProps } from "./detail-page";

export { ApprovalWorkflow } from "./approval-workflow";
export type {
  ApprovalRequest,
  ApprovalStatus,
} from "./approval-workflow";

export { MasterDetail } from "./master-detail";
export type { TreeNode } from "./master-detail";

export {
  ErrorBoundary,
  SimpleError,
  useErrorBoundary,
} from "./error-boundary";
