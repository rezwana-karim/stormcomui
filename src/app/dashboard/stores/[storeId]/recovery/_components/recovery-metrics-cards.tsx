'use client';

/**
 * Recovery Metrics Cards Component
 * 
 * Displays key metrics in card format.
 * 
 * @module components/recovery-metrics-cards
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  ShoppingCart, 
  MessageSquare, 
  CheckCircle, 
  DollarSign,
  TrendingUp,
  Clock,
} from 'lucide-react';

// ============================================================================
// Types
// ============================================================================

interface RealTimeData {
  activeAbandonedCarts: number;
  pendingRecoveryMessages: number;
  todayRecovered: number;
  todayRevenue: number;
}

interface MetricsData {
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
}

interface RecoveryMetricsCardsProps {
  realTimeData: RealTimeData | null;
  metricsData: MetricsData | null;
  isLoading: boolean;
}

// ============================================================================
// Component
// ============================================================================

export function RecoveryMetricsCards({
  realTimeData,
  metricsData,
  isLoading,
}: RecoveryMetricsCardsProps) {
  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-4" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-20 mb-1" />
              <Skeleton className="h-3 w-32" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const cards = [
    {
      title: 'Active Abandoned Carts',
      value: realTimeData?.activeAbandonedCarts ?? 0,
      description: `${realTimeData?.pendingRecoveryMessages ?? 0} pending messages`,
      icon: ShoppingCart,
      iconColor: 'text-orange-500',
    },
    {
      title: 'Recovery Rate',
      value: `${(metricsData?.totals.recoveryRate ?? 0).toFixed(1)}%`,
      description: `${metricsData?.totals.cartsRecovered ?? 0} of ${metricsData?.totals.cartsAbandoned ?? 0} carts`,
      icon: TrendingUp,
      iconColor: 'text-blue-500',
    },
    {
      title: 'Revenue Recovered',
      value: `$${(metricsData?.totals.revenueRecovered ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      description: `Avg. order: $${(metricsData?.totals.averageOrderValue ?? 0).toFixed(2)}`,
      icon: DollarSign,
      iconColor: 'text-green-500',
    },
    {
      title: 'Today\'s Recoveries',
      value: realTimeData?.todayRecovered ?? 0,
      description: `$${(realTimeData?.todayRevenue ?? 0).toFixed(2)} today`,
      icon: CheckCircle,
      iconColor: 'text-emerald-500',
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.title}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
            <card.icon className={`h-4 w-4 ${card.iconColor}`} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{card.value}</div>
            <p className="text-xs text-muted-foreground">{card.description}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
