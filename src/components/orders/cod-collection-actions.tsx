/**
 * COD Collection Actions Component
 * 
 * Vendor dashboard component for managing COD order collection status
 * Allows vendors to mark orders as collected or failed
 */

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { CheckCircle2, XCircle, Banknote, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

export type CODCollectionStatus = 'PENDING' | 'COLLECTED' | 'FAILED';

interface CODCollectionActionsProps {
  orderId: string;
  orderNumber: string;
  amount: number;
  codFee: number;
  currentStatus: CODCollectionStatus;
  deliveryAttempts?: number;
  onStatusUpdate?: () => void;
}

export function CODCollectionActions({
  orderId,
  orderNumber,
  amount,
  codFee,
  currentStatus,
  deliveryAttempts = 0,
  onStatusUpdate,
}: CODCollectionActionsProps) {
  const [showDialog, setShowDialog] = useState(false);
  const [action, setAction] = useState<'COLLECTED' | 'FAILED' | null>(null);
  const [loading, setLoading] = useState(false);
  const [notes, setNotes] = useState('');

  const totalAmount = amount + codFee;

  const handleAction = async () => {
    if (!action) return;

    setLoading(true);

    try {
      const response = await fetch(`/api/orders/${orderId}/cod-status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: action,
          collectedAmount: action === 'COLLECTED' ? totalAmount : undefined,
          failureReason:
            action === 'FAILED' ? 'Customer refused to pay' : undefined,
          notes: notes || undefined,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update collection status');
      }

      const data = await response.json();
      void data; // Unused, but response is valid

      const title = action === 'COLLECTED' ? 'Cash Collected' : 'Delivery Failed';
      const description =
        action === 'COLLECTED'
          ? `Successfully recorded cash collection for order ${orderNumber}`
          : `Order ${orderNumber} marked as failed. Inventory has been restored.`;
      
      toast.success(title, { description });

      setShowDialog(false);
      setNotes('');
      onStatusUpdate?.();
    } catch (error) {
      console.error('COD status update error:', error);
      toast.error('Error', {
        description: error instanceof Error ? error.message : 'Failed to update collection status',
      });
    } finally {
      setLoading(false);
    }
  };

  // Render status badge for completed orders
  if (currentStatus === 'COLLECTED') {
    return (
      <div className="space-y-2">
        <Badge variant="default" className="gap-1 bg-green-600 hover:bg-green-700">
          <CheckCircle2 className="h-3 w-3" />
          Cash Collected
        </Badge>
        <p className="text-xs text-muted-foreground">
          Payment received: ৳{totalAmount.toFixed(2)}
        </p>
      </div>
    );
  }

  if (currentStatus === 'FAILED') {
    return (
      <div className="space-y-2">
        <Badge variant="destructive" className="gap-1">
          <XCircle className="h-3 w-3" />
          Delivery Failed
        </Badge>
        <p className="text-xs text-muted-foreground">
          Inventory has been restored
        </p>
      </div>
    );
  }

  // Render action buttons for pending orders
  return (
    <>
      <div className="space-y-3">
        {/* COD Order Alert */}
        <Alert className="border-amber-500 bg-amber-50 dark:bg-amber-950">
          <Banknote className="h-4 w-4 text-amber-600" />
          <AlertTitle className="text-amber-900 dark:text-amber-100">
            Cash on Delivery Order
          </AlertTitle>
          <AlertDescription className="text-amber-800 dark:text-amber-200 text-sm">
            Collect ৳{totalAmount.toFixed(2)} from customer upon delivery
            {codFee > 0 && (
              <span className="block mt-1">
                (Subtotal: ৳{amount.toFixed(2)} + COD Fee: ৳{codFee.toFixed(2)})
              </span>
            )}
          </AlertDescription>
        </Alert>

        {/* Delivery Attempts Warning */}
        {deliveryAttempts > 0 && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-sm">
              Delivery attempts: {deliveryAttempts}/3
              {deliveryAttempts >= 2 && (
                <span className="block mt-1 font-medium">
                  Warning: Final attempt - order will be canceled if failed
                </span>
              )}
            </AlertDescription>
          </Alert>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2">
          <Button
            variant="default"
            className="flex-1 bg-green-600 hover:bg-green-700"
            onClick={() => {
              setAction('COLLECTED');
              setShowDialog(true);
            }}
          >
            <CheckCircle2 className="mr-2 h-4 w-4" />
            Mark as Collected
          </Button>
          <Button
            variant="destructive"
            className="flex-1"
            onClick={() => {
              setAction('FAILED');
              setShowDialog(true);
            }}
          >
            <XCircle className="mr-2 h-4 w-4" />
            Delivery Failed
          </Button>
        </div>
      </div>

      {/* Confirmation Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {action === 'COLLECTED'
                ? 'Confirm Cash Collection'
                : 'Confirm Delivery Failure'}
            </DialogTitle>
            <DialogDescription>
              {action === 'COLLECTED' ? (
                <>
                  Confirm that you have collected{' '}
                  <strong className="text-foreground">
                    ৳{totalAmount.toFixed(2)}
                  </strong>{' '}
                  cash from the customer for order{' '}
                  <strong className="text-foreground">{orderNumber}</strong>.
                  <br />
                  <br />
                  This will mark the order as completed and the payment as
                  received.
                </>
              ) : (
                <>
                  Mark order{' '}
                  <strong className="text-foreground">{orderNumber}</strong> as
                  failed delivery.
                  <br />
                  <br />
                  <strong className="text-destructive">
                    Inventory will be restored automatically
                  </strong>{' '}
                  and the order will be canceled.
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          {/* Notes Textarea */}
          <div className="space-y-2">
            <Label htmlFor="notes">
              Notes {action === 'FAILED' && '(Reason for failure)'}
            </Label>
            <Textarea
              id="notes"
              placeholder={
                action === 'COLLECTED'
                  ? 'Optional notes about the collection...'
                  : 'Reason for delivery failure (e.g., customer not available, wrong address)...'
              }
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowDialog(false);
                setNotes('');
              }}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleAction}
              disabled={loading}
              variant={action === 'COLLECTED' ? 'default' : 'destructive'}
            >
              {loading ? (
                <>Processing...</>
              ) : (
                <>
                  {action === 'COLLECTED' ? (
                    <>
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                      Confirm Collection
                    </>
                  ) : (
                    <>
                      <XCircle className="mr-2 h-4 w-4" />
                      Confirm Failure
                    </>
                  )}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
