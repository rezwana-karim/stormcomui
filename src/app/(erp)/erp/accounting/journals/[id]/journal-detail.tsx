"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { ArrowLeft, FileCheck, XCircle } from "lucide-react";
import { toast } from "sonner";

interface JournalLine {
  id: string;
  accountId: string;
  account: {
    accountCode: string;
    accountName: string;
    accountType: string;
  };
  description: string | null;
  debit: number;
  credit: number;
}

interface Journal {
  id: string;
  journalNumber: string;
  journalDate: Date;
  description: string;
  status: string;
  postedAt: Date | null;
  postedBy: string | null;
  createdAt: Date;
  lines: JournalLine[];
}

interface JournalDetailProps {
  journal: Journal;
  hasPostPermission: boolean;
  hasVoidPermission: boolean;
}

export function JournalDetail({
  journal,
  hasPostPermission,
  hasVoidPermission,
}: JournalDetailProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPostDialog, setShowPostDialog] = useState(false);
  const [showVoidDialog, setShowVoidDialog] = useState(false);

  const totalDebit = journal.lines.reduce((sum, line) => sum + Number(line.debit), 0);
  const totalCredit = journal.lines.reduce((sum, line) => sum + Number(line.credit), 0);
  const isBalanced = totalDebit === totalCredit;

  const handlePost = async () => {
    setIsSubmitting(true);
    try {
      const response = await fetch(
        `/api/erp/accounting/journals/${journal.id}/post`,
        {
          method: "POST",
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to post journal");
      }

      toast.success("Success", {
        description: "Journal entry posted to general ledger",
      });

      router.refresh();
    } catch (error) {
      toast.error("Error", {
        description: error instanceof Error ? error.message : "An error occurred",
      });
    } finally {
      setIsSubmitting(false);
      setShowPostDialog(false);
    }
  };

  const handleVoid = async () => {
    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/erp/accounting/journals/${journal.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to void journal");
      }

      toast.success("Success", {
        description: "Journal entry voided",
      });

      router.push("/erp/accounting/journals");
      router.refresh();
    } catch (error) {
      toast.error("Error", {
        description: error instanceof Error ? error.message : "An error occurred",
      });
    } finally {
      setIsSubmitting(false);
      setShowVoidDialog(false);
    }
  };

  return (
    <>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h2 className="text-3xl font-bold tracking-tight">
              Journal Entry {journal.journalNumber}
            </h2>
            <p className="text-muted-foreground mt-1">
              {new Date(journal.journalDate).toLocaleDateString()}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge
            variant={journal.status === "POSTED" ? "default" : "secondary"}
            className="text-sm"
          >
            {journal.status}
          </Badge>

          {journal.status === "DRAFT" && hasPostPermission && (
            <Button
              onClick={() => setShowPostDialog(true)}
              disabled={!isBalanced || isSubmitting}
            >
              <FileCheck className="h-4 w-4 mr-2" />
              Post Entry
            </Button>
          )}

          {journal.status === "POSTED" && hasVoidPermission && (
            <Button
              variant="destructive"
              onClick={() => setShowVoidDialog(true)}
              disabled={isSubmitting}
            >
              <XCircle className="h-4 w-4 mr-2" />
              Void Entry
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Entry Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <span className="text-muted-foreground">Journal Number:</span>
              <span className="font-medium">{journal.journalNumber}</span>

              <span className="text-muted-foreground">Date:</span>
              <span className="font-medium">
                {new Date(journal.journalDate).toLocaleDateString()}
              </span>

              <span className="text-muted-foreground">Status:</span>
              <Badge variant={journal.status === "POSTED" ? "default" : "secondary"}>
                {journal.status}
              </Badge>

              <span className="text-muted-foreground">Created:</span>
              <span className="font-medium">
                {new Date(journal.createdAt).toLocaleString()}
              </span>

              {journal.postedAt && (
                <>
                  <span className="text-muted-foreground">Posted:</span>
                  <span className="font-medium">
                    {new Date(journal.postedAt).toLocaleString()}
                  </span>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Description</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">{journal.description}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Journal Lines</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg overflow-hidden">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left p-3 font-medium text-sm">Account</th>
                  <th className="text-left p-3 font-medium text-sm">Description</th>
                  <th className="text-right p-3 font-medium text-sm">Debit</th>
                  <th className="text-right p-3 font-medium text-sm">Credit</th>
                </tr>
              </thead>
              <tbody>
                {journal.lines.map((line) => (
                  <tr key={line.id} className="border-t">
                    <td className="p-3">
                      <div>
                        <div className="font-medium text-sm">
                          {line.account.accountCode}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {line.account.accountName}
                        </div>
                      </div>
                    </td>
                    <td className="p-3 text-sm text-muted-foreground">
                      {line.description || "-"}
                    </td>
                    <td className="p-3 text-right font-medium">
                      {line.debit > 0 ? `$${line.debit.toFixed(2)}` : "-"}
                    </td>
                    <td className="p-3 text-right font-medium">
                      {line.credit > 0 ? `$${line.credit.toFixed(2)}` : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-muted/50 border-t-2">
                <tr>
                  <td colSpan={2} className="p-3 text-right font-semibold">
                    Total:
                  </td>
                  <td className="p-3 text-right font-semibold text-base">
                    ${totalDebit.toFixed(2)}
                  </td>
                  <td className="p-3 text-right font-semibold text-base">
                    ${totalCredit.toFixed(2)}
                  </td>
                </tr>
                <tr>
                  <td colSpan={4} className="p-3 text-center">
                    <Badge
                      variant={isBalanced ? "default" : "destructive"}
                      className="text-sm"
                    >
                      {isBalanced
                        ? "✓ Entry is Balanced"
                        : "✗ Entry is Unbalanced"}
                    </Badge>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Post Confirmation Dialog */}
      <AlertDialog open={showPostDialog} onOpenChange={setShowPostDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Post Journal Entry?</AlertDialogTitle>
            <AlertDialogDescription>
              This will post the journal entry to the general ledger. Once posted, the
              entry cannot be modified, only voided with a reversal entry.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handlePost} disabled={isSubmitting}>
              Post Entry
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Void Confirmation Dialog */}
      <AlertDialog open={showVoidDialog} onOpenChange={setShowVoidDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Void Journal Entry?</AlertDialogTitle>
            <AlertDialogDescription>
              This will void the journal entry by creating a reversal entry. This action
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleVoid}
              disabled={isSubmitting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Void Entry
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
