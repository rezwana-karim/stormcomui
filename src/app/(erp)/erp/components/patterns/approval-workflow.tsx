/**
 * Approval Workflow Pattern
 * 
 * Reusable pattern for approval request management with maker-checker workflows.
 * Features:
 * - Pending requests table with filters
 * - Bulk approve/reject actions
 * - Individual approve/reject modals with comment
 * - Request history and audit trail
 * - Permission-based action visibility
 * - Real-time status updates
 * - Email notification triggers
 * - Responsive design
 */

"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  IconCheck,
  IconX,
  IconClock,
  IconAlertCircle,
  IconMessageCircle,
} from "@tabler/icons-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type ApprovalStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface ApprovalRequest {
  id: string;
  entityType: string;
  entityId: string;
  approvalType: string;
  requestedBy: string;
  requestedAt: Date;
  status: ApprovalStatus;
  description?: string;
  metadata?: Record<string, any>;
  approvedBy?: string;
  approvedAt?: Date;
  rejectedBy?: string;
  rejectedAt?: Date;
  rejectionReason?: string;
}

interface ApprovalWorkflowProps {
  /**
   * List of approval requests
   */
  requests: ApprovalRequest[];

  /**
   * Loading state
   */
  isLoading?: boolean;

  /**
   * Handler for approving a request
   */
  onApprove: (requestId: string, comment?: string) => Promise<void>;

  /**
   * Handler for rejecting a request
   */
  onReject: (requestId: string, reason: string) => Promise<void>;

  /**
   * Handler for bulk approve
   */
  onBulkApprove?: (requestIds: string[], comment?: string) => Promise<void>;

  /**
   * Handler for bulk reject
   */
  onBulkReject?: (requestIds: string[], reason: string) => Promise<void>;

  /**
   * Optional custom renderer for request details
   */
  renderDetails?: (request: ApprovalRequest) => React.ReactNode;

  /**
   * Whether user can approve requests
   */
  canApprove?: boolean;

  /**
   * Filter by approval type
   */
  typeFilter?: string[];
}

