/**
 * Journal Entry Form Component
 * Client-side form for creating GL journal entries
 */

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { IconPlus, IconTrash, IconLoader2 } from "@tabler/icons-react";
import { toast } from "sonner";

interface Account {
  id: string;
  accountCode: string;
  accountName: string;
  accountType: string;
  parentId: string | null;
}

interface JournalLine {
  id: string;
  accountId: string;
  description: string;
  debit: number;
  credit: number;
}

interface JournalEntryFormProps {
  accounts: Account[];
  organizationId: string;
}

export function JournalEntryForm({ accounts, organizationId }: JournalEntryFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    journalDate: new Date().toISOString().split('T')[0],
    description: '',
    reference: '',
  });

  const [lines, setLines] = useState<JournalLine[]>([
    { id: '1', accountId: '', description: '', debit: 0, credit: 0 },
    { id: '2', accountId: '', description: '', debit: 0, credit: 0 },
  ]);

  // Calculate totals
  const totalDebit = lines.reduce((sum, line) => sum + Number(line.debit || 0), 0);
  const totalCredit = lines.reduce((sum, line) => sum + Number(line.credit || 0), 0);
  const isBalanced = totalDebit === totalCredit && totalDebit > 0;

  const addLine = () => {
    setLines([...lines, {
      id: String(Date.now()),
      accountId: '',
      description: '',
      debit: 0,
      credit: 0,
    }]);
  };

  const removeLine = (id: string) => {
    if (lines.length > 2) {
      setLines(lines.filter(line => line.id !== id));
    }
  };

  const updateLine = (id: string, field: keyof JournalLine, value: string | number) => {
    setLines(lines.map(line => {
      if (line.id === id) {
        // Enforce debit/credit mutual exclusivity
        if (field === 'debit' && Number(value) > 0) {
          return { ...line, debit: Number(value), credit: 0 };
        } else if (field === 'credit' && Number(value) > 0) {
          return { ...line, credit: Number(value), debit: 0 };
        }
        return { ...line, [field]: value };
      }
      return line;
    }));
  };

  const handleSubmit = async (status: 'DRAFT' | 'POSTED') => {
    if (!isBalanced) {
      toast.error("Unbalanced Entry", {
        description: "Total debits must equal total credits",
      });
      return;
    }

    // Validate all lines have accounts
    if (lines.some(line => !line.accountId || (!line.debit && !line.credit))) {
      toast.error("Invalid Lines", {
        description: "All lines must have an account and an amount",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('/api/erp/accounting/journals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          journalDate: formData.journalDate,
          description: formData.description,
          reference: formData.reference,
          lines: lines.map((line, index) => ({
            lineNumber: index + 1,
            accountId: line.accountId,
            description: line.description || formData.description,
            debit: line.debit || 0,
            credit: line.credit || 0,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create journal entry');
      }

      // If creating as posted, call post endpoint
      if (status === 'POSTED') {
        const postResponse = await fetch(`/api/erp/accounting/journals/${data.id}/post`, {
          method: 'POST',
        });

        if (!postResponse.ok) {
          throw new Error('Failed to post journal entry');
        }
      }

      toast.success("Success", {
        description: `Journal entry ${status === 'POSTED' ? 'created and posted' : 'saved as draft'}`,
      });

      router.push('/erp/accounting/journals');
      router.refresh();
    } catch (error) {
      toast.error("Error", {
        description: error instanceof Error ? error.message : 'An error occurred',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Journal Entry Details</CardTitle>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Header Fields */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="journalDate">Journal Date *</Label>
            <Input
              id="journalDate"
              type="date"
              value={formData.journalDate}
              onChange={(e) => setFormData({ ...formData, journalDate: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="reference">Reference</Label>
            <Input
              id="reference"
              value={formData.reference}
              onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
              placeholder="Optional reference number"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Description *</Label>
          <Textarea
            id="description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Describe the purpose of this journal entry"
            required
          />
        </div>

        {/* Journal Lines */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label className="text-base font-semibold">Journal Lines</Label>
            <Button type="button" variant="outline" size="sm" onClick={addLine}>
              <IconPlus className="h-4 w-4 mr-2" />
              Add Line
            </Button>
          </div>

          <div className="space-y-3">
            {lines.map((line, index) => (
              <Card key={line.id} className="p-4">
                <div className="grid gap-3 md:grid-cols-12">
                  <div className="md:col-span-1 flex items-center font-mono text-sm text-muted-foreground">
                    {index + 1}.
                  </div>

                  <div className="md:col-span-4 space-y-2">
                    <Label className="text-xs">Account *</Label>
                    <Select
                      value={line.accountId}
                      onValueChange={(value) => updateLine(line.id, 'accountId', value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select account" />
                      </SelectTrigger>
                      <SelectContent>
                        {accounts.map((account) => (
                          <SelectItem key={account.id} value={account.id}>
                            {account.accountCode} - {account.accountName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="md:col-span-3 space-y-2">
                    <Label className="text-xs">Description</Label>
                    <Input
                      value={line.description}
                      onChange={(e) => updateLine(line.id, 'description', e.target.value)}
                      placeholder="Line description"
                    />
                  </div>

                  <div className="md:col-span-2 space-y-2">
                    <Label className="text-xs">Debit</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={line.debit || ''}
                      onChange={(e) => updateLine(line.id, 'debit', e.target.value)}
                      placeholder="0.00"
                      className="text-right"
                    />
                  </div>

                  <div className="md:col-span-2 space-y-2">
                    <Label className="text-xs">Credit</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={line.credit || ''}
                      onChange={(e) => updateLine(line.id, 'credit', e.target.value)}
                      placeholder="0.00"
                      className="text-right"
                    />
                  </div>

                  {lines.length > 2 && (
                    <div className="md:col-span-1 flex items-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeLine(line.id)}
                      >
                        <IconTrash className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>

          {/* Totals */}
          <div className="flex justify-end">
            <div className="space-y-2 w-full md:w-1/2">
              <div className="flex justify-between items-center p-2 bg-muted rounded-md">
                <span className="font-medium">Total Debit:</span>
                <span className="font-mono">${totalDebit.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center p-2 bg-muted rounded-md">
                <span className="font-medium">Total Credit:</span>
                <span className="font-mono">${totalCredit.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-primary/10 rounded-md">
                <span className="font-semibold">Difference:</span>
                <div className="flex items-center gap-2">
                  <span className={`font-mono font-semibold ${isBalanced ? 'text-green-600' : 'text-destructive'}`}>
                    ${Math.abs(totalDebit - totalCredit).toFixed(2)}
                  </span>
                  {isBalanced ? (
                    <Badge variant="default">Balanced</Badge>
                  ) : (
                    <Badge variant="destructive">Unbalanced</Badge>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>

      <CardFooter className="flex justify-between">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
          disabled={isSubmitting}
        >
          Cancel
        </Button>

        <div className="flex gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => handleSubmit('DRAFT')}
            disabled={isSubmitting || !isBalanced}
          >
            {isSubmitting && <IconLoader2 className="h-4 w-4 mr-2 animate-spin" />}
            Save as Draft
          </Button>

          <Button
            type="button"
            onClick={() => handleSubmit('POSTED')}
            disabled={isSubmitting || !isBalanced}
          >
            {isSubmitting && <IconLoader2 className="h-4 w-4 mr-2 animate-spin" />}
            Post Journal
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
