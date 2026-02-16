'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Loader2, XCircle } from 'lucide-react';
import { toast } from 'sonner';

interface CancelDialogProps {
  onCancelled?: () => void;
}

export function CancelSubscriptionDialog({ onCancelled }: CancelDialogProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [immediately, setImmediately] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleCancel = async () => {
    if (!reason.trim()) {
      toast.error('Please provide a reason for cancellation');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/subscriptions/cancel', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ immediately, reason }),
      });

      const result = await response.json();

      if (!response.ok) {
        toast.error(result.error ?? 'Failed to cancel subscription');
        return;
      }

      toast.success(result.message);
      setOpen(false);
      setReason('');
      onCancelled?.();
    } catch {
      toast.error('Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="destructive" size="sm">
          <XCircle className="mr-2 h-4 w-4" aria-hidden="true" />
          Cancel subscription
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel subscription</DialogTitle>
          <DialogDescription>
            Are you sure you want to cancel your subscription? You will lose access to premium
            features.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="cancel-reason">Reason for cancellation</Label>
            <textarea
              id="cancel-reason"
              className="flex min-h-20 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="Tell us why you're leaving..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              aria-required="true"
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              id="cancel-immediately"
              type="checkbox"
              className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
              checked={immediately}
              onChange={(e) => setImmediately(e.target.checked)}
            />
            <Label htmlFor="cancel-immediately" className="text-sm font-normal">
              Cancel immediately (instead of at end of billing period)
            </Label>
          </div>

          {immediately && (
            <div className="rounded-md bg-red-50 dark:bg-red-950/30 p-3 text-sm text-red-800 dark:text-red-200" role="alert">
              Cancelling immediately will revoke access to all premium features right away.
              This action cannot be undone.
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={submitting}>
            Keep subscription
          </Button>
          <Button variant="destructive" onClick={handleCancel} disabled={submitting}>
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
            {immediately ? 'Cancel now' : 'Cancel at period end'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
