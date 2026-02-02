'use client';

/**
 * Recovery Dashboard Component
 * 
 * Main client component for recovery analytics and configuration.
 * 
 * @module components/recovery-dashboard
 */

import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  ShoppingCart, 
  MessageSquare, 
  TrendingUp, 
  DollarSign,
  Settings,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Calendar,
} from 'lucide-react';
import { RecoveryMetricsCards } from './recovery-metrics-cards';
import { RecoveryChart } from './recovery-chart';
import { RecoveryFunnel } from './recovery-funnel';
import { RecoverySettings } from './recovery-settings';
import type { VendorRecoveryConfig } from '@prisma/client';

// ============================================================================
// Types
// ============================================================================

interface RecoveryDashboardProps {
  storeId: string;
  storeName: string;
  config: VendorRecoveryConfig | null;
  hasMessenger: boolean;
  messengerPage: {
    id: string;
    pageId: string;
    pageName: string | null;
  } | null;
}

interface RealTimeData {
  activeAbandonedCarts: number;
  pendingRecoveryMessages: number;
  todayRecovered: number;
  todayRevenue: number;
}

interface VendorMetrics {
  storeId: string;
  storeName: string;
  period: {
    start: string;
    end: string;
  };
  totals: {
    cartsAbandoned: number;
    cartValueAbandoned: number;
    messagesSent: number;
    messagesDelivered: number;
    deliveryRate: number;
    linksClicked: number;
    clickRate: number;
    cartsRecovered: number;
    recoveryRate: number;
    revenueRecovered: number;
    averageOrderValue: number;
  };
  byChannel: Record<string, {
    channel: string;
    messagesSent: number;
    messagesDelivered: number;
    deliveryRate: number;
    linksClicked: number;
    clickRate: number;
    cartsRecovered: number;
    recoveryRate: number;
    revenueRecovered: number;
    roi: number;
  }>;
  trend: Array<{
    date: string;
    cartsAbandoned: number;
    cartsRecovered: number;
    revenueRecovered: number;
    recoveryRate: number;
  }>;
}

interface FunnelData {
  stage: string;
  count: number;
  rate: number;
  dropoff: number;
}

// ============================================================================
// Component
// ============================================================================

