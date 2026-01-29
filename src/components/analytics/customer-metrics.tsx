/**
 * Customer Metrics Component
 * 
 * Displays customer acquisition, retention, and lifetime value metrics.
 * 
 * @module components/analytics/customer-metrics
 */

'use client';

import { useState, useEffect } from 'react';
import { Users, UserPlus, TrendingUp, DollarSign } from 'lucide-react';

interface CustomerMetricsData {
  totalCustomers: number;
  newCustomers: number;
  returningCustomers: number;
  avgLifetimeValue: number;
  retentionRate: number;
  churnRate: number;
}

interface CustomerMetricsProps {
  storeId: string;
  timeRange: string;
}
// Helper to calculate date range from timeRange
function getDateRange(timeRange: string): { startDate: string; endDate: string } {
  const endDate = new Date();
  const startDate = new Date();
  switch (timeRange) {
    case '7d': startDate.setDate(endDate.getDate() - 7); break;
    case '30d': startDate.setDate(endDate.getDate() - 30); break;
    case '90d': startDate.setDate(endDate.getDate() - 90); break;
    case '1y': startDate.setFullYear(endDate.getFullYear() - 1); break;
    default: startDate.setDate(endDate.getDate() - 30);
  }
  return {
    startDate: startDate.toISOString().split('T')[0],
    endDate: endDate.toISOString().split('T')[0],
  };
}

export function CustomerMetrics({ storeId, timeRange }: CustomerMetricsProps) {
  const [metrics, setMetrics] = useState<CustomerMetricsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!storeId) return;
    
    // Create abort controller for cleanup
    const abortController = new AbortController();
    
    const fetchData = async () => {
      setLoading(true);
      try {
        const dateRange = getDateRange(timeRange);
        // Add cache-busting timestamp to ensure fresh data
        const timestamp = Date.now();
        const url = `/api/analytics/customers?storeId=${storeId}&startDate=${dateRange.startDate}&endDate=${dateRange.endDate}&_t=${timestamp}`;
        
        const response = await fetch(url, {
          signal: abortController.signal,
          cache: 'no-store', // Disable caching
        });
        
        if (!response.ok) throw new Error('Failed to fetch customer metrics');
        
        const result = await response.json();
        // Handle both wrapped and unwrapped response formats
        const data = result.data || result;
        setMetrics(data);
      } catch (error) {
        if ((error as Error).name !== 'AbortError') {
          console.error('Customer metrics error:', error);
          setMetrics(null);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    
    // Cleanup: abort fetch on unmount or dependency change
    return () => abortController.abort();
  }, [storeId, timeRange]);

  const formatCurrency = (value: number | undefined | null) => {
    if (value === null || value === undefined) return '$0.00';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(value);
  };

  const formatPercentage = (value: number | undefined | null) => {
    if (value === null || value === undefined) return '0.0%';
    return `${value.toFixed(1)}%`;
  };

  const formatNumber = (value: number | undefined | null) => {
    if (value === null || value === undefined) return '0';
    return value.toLocaleString();
  };

  if (loading) {
    return <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {[...Array(6)].map((_, i) => (
        <div key={i} className="h-24 bg-muted animate-pulse rounded" />
      ))}
    </div>;
  }

  if (!metrics) {
    return <div className="text-center text-muted-foreground py-8">No customer data available</div>;
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      <div className="flex items-center gap-4 p-4 border rounded-lg">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900">
          <Users className="h-6 w-6 text-blue-600 dark:text-blue-400" />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Total Customers</p>
          <p className="text-2xl font-bold">{formatNumber(metrics.totalCustomers)}</p>
        </div>
      </div>

      <div className="flex items-center gap-4 p-4 border rounded-lg">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100 dark:bg-green-900">
          <UserPlus className="h-6 w-6 text-green-600 dark:text-green-400" />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">New Customers</p>
          <p className="text-2xl font-bold">{formatNumber(metrics.newCustomers)}</p>
        </div>
      </div>

      <div className="flex items-center gap-4 p-4 border rounded-lg">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-purple-100 dark:bg-purple-900">
          <TrendingUp className="h-6 w-6 text-purple-600 dark:text-purple-400" />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Returning Customers</p>
          <p className="text-2xl font-bold">{formatNumber(metrics.returningCustomers)}</p>
        </div>
      </div>

      <div className="flex items-center gap-4 p-4 border rounded-lg">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-orange-100 dark:bg-orange-900">
          <DollarSign className="h-6 w-6 text-orange-600 dark:text-orange-400" />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Avg. Lifetime Value</p>
          <p className="text-2xl font-bold">{formatCurrency(metrics.avgLifetimeValue)}</p>
        </div>
      </div>

      <div className="flex items-center gap-4 p-4 border rounded-lg">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900">
          <TrendingUp className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Retention Rate</p>
          <p className="text-2xl font-bold">{formatPercentage(metrics.retentionRate)}</p>
        </div>
      </div>

      <div className="flex items-center gap-4 p-4 border rounded-lg">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900">
          <TrendingUp className="h-6 w-6 text-red-600 dark:text-red-400 rotate-180" />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Churn Rate</p>
          <p className="text-2xl font-bold">{formatPercentage(metrics.churnRate)}</p>
        </div>
      </div>
    </div>
  );
}
