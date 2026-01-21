"use client";

/**
 * Bulk Action Bar Component
 * 
 * A floating action bar that appears when items are selected in a table.
 * Provides bulk operations like delete, status change, export, etc.
 * 
 * @see COMPREHENSIVE_ENHANCEMENT_PLAN.md - Phase 3.2 Data Table Enhancements
 */

import * as React from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  IconCheck,
  IconChevronDown,
  IconLoader2,
  IconTrash,
  IconX,
  IconArchive,
  IconEye,
  IconFileExport,
} from "@tabler/icons-react";
import { toast } from "sonner";

// ============================================================================
// Types
// ============================================================================

export interface BulkAction {
  /** Unique action identifier */
  id: string;
  /** Display label */
  label: string;
  /** Optional icon */
  icon?: React.ReactNode;
  /** Variant for styling */
  variant?: "default" | "destructive" | "outline";
  /** Whether this action requires confirmation */
  requiresConfirmation?: boolean;
  /** Confirmation dialog title */
  confirmTitle?: string;
  /** Confirmation dialog description */
  confirmDescription?: string;
  /** Handler function - receives array of selected item IDs */
  handler: (selectedIds: string[]) => Promise<void>;
}

export interface BulkActionBarProps {
  /** Number of selected items */
  selectedCount: number;
  /** Total number of items */
  totalCount: number;
  /** Array of selected item IDs */
  selectedIds: string[];
  /** Available bulk actions */
  actions: BulkAction[];
  /** Callback to clear selection */
  onClearSelection: () => void;
  /** Callback when an action completes (for refetching data) */
  onActionComplete?: () => void;
  /** Custom className */
  className?: string;
  /** Position of the bar */
  position?: "top" | "bottom" | "floating";
}

// ============================================================================
// Default Actions
// ============================================================================

export function createDeleteAction(
  deleteHandler: (ids: string[]) => Promise<void>,
  itemName = "items"
): BulkAction {
  return {
    id: "delete",
    label: "Delete",
    icon: <IconTrash className="h-4 w-4" />,
    variant: "destructive",
    requiresConfirmation: true,
    confirmTitle: "Delete selected items?",
    confirmDescription: `This will permanently delete the selected ${itemName}. This action cannot be undone.`,
    handler: deleteHandler,
  };
}

export function createArchiveAction(
  archiveHandler: (ids: string[]) => Promise<void>
): BulkAction {
  return {
    id: "archive",
    label: "Archive",
    icon: <IconArchive className="h-4 w-4" />,
    variant: "outline",
    requiresConfirmation: true,
    confirmTitle: "Archive selected items?",
    confirmDescription: "The selected items will be archived and hidden from the main list.",
    handler: archiveHandler,
  };
}

export function createPublishAction(
  publishHandler: (ids: string[]) => Promise<void>
): BulkAction {
  return {
    id: "publish",
    label: "Publish",
    icon: <IconEye className="h-4 w-4" />,
    variant: "default",
    handler: publishHandler,
  };
}

export function createExportAction(
  exportHandler: (ids: string[]) => Promise<void>
): BulkAction {
  return {
    id: "export",
    label: "Export",
    icon: <IconFileExport className="h-4 w-4" />,
    variant: "outline",
    handler: exportHandler,
  };
}

// ============================================================================
// Bulk Action Bar Component
// ============================================================================

export function BulkActionBar({
  selectedCount,
  totalCount,
  selectedIds,
  actions,
  onClearSelection,
  onActionComplete,
  className,
  position = "floating",
}: BulkActionBarProps) {
  const [isProcessing, setIsProcessing] = React.useState(false);
  const [processingAction, setProcessingAction] = React.useState<string | null>(null);
  const [confirmAction, setConfirmAction] = React.useState<BulkAction | null>(null);

  // Don't render if nothing is selected
  if (selectedCount === 0) return null;

  const handleAction = async (action: BulkAction) => {
    if (action.requiresConfirmation) {
      setConfirmAction(action);
      return;
    }
    await executeAction(action);
  };

  const executeAction = async (action: BulkAction) => {
    setIsProcessing(true);
    setProcessingAction(action.id);

    try {
      await action.handler(selectedIds);
      toast.success(`${action.label} completed`, {
        description: `Successfully processed ${selectedCount} item${selectedCount > 1 ? "s" : ""}.`,
      });
      onClearSelection();
      onActionComplete?.();
    } catch (error) {
      toast.error(`${action.label} failed`, {
        description: error instanceof Error ? error.message : "An unexpected error occurred.",
      });
    } finally {
      setIsProcessing(false);
      setProcessingAction(null);
      setConfirmAction(null);
    }
  };

  const positionClasses = {
    top: "sticky top-0 z-20",
    bottom: "sticky bottom-0 z-20",
    floating: "fixed bottom-6 left-1/2 -translate-x-1/2 z-50",
  };

  // Split actions: primary (first 2) and secondary (rest)
  const primaryActions = actions.slice(0, 2);
  const secondaryActions = actions.slice(2);

  return (
    <>
      <div
        className={cn(
          "flex items-center gap-3 rounded-lg border bg-background p-3 shadow-lg",
          positionClasses[position],
          position === "floating" && "animate-in slide-in-from-bottom-4 duration-200",
          className
        )}
      >
        {/* Selection count */}
        <div className="flex items-center gap-2 px-2 text-sm">
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-medium">
            {selectedCount}
          </div>
          <span className="text-muted-foreground">
            of {totalCount} selected
          </span>
        </div>

        <div className="h-6 w-px bg-border" />

        {/* Primary actions */}
        <div className="flex items-center gap-2">
          {primaryActions.map((action) => (
            <Button
              key={action.id}
              variant={action.variant || "default"}
              size="sm"
              onClick={() => handleAction(action)}
              disabled={isProcessing}
            >
              {processingAction === action.id ? (
                <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                action.icon && <span className="mr-2">{action.icon}</span>
              )}
              {action.label}
            </Button>
          ))}

          {/* Secondary actions dropdown */}
          {secondaryActions.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" disabled={isProcessing}>
                  More
                  <IconChevronDown className="ml-2 h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {secondaryActions.map((action, index) => (
                  <React.Fragment key={action.id}>
                    {index > 0 && action.variant === "destructive" && <DropdownMenuSeparator />}
                    <DropdownMenuItem
                      onClick={() => handleAction(action)}
                      className={cn(
                        action.variant === "destructive" && "text-destructive focus:text-destructive"
                      )}
                    >
                      {action.icon && <span className="mr-2">{action.icon}</span>}
                      {action.label}
                    </DropdownMenuItem>
                  </React.Fragment>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        <div className="h-6 w-px bg-border" />

        {/* Clear selection */}
        <Button
          variant="ghost"
          size="sm"
          onClick={onClearSelection}
          disabled={isProcessing}
        >
          <IconX className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>

      {/* Confirmation Dialog */}
      <AlertDialog open={!!confirmAction} onOpenChange={() => setConfirmAction(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmAction?.confirmTitle || "Confirm action"}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmAction?.confirmDescription ||
                `Are you sure you want to ${confirmAction?.label.toLowerCase()} ${selectedCount} item${selectedCount > 1 ? "s" : ""}?`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isProcessing}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => confirmAction && executeAction(confirmAction)}
              disabled={isProcessing}
              className={cn(
                confirmAction?.variant === "destructive" &&
                  "bg-destructive text-destructive-foreground hover:bg-destructive/90"
              )}
            >
              {isProcessing ? (
                <>
                  <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <IconCheck className="mr-2 h-4 w-4" />
                  {confirmAction?.label}
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export default BulkActionBar;
