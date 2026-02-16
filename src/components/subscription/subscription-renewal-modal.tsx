'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CreditCard,
  ShieldAlert,
  XCircle,
  Zap,
} from 'lucide-react';
import type { SubscriptionDashboardData } from '@/lib/subscription/types';

interface SubscriptionRenewalModalProps {
  storeId: string;
}

const CRITICAL_STATES = ['EXPIRED', 'SUSPENDED', 'PAST_DUE'];
const WARNING_STATES = ['GRACE_PERIOD'];
const TRIAL_WARNING_DAYS = 3;
const RENEWAL_WARNING_DAYS = 7;

function formatDate(date: string | Date | null | undefined): string {
  if (!date) return 'N/A';
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function SubscriptionRenewalModal({ storeId }: SubscriptionRenewalModalProps) {
  const router = useRouter();
  const [data, setData] = useState<SubscriptionDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  const fetchSubscriptionData = useCallback(async () => {
    if (!storeId) return;
    
    try {
      const response = await fetch('/api/subscriptions/current');
      if (!response.ok) {
        // If there's no subscription record, show the modal
        if (response.status === 404) {
          setData(null);
          setIsOpen(true);
          setLoading(false);
          return;
        }
        console.error('Failed to fetch subscription:', response.status);
        setLoading(false);
        return;
      }
      
      const result = await response.json();
      setData(result.data);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching subscription:', err);
      setLoading(false);
    }
  }, [storeId]);

  useEffect(() => {
    fetchSubscriptionData();
  }, [fetchSubscriptionData]);

  useEffect(() => {
    if (loading || !storeId) return;

    // If no subscription data at all, force modal
    if (!data) {
      setIsOpen(true);
      return;
    }

    const { status, remainingDays, isExpiringSoon } = data;

    // Critical states: cannot be dismissed
    if (CRITICAL_STATES.includes(status)) {
      setIsOpen(true);
      setIsDismissed(false);
      return;
    }

    // Warning states: can be dismissed but shown
    if (WARNING_STATES.includes(status)) {
      if (!isDismissed) {
        setIsOpen(true);
      }
      return;
    }

    // Trial ending soon (≤3 days): show warning
    if (status === 'TRIAL' && remainingDays !== null && remainingDays <= TRIAL_WARNING_DAYS) {
      if (!isDismissed) {
        setIsOpen(true);
      }
      return;
    }

    // Subscription expiring soon (≤7 days): show warning
    if (isExpiringSoon && remainingDays !== null && remainingDays <= RENEWAL_WARNING_DAYS) {
      if (!isDismissed) {
        setIsOpen(true);
      }
      return;
    }

    // Otherwise, close modal
    setIsOpen(false);
  }, [data, loading, isDismissed, storeId]);

  const handleChoosePlan = () => {
    router.push('/dashboard/subscriptions/plans');
  };

  const handleManageSubscription = () => {
    router.push('/dashboard/subscriptions');
  };

  const handleDismiss = () => {
    setIsDismissed(true);
    setIsOpen(false);
  };

  // Don't render until we have data
  if (loading) return null;

  // No subscription at all - force plan selection
  if (!data) {
    return (
      <Dialog open={isOpen} onOpenChange={(open) => !open && setIsOpen(false)}>
        <DialogContent className="sm:max-w-md" aria-describedby="no-subscription-description">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-yellow-600" />
              Choose Your Plan
            </DialogTitle>
            <DialogDescription id="no-subscription-description">
              To start using your store, please select a subscription plan.
            </DialogDescription>
          </DialogHeader>
          
          <Alert>
            <Zap className="h-4 w-4" />
            <AlertTitle>No Active Subscription</AlertTitle>
            <AlertDescription>
              Your store doesn't have an active subscription. Please choose a plan to continue.
            </AlertDescription>
          </Alert>

          <DialogFooter className="flex gap-2 sm:gap-0">
            <Button onClick={handleChoosePlan} className="w-full">
              Choose Plan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  const { status, currentPlan, remainingDays, expiryDate, isExpiringSoon } = data;
  const isCritical = CRITICAL_STATES.includes(status);
  const canDismiss = !isCritical;

  // Get appropriate icon and styling
  let Icon = AlertTriangle;
  let iconColor = 'text-yellow-600';
  let title = 'Subscription Notice';
  let description = '';

  switch (status) {
    case 'EXPIRED':
      Icon = XCircle;
      iconColor = 'text-red-600';
      title = 'Subscription Expired';
      description = 'Your subscription has expired. Renew now to restore access to your store.';
      break;
    case 'SUSPENDED':
      Icon = ShieldAlert;
      iconColor = 'text-red-600';
      title = 'Store Suspended';
      description = 'Your store has been suspended. Please contact support or renew your subscription.';
      break;
    case 'PAST_DUE':
      Icon = CreditCard;
      iconColor = 'text-red-600';
      title = 'Payment Past Due';
      description = 'Your payment is past due. Please update your payment method to avoid service interruption.';
      break;
    case 'GRACE_PERIOD':
      Icon = Clock;
      iconColor = 'text-orange-600';
      title = 'Grace Period';
      description = `Your subscription is in grace period. You have ${remainingDays} day(s) remaining before access is blocked.`;
      break;
    case 'TRIAL':
      Icon = Clock;
      iconColor = 'text-blue-600';
      title = 'Trial Ending Soon';
      description = `Your trial period ends in ${remainingDays} day(s). Choose a plan to continue using your store.`;
      break;
    default:
      if (isExpiringSoon) {
        Icon = AlertTriangle;
        iconColor = 'text-yellow-600';
        title = 'Subscription Expiring Soon';
        description = `Your ${currentPlan} plan expires in ${remainingDays} day(s). Renew now to avoid service interruption.`;
      }
  }

  return (
    <Dialog 
      open={isOpen} 
      onOpenChange={(open) => {
        if (!open && canDismiss) {
          handleDismiss();
        }
      }}
    >
      <DialogContent 
        className="sm:max-w-md" 
        aria-describedby="subscription-modal-description"
        onPointerDownOutside={(e) => {
          if (!canDismiss) e.preventDefault();
        }}
        onEscapeKeyDown={(e) => {
          if (!canDismiss) e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Icon className={`h-5 w-5 ${iconColor}`} />
            {title}
          </DialogTitle>
          <DialogDescription id="subscription-modal-description">
            {description}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <Alert variant={isCritical ? 'destructive' : 'default'}>
            <StatusBadge status={status} />
            <div className="mt-2 space-y-1">
              <p className="text-sm font-medium">Current Plan: {currentPlan}</p>
              {expiryDate && (
                <p className="text-sm text-muted-foreground">
                  {status === 'TRIAL' ? 'Trial ends' : 'Expires'}: {formatDate(expiryDate)}
                </p>
              )}
              {remainingDays !== null && (
                <p className="text-sm font-semibold">
                  {remainingDays} day{remainingDays !== 1 ? 's' : ''} remaining
                </p>
              )}
            </div>
          </Alert>

          {status === 'TRIAL' && (
            <div className="text-sm space-y-2">
              <p className="font-medium">Why upgrade now?</p>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li>Unlock all premium features</li>
                <li>Unlimited products and orders</li>
                <li>Priority customer support</li>
                <li>No service interruption</li>
              </ul>
            </div>
          )}
        </div>

        <DialogFooter className="flex gap-2 sm:gap-0">
          {canDismiss && (
            <Button variant="outline" onClick={handleDismiss}>
              Remind Me Later
            </Button>
          )}
          {isCritical ? (
            <Button onClick={handleChoosePlan} className="w-full sm:w-auto">
              Choose Plan Now
            </Button>
          ) : (
            <Button onClick={handleManageSubscription} className="w-full sm:w-auto">
              Manage Subscription
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; icon: React.ElementType }> = {
    TRIAL: { label: 'Trial', variant: 'secondary', icon: Clock },
    ACTIVE: { label: 'Active', variant: 'default', icon: CheckCircle2 },
    GRACE_PERIOD: { label: 'Grace Period', variant: 'outline', icon: AlertTriangle },
    PAST_DUE: { label: 'Past Due', variant: 'destructive', icon: CreditCard },
    EXPIRED: { label: 'Expired', variant: 'destructive', icon: XCircle },
    SUSPENDED: { label: 'Suspended', variant: 'destructive', icon: ShieldAlert },
    CANCELLED: { label: 'Cancelled', variant: 'outline', icon: XCircle },
  };

  const statusConfig = config[status] ?? config.ACTIVE;
  const StatusIcon = statusConfig.icon;

  return (
    <Badge variant={statusConfig.variant} className="w-fit">
      <StatusIcon className="mr-1 h-3 w-3" />
      {statusConfig.label}
    </Badge>
  );
}