export function RecoveryDashboard({
  storeId,
  storeName,
  config,
  hasMessenger,
  messengerPage,
}: RecoveryDashboardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'overview');
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d'>('30d');
  const [isLoading, setIsLoading] = useState(true);
  const [realTimeData, setRealTimeData] = useState<RealTimeData | null>(null);
  const [metricsData, setMetricsData] = useState<VendorMetrics | null>(null);
  const [funnelData, setFunnelData] = useState<FunnelData[] | null>(null);
  const [currentConfig, setCurrentConfig] = useState(config);

  // Calculate date range
  const getDateRange = useCallback(() => {
    const end = new Date();
    const start = new Date();
    
    switch (dateRange) {
      case '7d':
        start.setDate(end.getDate() - 7);
        break;
      case '30d':
        start.setDate(end.getDate() - 30);
        break;
      case '90d':
        start.setDate(end.getDate() - 90);
        break;
    }
    
    return { start: start.toISOString(), end: end.toISOString() };
  }, [dateRange]);

  // Fetch data
  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const { start, end } = getDateRange();
      
      // Fetch all data in parallel
      const [realTimeRes, metricsRes, funnelRes] = await Promise.all([
        fetch(`/api/dashboard/${storeId}/recovery/analytics?view=realtime`),
        fetch(`/api/dashboard/${storeId}/recovery/analytics?view=overview&startDate=${start}&endDate=${end}`),
        fetch(`/api/dashboard/${storeId}/recovery/analytics?view=funnel&startDate=${start}&endDate=${end}`),
      ]);

      if (realTimeRes.ok) {
        const data = await realTimeRes.json();
        if (data.success) setRealTimeData(data.data);
      }

      if (metricsRes.ok) {
        const data = await metricsRes.json();
        if (data.success) setMetricsData(data.data);
      }

      if (funnelRes.ok) {
        const data = await funnelRes.json();
        if (data.success) setFunnelData(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch analytics data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [storeId, getDateRange]);

  // Initial fetch and refresh on date range change
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Handle tab change
  const handleTabChange = (value: string) => {
    setActiveTab(value);
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', value);
    router.replace(`${pathname}?${params.toString()}`);
  };

  // Handle config update
  const handleConfigUpdate = (newConfig: VendorRecoveryConfig) => {
    setCurrentConfig(newConfig);
  };

  const isEnabled = currentConfig?.recoveryEnabled || false;

  return (
    <div className="space-y-6">
      {/* Status Banner */}
      {!isEnabled && (
        <Alert variant="default" className="border-amber-500/50 bg-amber-500/10">
          <AlertCircle className="h-4 w-4 text-amber-500" />
          <AlertTitle>Cart Recovery is Disabled</AlertTitle>
          <AlertDescription>
            Enable cart recovery in the Settings tab to start recovering abandoned carts automatically.
          </AlertDescription>
        </Alert>
      )}

      {!hasMessenger && (
        <Alert variant="default" className="border-blue-500/50 bg-blue-500/10">
          <MessageSquare className="h-4 w-4 text-blue-500" />
          <AlertTitle>Connect Facebook Messenger</AlertTitle>
          <AlertDescription>
            Connect your Facebook page to enable Messenger recovery messages.{' '}
            <Button variant="link" className="h-auto p-0" asChild>
              <a href={`/dashboard/stores/${storeId}/integrations`}>
                Go to Integrations
              </a>
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Header with Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Badge variant={isEnabled ? 'default' : 'secondary'}>
            {isEnabled ? (
              <>
                <CheckCircle2 className="mr-1 h-3 w-3" />
                Active
              </>
            ) : (
              'Inactive'
            )}
          </Badge>
          {messengerPage && (
            <Badge variant="outline">
              <MessageSquare className="mr-1 h-3 w-3" />
              {messengerPage.pageName || 'Messenger Connected'}
            </Badge>
          )}
        </div>
        
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border p-1">
            {(['7d', '30d', '90d'] as const).map((range) => (
              <Button
                key={range}
                variant={dateRange === range ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setDateRange(range)}
              >
                {range === '7d' ? '7 Days' : range === '30d' ? '30 Days' : '90 Days'}
              </Button>
            ))}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchData}
            disabled={isLoading}
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList>
          <TabsTrigger value="overview">
            <TrendingUp className="mr-2 h-4 w-4" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="funnel">
            <ShoppingCart className="mr-2 h-4 w-4" />
            Recovery Funnel
          </TabsTrigger>
          <TabsTrigger value="settings">
            <Settings className="mr-2 h-4 w-4" />
            Settings
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {/* Real-time Metrics */}
          <RecoveryMetricsCards
            realTimeData={realTimeData}
            metricsData={metricsData}
            isLoading={isLoading}
          />

          {/* Trend Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Recovery Trend</CardTitle>
              <CardDescription>
                Abandoned carts vs recovered carts over time
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-80" />
              ) : metricsData?.trend ? (
                <RecoveryChart data={metricsData.trend} />
              ) : (
                <div className="flex h-80 items-center justify-center text-muted-foreground">
                  No data available for the selected period
                </div>
              )}
            </CardContent>
          </Card>

          {/* Channel Performance */}
          {metricsData?.byChannel && (
            <Card>
              <CardHeader>
                <CardTitle>Channel Performance</CardTitle>
                <CardDescription>
                  Performance breakdown by recovery channel
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-3">
                  {Object.entries(metricsData.byChannel).map(([channel, data]) => (
                    <Card key={channel} className="border-dashed">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium capitalize">
                          {channel.toLowerCase()}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Messages Sent</span>
                          <span className="font-medium">{data.messagesSent}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Delivery Rate</span>
                          <span className="font-medium">{data.deliveryRate.toFixed(1)}%</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Click Rate</span>
                          <span className="font-medium">{data.clickRate.toFixed(1)}%</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Recovery Rate</span>
                          <span className="font-medium">{data.recoveryRate.toFixed(1)}%</span>
                        </div>
                        <div className="flex justify-between text-sm pt-2 border-t">
                          <span className="text-muted-foreground">Revenue</span>
                          <span className="font-semibold text-green-600">
                            ${data.revenueRecovered.toFixed(2)}
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Funnel Tab */}
        <TabsContent value="funnel" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Recovery Funnel</CardTitle>
              <CardDescription>
                Track customers through the recovery process
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-80" />
              ) : funnelData ? (
                <RecoveryFunnel data={funnelData} />
              ) : (
                <div className="flex h-80 items-center justify-center text-muted-foreground">
                  No data available for the selected period
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings" className="space-y-6">
          <RecoverySettings
            storeId={storeId}
            config={currentConfig}
            hasMessenger={hasMessenger}
            onConfigUpdate={handleConfigUpdate}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