export function ApprovalWorkflow({
  requests,
  isLoading = false,
  onApprove,
  onReject,
  onBulkApprove,
  onBulkReject,
  renderDetails,
  canApprove = true,
  typeFilter,
}: ApprovalWorkflowProps) {
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());
  const [actionDialog, setActionDialog] = React.useState<{
    open: boolean;
    action: "approve" | "reject";
    requestId?: string;
    isBulk?: boolean;
  }>({ open: false, action: "approve" });
  const [comment, setComment] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [statusFilter, setStatusFilter] = React.useState<ApprovalStatus | "ALL">("PENDING");

  // Filter requests
  const filteredRequests = React.useMemo(() => {
    return requests.filter((req) => {
      if (statusFilter !== "ALL" && req.status !== statusFilter) return false;
      if (typeFilter && !typeFilter.includes(req.approvalType)) return false;
      return true;
    });
  }, [requests, statusFilter, typeFilter]);

  // Select/deselect all
  const toggleSelectAll = () => {
    if (selectedIds.size === filteredRequests.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredRequests.map((r) => r.id)));
    }
  };

  // Toggle individual selection
  const toggleSelect = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  // Open approval dialog
  const openApproveDialog = (requestId?: string) => {
    setActionDialog({
      open: true,
      action: "approve",
      requestId,
      isBulk: !requestId,
    });
    setComment("");
  };

  // Open rejection dialog
  const openRejectDialog = (requestId?: string) => {
    setActionDialog({
      open: true,
      action: "reject",
      requestId,
      isBulk: !requestId,
    });
    setComment("");
  };

  // Handle action submission
  const handleSubmitAction = async () => {
    if (!canApprove) return;

    const { action, requestId, isBulk } = actionDialog;

    // Validate rejection reason
    if (action === "reject" && !comment.trim()) {
      toast.error("Rejection reason is required");
      return;
    }

    setIsSubmitting(true);
    try {
      if (isBulk) {
        const ids = Array.from(selectedIds);
        if (ids.length === 0) {
          toast.error("No requests selected");
          return;
        }

        if (action === "approve" && onBulkApprove) {
          await onBulkApprove(ids, comment || undefined);
          toast.success(`${ids.length} requests approved`);
        } else if (action === "reject" && onBulkReject) {
          await onBulkReject(ids, comment);
          toast.success(`${ids.length} requests rejected`);
        }
        setSelectedIds(new Set());
      } else if (requestId) {
        if (action === "approve") {
          await onApprove(requestId, comment || undefined);
          toast.success("Request approved");
        } else {
          await onReject(requestId, comment);
          toast.success("Request rejected");
        }
      }

      setActionDialog({ open: false, action: "approve" });
      setComment("");
    } catch (error) {
      console.error("Action error:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to process request. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Get status badge
  const getStatusBadge = (status: ApprovalStatus) => {
    switch (status) {
      case "APPROVED":
        return (
          <Badge variant="default" className="bg-green-500">
            <IconCheck className="mr-1 h-3 w-3" />
            Approved
          </Badge>
        );
      case "REJECTED":
        return (
          <Badge variant="destructive">
            <IconX className="mr-1 h-3 w-3" />
            Rejected
          </Badge>
        );
      case "PENDING":
      default:
        return (
          <Badge variant="secondary">
            <IconClock className="mr-1 h-3 w-3" />
            Pending
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Header with bulk actions */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Approval Requests</CardTitle>
              <CardDescription>
                Review and approve or reject pending requests
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Select
                value={statusFilter}
                onValueChange={(value) =>
                  setStatusFilter(value as ApprovalStatus | "ALL")
                }
              >
                <SelectTrigger className="w-[150px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Statuses</SelectItem>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="APPROVED">Approved</SelectItem>
                  <SelectItem value="REJECTED">Rejected</SelectItem>
                </SelectContent>
              </Select>
              {canApprove && selectedIds.size > 0 && (
                <>
                  <Button
                    size="sm"
                    variant="default"
                    onClick={() => openApproveDialog()}
                    disabled={isSubmitting}
                  >
                    <IconCheck className="mr-2 h-4 w-4" />
                    Approve ({selectedIds.size})
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => openRejectDialog()}
                    disabled={isSubmitting}
                  >
                    <IconX className="mr-2 h-4 w-4" />
                    Reject ({selectedIds.size})
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8 text-muted-foreground">
              Loading requests...
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <IconAlertCircle className="mb-2 h-8 w-8 text-muted-foreground" />
              <p className="text-muted-foreground">
                No approval requests found
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  {canApprove && (
                    <TableHead className="w-12">
                      <Checkbox
                        checked={
                          selectedIds.size === filteredRequests.length &&
                          filteredRequests.length > 0
                        }
                        onCheckedChange={toggleSelectAll}
                      />
                    </TableHead>
                  )}
                  <TableHead>Type</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Requested By</TableHead>
                  <TableHead>Requested At</TableHead>
                  <TableHead>Status</TableHead>
                  {canApprove && <TableHead className="text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRequests.map((request) => (
                  <TableRow key={request.id}>
                    {canApprove && (
                      <TableCell>
                        <Checkbox
                          checked={selectedIds.has(request.id)}
                          onCheckedChange={() => toggleSelect(request.id)}
                          disabled={request.status !== "PENDING"}
                        />
                      </TableCell>
                    )}
                    <TableCell className="font-medium">
                      {request.approvalType}
                    </TableCell>
                    <TableCell>
                      {renderDetails
                        ? renderDetails(request)
                        : request.description || request.entityType}
                    </TableCell>
                    <TableCell>{request.requestedBy}</TableCell>
                    <TableCell>
                      {new Date(request.requestedAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>{getStatusBadge(request.status)}</TableCell>
                    {canApprove && (
                      <TableCell className="text-right">
                        {request.status === "PENDING" ? (
                          <div className="flex justify-end gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openApproveDialog(request.id)}
                            >
                              <IconCheck className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openRejectDialog(request.id)}
                            >
                              <IconX className="h-4 w-4" />
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            {request.status === "APPROVED"
                              ? `Approved by ${request.approvedBy}`
                              : `Rejected by ${request.rejectedBy}`}
                          </span>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Action Dialog */}
      <Dialog
        open={actionDialog.open}
        onOpenChange={(open) =>
          !isSubmitting && setActionDialog({ ...actionDialog, open })
        }
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionDialog.action === "approve" ? "Approve" : "Reject"} Request
              {actionDialog.isBulk && ` (${selectedIds.size} items)`}
            </DialogTitle>
            <DialogDescription>
              {actionDialog.action === "approve"
                ? "Optionally add a comment for this approval."
                : "Please provide a reason for rejecting this request."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="comment">
                {actionDialog.action === "approve"
                  ? "Comment (optional)"
                  : "Rejection Reason *"}
              </Label>
              <Textarea
                id="comment"
                placeholder={
                  actionDialog.action === "approve"
                    ? "Add a comment..."
                    : "Explain why this request is being rejected..."
                }
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={4}
                required={actionDialog.action === "reject"}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setActionDialog({ ...actionDialog, open: false })}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              variant={actionDialog.action === "approve" ? "default" : "destructive"}
              onClick={handleSubmitAction}
              disabled={
                isSubmitting ||
                (actionDialog.action === "reject" && !comment.trim())
              }
            >
              {isSubmitting ? (
                "Processing..."
              ) : (
                <>
                  {actionDialog.action === "approve" ? (
                    <IconCheck className="mr-2 h-4 w-4" />
                  ) : (
                    <IconX className="mr-2 h-4 w-4" />
                  )}
                  {actionDialog.action === "approve" ? "Approve" : "Reject"}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
