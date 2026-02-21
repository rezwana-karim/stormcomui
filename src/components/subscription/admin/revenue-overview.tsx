'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  TrendingUp,
  Users,
  CreditCard,
  AlertTriangle,
  Clock,
  DollarSign,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import type { RevenueAnalytics } from '@/lib/subscription/types';

interface StatusBreakdown {
  trial: number;
  active: number;
  gracePeriod: number;
  expired: number;
  suspended: number;
  cancelled: number;
}

interface RevenueData {
  analytics: RevenueAnalytics;
  statusBreakdown: StatusBreakdown;
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-BD', {
    style: 'currency',
    currency: 'BDT',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function RevenueOverview() {
  const [data, setData] = useState<RevenueData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/revenue', {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch');
      const result: RevenueData = await response.json();
      setData(result);
    } catch {
      // show empty state
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Card key={i}>
            <CardHeader className="pb-2">
              <Skeleton className="h-4 w-20" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-7 w-32" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        Failed to load revenue data.
      </div>
    );
  }

  const { analytics, statusBreakdown } = data;
  const totalSubscriptions =
    statusBreakdown.trial +
    statusBreakdown.active +
    statusBreakdown.gracePeriod +
    statusBreakdown.expired +
    statusBreakdown.suspended +
    statusBreakdown.cancelled;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Monthly Revenue (MRR)"
          value={formatCurrency(analytics.mrr)}
          icon={DollarSign}
          trend={null}
        />
        <MetricCard
          title="Annual Revenue (ARR)"
          value={formatCurrency(analytics.arr)}
          icon={TrendingUp}
          trend={null}
        />
        <MetricCard
          title="Active Subscriptions"
          value={analytics.activeSubscriptions.toLocaleString()}
          icon={Users}
          description={`of ${totalSubscriptions} total`}
        />
        <MetricCard
          title="Trial Users"
          value={analytics.trialUsers.toLocaleString()}
          icon={Clock}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Churn Rate"
          value={`${analytics.churnRate}%`}
          icon={AlertTriangle}
          trend={analytics.churnRate > 5 ? 'negative' : 'positive'}
        />
        <MetricCard
          title="Payment Failure Rate"
          value={`${analytics.paymentFailureRate}%`}
          icon={CreditCard}
          trend={analytics.paymentFailureRate > 3 ? 'negative' : 'positive'}
        />
        <MetricCard
          title="Upgrades (30d)"
          value={analytics.upgradeCount.toLocaleString()}
          icon={ArrowUpRight}
          trend="positive"
        />
        <MetricCard
          title="Downgrades (30d)"
          value={analytics.downgradeCount.toLocaleString()}
          icon={ArrowDownRight}
          trend={analytics.downgradeCount > analytics.upgradeCount ? 'negative' : 'positive'}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Subscription Status Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <StatusItem label="Trial" count={statusBreakdown.trial} color="bg-blue-500" />
            <StatusItem label="Active" count={statusBreakdown.active} color="bg-green-500" />
            <StatusItem label="Grace Period" count={statusBreakdown.gracePeriod} color="bg-yellow-500" />
            <StatusItem label="Expired" count={statusBreakdown.expired} color="bg-red-500" />
            <StatusItem label="Suspended" count={statusBreakdown.suspended} color="bg-orange-600" />
            <StatusItem label="Cancelled" count={statusBreakdown.cancelled} color="bg-gray-400" />
          </div>
        </CardContent>
      </Card>

      {analytics.revenueByMonth.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Monthly Revenue (Last 12 Months)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-1 h-40">
              {analytics.revenueByMonth.map((item) => {
                const maxRevenue = Math.max(...analytics.revenueByMonth.map((m) => m.revenue), 1);
                const height = (item.revenue / maxRevenue) * 100;

                return (
                  <div
                    key={item.month}
                    className="flex-1 flex flex-col items-center justify-end gap-1"
                    title={`${item.month}: ${formatCurrency(item.revenue)}`}
                  >
                    <div
                      className="w-full bg-primary rounded-t-sm transition-all min-h-0.5"
                      style={{ height: `${Math.max(height, 2)}%` }}
                      aria-label={`${item.month}: ${formatCurrency(item.revenue)}`}
                      role="img"
                    />
                    <span className="text-[9px] text-muted-foreground truncate w-full text-center">
                      {item.month.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function MetricCard({
  title,
  value,
  icon: Icon,
  description,
  trend,
}: {
  title: string;
  value: string;
  icon: React.ElementType;
  description?: string;
  trend?: 'positive' | 'negative' | null;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
      </CardHeader>
      <CardContent>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-bold">{value}</span>
          {trend === 'positive' && (
            <ArrowUpRight className="h-4 w-4 text-green-600" aria-label="Trending positively" />
          )}
          {trend === 'negative' && (
            <ArrowDownRight className="h-4 w-4 text-red-600" aria-label="Trending negatively" />
          )}
        </div>
        {description && (
          <p className="text-xs text-muted-foreground mt-1">{description}</p>
        )}
      </CardContent>
    </Card>
  );
}

function StatusItem({ label, count, color }: { label: string; count: number; color: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className={`h-3 w-3 rounded-full ${color}`} aria-hidden="true" />
      <div>
        <p className="text-sm font-medium">{count}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}
