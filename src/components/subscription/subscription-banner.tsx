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
  const [error, setError] = useState<string | null>(null);

  const handleManageSubscription = useCallback(() => {
    router.push('/dashboard/subscriptions');
  }, [router]);

  const fetchData = useCallback(async () => {
    try {
      const response = await fetch('/api/subscriptions/current');
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        setError(errorData.error || `Failed to fetch subscription (${response.status})`);
        return;
      }
      const result = await response.json();
      setData(result.data);
      setError(null);
    } catch (err) {
      setError('Failed to load subscription data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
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

  return (
    <Card className={showWarning ? 'border-yellow-500/50' : undefined}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Zap className="h-5 w-5" aria-hidden="true" />
            Subscription
          </CardTitle>
          <Badge variant={statusConfig.variant}>
            <StatusIcon className="mr-1 h-3 w-3" aria-hidden="true" />
            {statusConfig.label}
          </Badge>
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
