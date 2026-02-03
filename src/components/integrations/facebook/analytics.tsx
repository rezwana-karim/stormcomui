/**
 * Facebook Analytics Component
 * 
 * Displays conversion tracking metrics, sync statistics,
 * and integration health indicators.
 */

'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import {
  BarChart3,
  TrendingUp,
  ShoppingCart,
  Eye,
  MousePointerClick,
  DollarSign,
  Package,
  RefreshCw,
  CheckCircle2,
  Activity,
  Zap,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  ExternalLink,
} from 'lucide-react';

interface ConversionMetrics {
  pageViews: number;
  viewContent: number;
  addToCart: number;
  initiateCheckout: number;
  purchases: number;
  revenue: number;
  conversionRate: number;
}

interface IntegrationHealth {
  pixelStatus: 'active' | 'inactive' | 'error';
  capiStatus: 'active' | 'inactive' | 'error';
  webhookStatus: 'connected' | 'disconnected' | 'error';
  lastEventAt?: Date | null;
  eventMatchQuality: number;
}

interface SyncMetrics {
  productsSynced: number;
  productsTotal: number;
  ordersSynced: number;
  inventoryUpdates: number;
  lastSyncAt?: Date | null;
}

interface Props {
  integrationId?: string | null;
  period?: '7d' | '30d' | '90d';
}

// Mock data for demo - in production, fetch from API
const mockConversionMetrics: ConversionMetrics = {
  pageViews: 12453,
  viewContent: 8234,
  addToCart: 2156,
  initiateCheckout: 987,
  purchases: 456,
  revenue: 45678.90,
  conversionRate: 3.66,
};

const mockPreviousMetrics: ConversionMetrics = {
  pageViews: 10234,
  viewContent: 7123,
  addToCart: 1876,
  initiateCheckout: 834,
  purchases: 389,
  revenue: 38234.50,
  conversionRate: 3.80,
};

const mockHealth: IntegrationHealth = {
  pixelStatus: 'active',
  capiStatus: 'active',
  webhookStatus: 'connected',
  lastEventAt: new Date(Date.now() - 5 * 60 * 1000), // 5 minutes ago
  eventMatchQuality: 85,
};

const mockSyncMetrics: SyncMetrics = {
  productsSynced: 234,
  productsTotal: 250,
  ordersSynced: 89,
  inventoryUpdates: 1234,
  lastSyncAt: new Date(Date.now() - 15 * 60 * 1000), // 15 minutes ago
};

// MetricCard component defined outside to prevent recreation during render
const MetricCard = ({ 
  title, 
  value, 
  icon: Icon, 
  change,
  format = 'number',
}: { 
  title: string;
  value: number;
  icon: React.ElementType;
  change: { value: number; trend: 'up' | 'down' | 'neutral' };
  format?: 'number' | 'currency' | 'percent';
}) => {
  const formattedValue = format === 'currency' 
    ? `$${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : format === 'percent'
    ? `${value}%`
    : value.toLocaleString();

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div className="p-2 rounded-lg bg-primary/10">
            <Icon className="h-5 w-5 text-primary" />
          </div>
          {change.trend !== 'neutral' && (
            <div className={`flex items-center text-xs ${change.trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
              {change.trend === 'up' ? (
                <ArrowUpRight className="h-3 w-3" />
              ) : (
                <ArrowDownRight className="h-3 w-3" />
              )}
              {change.value}%
            </div>
          )}
        </div>
        <div className="mt-3">
          <div className="text-2xl font-bold">{formattedValue}</div>
          <p className="text-xs text-muted-foreground">{title}</p>
        </div>
      </CardContent>
    </Card>
  );
};

