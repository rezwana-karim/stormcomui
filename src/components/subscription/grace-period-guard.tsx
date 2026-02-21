'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, CreditCard, Clock } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface GracePeriodStatus {
  isInGracePeriod: boolean;
  graceEndsAt: string | null;
  remainingDays: number;
  currentPlanName: string | null;
  failedPaymentCount: number;
}

export function GracePeriodGuard({ storeId }: { storeId: string | null }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [gracePeriodStatus, setGracePeriodStatus] = useState<GracePeriodStatus | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    if (status === 'authenticated' && storeId) {
      checkGracePeriodStatus();
    }
  }, [status, storeId]);

  useEffect(() => {
    // Show modal on login if in grace period and not dismissed
    if (gracePeriodStatus?.isInGracePeriod && !isDismissed) {
      setShowModal(true);
    }
  }, [gracePeriodStatus, isDismissed]);

  async function checkGracePeriodStatus() {
    try {
      const response = await fetch(`/api/subscription/grace-period-status?storeId=${storeId}`, {
        credentials: 'include',
      });
      if (response.ok) {
        const data = await response.json();
        setGracePeriodStatus(data);
      }
    } catch (error) {
      console.error('Failed to check grace period status:', error);
    }
  }

  function handleDismiss() {
    setShowModal(false);
    setIsDismissed(true);
    // Store dismissal in session storage (resets on page reload)
    sessionStorage.setItem(`grace-dismissed-${storeId}`, 'true');
  }

  function handleGoToBilling() {
    setShowModal(false);
    router.push('/settings/billing');
  }

  // Don't show modal if not in grace period
  if (!gracePeriodStatus?.isInGracePeriod) {
    return null;
  }

  return (
    <Dialog open={showModal} onOpenChange={setShowModal}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-full bg-amber-100 dark:bg-amber-900">
              <AlertCircle className="h-6 w-6 text-amber-600 dark:text-amber-400" />
            </div>
            <DialogTitle className="text-xl">Payment Required</DialogTitle>
          </div>
          <DialogDescription className="text-base">
            Your subscription payment failed. Update your payment method to avoid service interruption.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 my-4">
          <Alert variant="default" className="border-amber-200 bg-amber-50 dark:bg-amber-950 dark:border-amber-800">
            <Clock className="h-4 w-4 text-amber-600" />
            <AlertTitle className="text-amber-900 dark:text-amber-100">
              Grace Period Active
            </AlertTitle>
            <AlertDescription className="text-amber-800 dark:text-amber-200">
              You have <strong>{gracePeriodStatus.remainingDays} day{gracePeriodStatus.remainingDays !== 1 ? 's' : ''}</strong> remaining 
              before your store access is restricted.
            </AlertDescription>
          </Alert>

          <div className="space-y-2 text-sm text-muted-foreground">
            <p>
              <strong className="text-foreground">Current Plan:</strong> {gracePeriodStatus.currentPlanName}
            </p>
            <p>
              <strong className="text-foreground">Grace Period Ends:</strong>{' '}
              {gracePeriodStatus.graceEndsAt 
                ? new Date(gracePeriodStatus.graceEndsAt).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })
                : 'Unknown'}
            </p>
            {gracePeriodStatus.failedPaymentCount > 0 && (
              <p className="text-destructive">
                <strong>Failed Payment Attempts:</strong> {gracePeriodStatus.failedPaymentCount}
              </p>
            )}
          </div>

          <div className="bg-muted p-4 rounded-md space-y-2">
            <h4 className="font-medium text-sm">What happens next?</h4>
            <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
              <li>
                <strong>Now:</strong> Your store is fully operational. All features work normally.
              </li>
              <li>
                <strong>During grace period:</strong> We'll automatically retry your payment 3 times.
              </li>
              <li>
                <strong>After {gracePeriodStatus.remainingDays} days:</strong> If payment still fails, 
                your store will be restricted to read-only mode.
              </li>
            </ul>
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button variant="outline" onClick={handleDismiss} className="w-full sm:w-auto">
            Remind Me Later
          </Button>
          <Button onClick={handleGoToBilling} className="w-full sm:w-auto">
            <CreditCard className="mr-2 h-4 w-4" />
            Update Payment Method
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
