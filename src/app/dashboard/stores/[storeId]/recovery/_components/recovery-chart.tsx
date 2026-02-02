'use client';

/**
 * Recovery Chart Component
 * 
 * Displays recovery trend over time using shadcn/ui charts.
 * 
 * @module components/recovery-chart
 */

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import {
  Area,
  AreaChart,
  CartesianGrid,
  XAxis,
  YAxis,
  ResponsiveContainer,
} from 'recharts';

// ============================================================================
// Types
// ============================================================================

interface TrendData {
  date: string;
  cartsAbandoned: number;
  cartsRecovered: number;
  revenueRecovered: number;
  recoveryRate: number;
}

interface RecoveryChartProps {
  data: TrendData[];
}

// ============================================================================
// Chart Config
// ============================================================================

const chartConfig = {
  cartsAbandoned: {
    label: 'Abandoned',
    color: 'hsl(var(--chart-1))',
  },
  cartsRecovered: {
    label: 'Recovered',
    color: 'hsl(var(--chart-2))',
  },
} satisfies ChartConfig;

// ============================================================================
// Component
// ============================================================================

export function RecoveryChart({ data }: RecoveryChartProps) {
  // Format data for display
  const formattedData = data.map((item) => ({
    ...item,
    // Format date as short month + day
    dateLabel: new Date(item.date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    }),
  }));

  if (formattedData.length === 0) {
    return (
      <div className="flex h-80 items-center justify-center text-muted-foreground">
        No data available
      </div>
    );
  }

  return (
    <ChartContainer config={chartConfig} className="h-80 w-full">
      <AreaChart
        data={formattedData}
        margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
      >
        <defs>
          <linearGradient id="colorAbandoned" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.3} />
            <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="colorRecovered" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.3} />
            <stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis
          dataKey="dateLabel"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          className="text-xs"
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          className="text-xs"
        />
        <ChartTooltip
          content={
            <ChartTooltipContent
              className="w-48"
              formatter={(value, name) => (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">
                    {name === 'cartsAbandoned' ? 'Abandoned' : 'Recovered'}
                  </span>
                  <span className="font-mono font-medium">{value}</span>
                </div>
              )}
            />
          }
        />
        <Area
          type="monotone"
          dataKey="cartsAbandoned"
          stroke="hsl(var(--chart-1))"
          fillOpacity={1}
          fill="url(#colorAbandoned)"
          strokeWidth={2}
        />
        <Area
          type="monotone"
          dataKey="cartsRecovered"
          stroke="hsl(var(--chart-2))"
          fillOpacity={1}
          fill="url(#colorRecovered)"
          strokeWidth={2}
        />
      </AreaChart>
    </ChartContainer>
  );
}
