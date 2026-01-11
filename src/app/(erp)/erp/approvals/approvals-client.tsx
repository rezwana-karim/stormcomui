/**
 * Approvals Client Component
 * 
 * Client-side approval workflow UI using the ApprovalWorkflow pattern
 */

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ApprovalWorkflow, ApprovalRequest } from "@/app/(erp)/erp/components/patterns";

interface ApprovalsClientProps {
  initialRequests: ApprovalRequest[];
  organizationId: string;
}

export function ApprovalsClient({
  initialRequests,
  organizationId,
}: ApprovalsClientProps) {
  const router = useRouter();
  const [requests, setRequests] = useState<ApprovalRequest[]>(initialRequests);
  const [isLoading, setIsLoading] = useState(false);

  const handleApprove = async (requestId: string, comment?: string) => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/erp/approvals", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "approve",
          requestId,
          comment,
          organizationId,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to approve request");
      }

      const result = await response.json();

      // Update local state
      setRequests((prev) =>
        prev.map((req) =>
          req.id === requestId
            ? { ...req, status: "APPROVED" as const, approvedAt: new Date() }
            : req
        )
      );

      toast.success(result.message || "Request approved successfully");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to approve request");
    } finally {
      setIsLoading(false);
    }
  };

  const handleReject = async (requestId: string, reason: string) => {
    if (!reason.trim()) {
      toast.error("Please provide a reason for rejection");
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/erp/approvals", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "reject",
          requestId,
          reason,
          organizationId,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to reject request");
      }

      const result = await response.json();

      // Update local state
      setRequests((prev) =>
        prev.map((req) =>
          req.id === requestId
            ? {
                ...req,
                status: "REJECTED" as const,
                rejectedAt: new Date(),
                rejectionReason: reason,
              }
            : req
        )
      );

      toast.success(result.message || "Request rejected successfully");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to reject request");
    } finally {
      setIsLoading(false);
    }
  };

  const handleBulkApprove = async (requestIds: string[], comment?: string) => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/erp/approvals", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "bulk_approve",
          requestIds,
          comment,
          organizationId,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to approve requests");
      }

      const result = await response.json();

      // Update local state
      setRequests((prev) =>
        prev.map((req) =>
          requestIds.includes(req.id)
            ? { ...req, status: "APPROVED" as const, approvedAt: new Date() }
            : req
        )
      );

      toast.success(result.message || `${requestIds.length} requests approved successfully`);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to approve requests");
    } finally {
      setIsLoading(false);
    }
  };

  const handleBulkReject = async (requestIds: string[], reason: string) => {
    if (!reason.trim()) {
      toast.error("Please provide a reason for rejection");
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/erp/approvals", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "bulk_reject",
          requestIds,
          reason,
          organizationId,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to reject requests");
      }

      const result = await response.json();

      // Update local state
      setRequests((prev) =>
        prev.map((req) =>
          requestIds.includes(req.id)
            ? {
                ...req,
                status: "REJECTED" as const,
                rejectedAt: new Date(),
                rejectionReason: reason,
              }
            : req
        )
      );

      toast.success(result.message || `${requestIds.length} requests rejected successfully`);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to reject requests");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ApprovalWorkflow
      requests={requests}
      isLoading={isLoading}
      onApprove={handleApprove}
      onReject={handleReject}
      onBulkApprove={handleBulkApprove}
      onBulkReject={handleBulkReject}
      canApprove={true}
      typeFilter={["LOT_RELEASE", "ADJUSTMENT", "JOURNAL_POST"]}
    />
  );
}