export function FacebookAnalytics({ integrationId, period = '7d' }: Props) {
  const [loading, setLoading] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState(period);
  const [metrics] = useState<ConversionMetrics>(mockConversionMetrics);
  const [previousMetrics] = useState<ConversionMetrics>(mockPreviousMetrics);
  const [health] = useState<IntegrationHealth>(mockHealth);
  const [syncMetrics] = useState<SyncMetrics>(mockSyncMetrics);

  // Separate effect for data fetching to avoid cascading renders
  useEffect(() => {
    // In production, fetch real data based on integrationId and period
    // For now, using mock data
    let mounted = true;
    
    const fetchData = async () => {
      if (!mounted) return;
      // Add actual data fetching here in production
      // await fetchAnalytics(integrationId, selectedPeriod);
    };
    
    fetchData();
    
    return () => {
      mounted = false;
    };
  }, [integrationId, selectedPeriod]);

  const calculateChange = (current: number, previous: number): { value: number; trend: 'up' | 'down' | 'neutral' } => {
    if (previous === 0) return { value: 0, trend: 'neutral' };
    const change = ((current - previous) / previous) * 100;
    return {
      value: Math.abs(Math.round(change * 10) / 10),
      trend: change > 0 ? 'up' : change < 0 ? 'down' : 'neutral',
    };
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
      case 'connected':
        return 'bg-green-500';
      case 'inactive':
      case 'disconnected':
        return 'bg-yellow-500';
      case 'error':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
      case 'connected':
        return <Badge variant="outline" className="border-green-500 text-green-600">Active</Badge>;
      case 'inactive':
      case 'disconnected':
        return <Badge variant="outline" className="border-yellow-500 text-yellow-600">Inactive</Badge>;
      case 'error':
        return <Badge variant="destructive">Error</Badge>;
      default:
        return <Badge variant="secondary">Unknown</Badge>;
    }
  };
  const handleRefresh = () => {
    setLoading(true);
    // In production, refetch data here
    setTimeout(() => setLoading(false), 500);
  };
  if (!integrationId) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Analytics</CardTitle>
          <CardDescription>
            Connect Facebook to view your analytics.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <BarChart3 className="mx-auto h-12 w-12 text-muted-foreground" />
            <p className="mt-4 text-muted-foreground">
              No analytics data available yet.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Integration Health */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Integration Health
              </CardTitle>
              <CardDescription>
                Real-time status of your Facebook integration components.
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={handleRefresh}>
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Meta Pixel Status */}
            <div className="flex items-center justify-between p-4 rounded-lg border">
              <div className="flex items-center gap-3">
                <div className={`h-2 w-2 rounded-full ${getStatusColor(health.pixelStatus)}`} />
                <div>
                  <p className="font-medium">Meta Pixel</p>
                  <p className="text-xs text-muted-foreground">Client-side tracking</p>
                </div>
              </div>
              {getStatusBadge(health.pixelStatus)}
            </div>

            {/* Conversions API Status */}
            <div className="flex items-center justify-between p-4 rounded-lg border">
              <div className="flex items-center gap-3">
                <div className={`h-2 w-2 rounded-full ${getStatusColor(health.capiStatus)}`} />
                <div>
                  <p className="font-medium">Conversions API</p>
                  <p className="text-xs text-muted-foreground">Server-side tracking</p>
                </div>
              </div>
              {getStatusBadge(health.capiStatus)}
            </div>

            {/* Webhook Status */}
            <div className="flex items-center justify-between p-4 rounded-lg border">
              <div className="flex items-center gap-3">
                <div className={`h-2 w-2 rounded-full ${getStatusColor(health.webhookStatus)}`} />
                <div>
                  <p className="font-medium">Webhook</p>
                  <p className="text-xs text-muted-foreground">Real-time events</p>
                </div>
              </div>
              {getStatusBadge(health.webhookStatus)}
            </div>
          </div>

          {/* Event Match Quality */}
          <div className="mt-6 p-4 rounded-lg bg-muted/50">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-primary" />
                <span className="font-medium">Event Match Quality</span>
              </div>
              <span className="text-sm font-bold">{health.eventMatchQuality}%</span>
            </div>
            <Progress value={health.eventMatchQuality} className="h-2" />
            <p className="mt-2 text-xs text-muted-foreground">
              Higher match quality improves ad targeting and attribution accuracy.
              {health.eventMatchQuality < 70 && (
                <span className="text-orange-600"> Consider enabling more customer data parameters.</span>
              )}
            </p>
          </div>

          {/* Last Event */}
          {health.lastEventAt && (
            <div className="mt-4 text-sm text-muted-foreground">
              Last event received: {new Date(health.lastEventAt).toLocaleString()}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Conversion Funnel */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Conversion Funnel
              </CardTitle>
              <CardDescription>
                Track customer journey from page view to purchase.
              </CardDescription>
            </div>
            <Tabs value={selectedPeriod} onValueChange={(v) => setSelectedPeriod(v as '7d' | '30d' | '90d')}>
              <TabsList>
                <TabsTrigger value="7d">7 days</TabsTrigger>
                <TabsTrigger value="30d">30 days</TabsTrigger>
                <TabsTrigger value="90d">90 days</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <MetricCard
              title="Page Views"
              value={metrics.pageViews}
              icon={Eye}
              change={calculateChange(metrics.pageViews, previousMetrics.pageViews)}
            />
            <MetricCard
              title="View Content"
              value={metrics.viewContent}
              icon={MousePointerClick}
              change={calculateChange(metrics.viewContent, previousMetrics.viewContent)}
            />
            <MetricCard
              title="Add to Cart"
              value={metrics.addToCart}
              icon={ShoppingCart}
              change={calculateChange(metrics.addToCart, previousMetrics.addToCart)}
            />
            <MetricCard
              title="Checkouts"
              value={metrics.initiateCheckout}
              icon={Package}
              change={calculateChange(metrics.initiateCheckout, previousMetrics.initiateCheckout)}
            />
            <MetricCard
              title="Purchases"
              value={metrics.purchases}
              icon={CheckCircle2}
              change={calculateChange(metrics.purchases, previousMetrics.purchases)}
            />
            <MetricCard
              title="Revenue"
              value={metrics.revenue}
              icon={DollarSign}
              change={calculateChange(metrics.revenue, previousMetrics.revenue)}
              format="currency"
            />
          </div>

          {/* Conversion Rate */}
          <div className="mt-6 p-4 rounded-lg border">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Overall Conversion Rate</p>
                <p className="text-xs text-muted-foreground">
                  Purchases / Page Views
                </p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold">{metrics.conversionRate}%</div>
                <div className={`flex items-center justify-end text-xs ${
                  metrics.conversionRate > previousMetrics.conversionRate ? 'text-green-600' : 'text-red-600'
                }`}>
                  {metrics.conversionRate > previousMetrics.conversionRate ? (
                    <ArrowUpRight className="h-3 w-3" />
                  ) : (
                    <ArrowDownRight className="h-3 w-3" />
                  )}
                  {Math.abs(metrics.conversionRate - previousMetrics.conversionRate).toFixed(2)}%
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Sync Statistics */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5" />
            Sync Statistics
          </CardTitle>
          <CardDescription>
            Overview of data synchronization with Facebook.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 rounded-lg bg-muted/50">
              <Package className="mx-auto h-6 w-6 text-primary mb-2" />
              <div className="text-2xl font-bold">{syncMetrics.productsSynced}</div>
              <div className="text-xs text-muted-foreground">
                of {syncMetrics.productsTotal} Products Synced
              </div>
            </div>
            <div className="text-center p-4 rounded-lg bg-muted/50">
              <ShoppingCart className="mx-auto h-6 w-6 text-primary mb-2" />
              <div className="text-2xl font-bold">{syncMetrics.ordersSynced}</div>
              <div className="text-xs text-muted-foreground">Orders Imported</div>
            </div>
            <div className="text-center p-4 rounded-lg bg-muted/50">
              <Activity className="mx-auto h-6 w-6 text-primary mb-2" />
              <div className="text-2xl font-bold">{syncMetrics.inventoryUpdates.toLocaleString()}</div>
              <div className="text-xs text-muted-foreground">Inventory Updates</div>
            </div>
            <div className="text-center p-4 rounded-lg bg-muted/50">
              <Calendar className="mx-auto h-6 w-6 text-primary mb-2" />
              <div className="text-sm font-medium">
                {syncMetrics.lastSyncAt 
                  ? new Date(syncMetrics.lastSyncAt).toLocaleTimeString()
                  : 'Never'
                }
              </div>
              <div className="text-xs text-muted-foreground">Last Sync</div>
            </div>
          </div>

          {/* Link to Facebook Ads Manager */}
          <div className="mt-6 p-4 rounded-lg border flex items-center justify-between">
            <div>
              <p className="font-medium">View Full Analytics</p>
              <p className="text-sm text-muted-foreground">
                Access detailed reports in Meta Business Suite
              </p>
            </div>
            <a
              href="https://business.facebook.com/latest/insights"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
            >
              Open Meta Business Suite
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
