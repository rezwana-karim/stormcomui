'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  RefreshCw,
  CreditCard,
  ShieldAlert,
  XCircle,
  Zap,
} from 'lucide-react';
import type { SubscriptionDashboardData } from '@/lib/subscription/types';

const STATUS_CONFIG: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; icon: React.ElementType }> = {
  TRIAL: { label: 'Trial', variant: 'secondary', icon: Clock },
  ACTIVE: { label: 'Active', variant: 'default', icon: CheckCircle2 },
  GRACE_PERIOD: { label: 'Grace Period', variant: 'outline', icon: AlertTriangle },
  PAST_DUE: { label: 'Past Due', variant: 'destructive', icon: CreditCard },
  EXPIRED: { label: 'Expired', variant: 'destructive', icon: XCircle },
  SUSPENDED: { label: 'Suspended', variant: 'destructive', icon: ShieldAlert },
  CANCELLED: { label: 'Cancelled', variant: 'outline', icon: XCircle },
};

function formatDate(date: string | Date | null | undefined): string {
  if (!date) return 'N/A';
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-BD', {
    style: 'currency',
    currency: 'BDT',
    minimumFractionDigits: 0,
  }).format(amount);
}

export function SubscriptionBanner() {
  const router = useRouter();
  const pathname = usePathname();
  const isSubscriptionsPage = pathname === '/dashboard/subscriptions';
  
  const [data, setData] = useState<SubscriptionDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleManageSubscription = useCallback(() => {
    router.push('/dashboard/subscriptions');
  }, [router]);

  const fetchData = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setRefreshing(true);
    }
    try {
      // Add cache-busting timestamp and no-cache headers
      const response = await fetch(`/api/subscriptions/current?t=${Date.now()}`, {
        cache: 'no-store',
        credentials: 'include',
        headers: {
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache',
        },
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        setError(errorData.error || `Failed to fetch subscription (${response.status})`);
        return;
      }
      const result = await response.json();
      setData(result.data);
      setError(null);
    } catch (_err) {
      setError('Failed to load subscription data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial fetch on mount
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Auto-refresh subscription data every 5 minutes to keep trial days current
  useEffect(() => {
    const interval = setInterval(() => {
      fetchData();
    }, 5 * 60 * 1000); // 5 minutes

    return () => clearInterval(interval);
  }, [fetchData]);

  if (loading) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-4 w-60" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-4 w-full" />
        </CardContent>
      </Card>
    );
  }

  // Show error state with button to manage subscription
  if (error) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Subscription</CardTitle>
          <CardDescription>Error loading subscription data</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">{error}</p>
        </CardContent>
        {!isSubscriptionsPage && (
          <CardFooter>
            <Button variant="outline" size="sm" onClick={handleManageSubscription}>
              Manage subscription
            </Button>
          </CardFooter>
        )}
      </Card>
    );
  }

  if (!data) return null;

  const statusConfig = STATUS_CONFIG[data.status] ?? STATUS_CONFIG.ACTIVE;
  const StatusIcon = statusConfig.icon;
  const showWarning = data.isExpiringSoon || data.status === 'GRACE_PERIOD' || data.status === 'PAST_DUE';

  /**
   * Get color coding for days remaining indicator.
   * - Green: More than 14 days (healthy)
   * - Yellow: 5-14 days (upcoming renewal)
   * - Red: Less than 5 days (urgent)
   */
  const getDaysRemainingColor = (days: number) => {
    if (data.status === 'ACTIVE' || data.status === 'TRIAL') {
      if (days > 14) return 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800';
      if (days > 5) return 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800';
      return 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800';
    }
    return 'bg-gray-50 dark:bg-gray-900/20 border-gray-200 dark:border-gray-800';
  };

  /**
   * Get color for the text indicator.
   */
  const getDaysTextColor = (days: number) => {
    if (data.status === 'ACTIVE' || data.status === 'TRIAL') {
      if (days > 14) return 'text-green-700 dark:text-green-400';
      if (days > 5) return 'text-yellow-700 dark:text-yellow-400';
      return 'text-red-700 dark:text-red-400';
    }
    return 'text-gray-700 dark:text-gray-400';
  };

  /**
   * Get a user-friendly description of days remaining.
   */
  const getDaysRemainingText = (days: number) => {
    if (days === 0) return 'Renews today';
    if (days === 1) return '1 day remaining';
    if (days <= 7) return `${days} days remaining`;
    const weeks = Math.floor(days / 7);
    const remainingDays = days % 7;
    if (remainingDays === 0) {
      return `${weeks} ${weeks === 1 ? 'week' : 'weeks'} remaining`;
    }
    return `${weeks} ${weeks === 1 ? 'week' : 'weeks'}, ${remainingDays} day${remainingDays === 1 ? '' : 's'} remaining`;
  };

  return (
    <Card className={showWarning ? 'border-yellow-500/50' : undefined}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Zap className="h-5 w-5" aria-hidden="true" />
            Subscription
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => fetchData(true)}
              disabled={refreshing}
              title="Refresh subscription data"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            </Button>
            <Badge variant={statusConfig.variant}>
              <StatusIcon className="mr-1 h-3 w-3" aria-hidden="true" />
              {statusConfig.label}
            </Badge>
          </div>
        </div>
        <CardDescription>
          {data.currentPlan} plan
          {data.subscription?.currentPrice
            ? ` — ${formatCurrency(data.subscription.currentPrice)}/${data.subscription.billingCycle === 'YEARLY' ? 'yr' : 'mo'}`
            : ''}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {showWarning && (
          <div className="rounded-md bg-yellow-50 dark:bg-yellow-950/30 p-3 text-sm text-yellow-800 dark:text-yellow-200" role="alert">
            <AlertTriangle className="inline h-4 w-4 mr-1" aria-hidden="true" />
            {data.status === 'GRACE_PERIOD'
              ? `Your subscription is in grace period. ${data.remainingDays} day(s) remaining before access is blocked.`
              : data.isExpiringSoon
                ? `Your subscription expires in ${data.remainingDays} day(s). Renew now to avoid service interruption.`
                : 'Payment is past due. Please update your payment method.'}
          </div>
        )}

        {data.status === 'SUSPENDED' && (
          <div className="rounded-md bg-red-50 dark:bg-red-950/30 p-3 text-sm text-red-800 dark:text-red-200" role="alert">
            <ShieldAlert className="inline h-4 w-4 mr-1" aria-hidden="true" />
            Your store has been suspended. Contact support to resolve this.
          </div>
        )}

        {/* Days Remaining Display */}
        {(data.status === 'ACTIVE' || data.status === 'TRIAL') && data.remainingDays !== undefined && (
          <div className={`rounded-lg border-2 p-4 ${getDaysRemainingColor(data.remainingDays)}`}>
            <div className="flex items-start justify-between">
              <div>
                <div className={`text-xs font-semibold uppercase opacity-75 ${getDaysTextColor(data.remainingDays)}`}>
                  {data.status === 'TRIAL' ? 'Trial' : 'Subscription'} expires in
                </div>
                <div className={`text-3xl font-bold mt-2 ${getDaysTextColor(data.remainingDays)}`}>
                  {data.remainingDays}
                </div>
                <div className={`text-sm mt-1 opacity-75 ${getDaysTextColor(data.remainingDays)}`}>
                  {getDaysRemainingText(data.remainingDays)}
                </div>
              </div>
              {data.status === 'TRIAL' && <Clock className={`h-8 w-8 ${getDaysTextColor(data.remainingDays)}`} aria-hidden="true" />}
              {data.status === 'ACTIVE' && (
                <CreditCard className={`h-8 w-8 ${getDaysTextColor(data.remainingDays)}`} aria-hidden="true" />
              )}
            </div>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-3">
          <UsageMeter
            label="Products"
            used={data.usage.productsUsed}
            limit={data.featureLimits.maxProducts}
          />
          <UsageMeter
            label="Staff"
            used={data.usage.staffUsed}
            limit={data.featureLimits.maxStaff}
          />
          <UsageMeter
            label="Orders"
            used={data.usage.ordersUsed}
            limit={data.featureLimits.maxOrders}
          />
        </div>

        {data.expiryDate && (
          <p className="text-xs text-muted-foreground">
            {data.status === 'TRIAL' ? 'Trial ends' : 'Next billing date'}:{' '}
            <time dateTime={new Date(data.expiryDate).toISOString()}>
              {formatDate(data.expiryDate)}
            </time>
          </p>
        )}
      </CardContent>

      {!isSubscriptionsPage && (
        <CardFooter>
          <Button variant="outline" size="sm" onClick={handleManageSubscription}>
            Manage subscription
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}

function UsageMeter({ label, used, limit }: { label: string; used: number; limit: number }) {
  const unlimited = limit === -1;
  const percentage = unlimited ? 0 : limit > 0 ? Math.round((used / limit) * 100) : 0;
  const isNearLimit = !unlimited && percentage >= 80;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className={isNearLimit ? 'text-yellow-600 font-medium' : ''}>
          {used}{unlimited ? '' : ` / ${limit}`}
        </span>
      </div>
      {!unlimited && (
        <Progress
          value={Math.min(percentage, 100)}
          className="h-1.5"
          aria-label={`${label}: ${used} of ${limit} used`}
        />
      )}
      {unlimited && (
        <p className="text-xs text-muted-foreground">Unlimited</p>
      )}
    </div>
  );
}
