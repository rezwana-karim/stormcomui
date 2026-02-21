/**
 * Revenue Chart Component
 * 
 * Line chart displaying revenue trends over time using Recharts.
 * 
 * @module components/analytics/revenue-chart
 */

'use client';

import { useState, useEffect } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

interface RevenueData {
  date: string;
  revenue: number;
  orders: number;
}

interface RevenueChartProps {
  storeId: string;
  timeRange: string;
}
// Helper to calculate date range from timeRange
function getDateRange(timeRange: string): { from: string; to: string } {
  const to = new Date();
  const from = new Date();
  switch (timeRange) {
    case '7d': from.setDate(to.getDate() - 7); break;
    case '30d': from.setDate(to.getDate() - 30); break;
    case '90d': from.setDate(to.getDate() - 90); break;
    case '1y': from.setFullYear(to.getFullYear() - 1); break;
    default: from.setDate(to.getDate() - 30);
  }
  return {
    from: from.toISOString().split('T')[0],
    to: to.toISOString().split('T')[0],
  };
}

export function RevenueChart({ storeId, timeRange }: RevenueChartProps) {
  const [data, setData] = useState<RevenueData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!storeId) return;
    
    const fetchData = async () => {
      if (!storeId) {
        setLoading(false);
        return;
      }
      
      setLoading(true);
      try {
        const dateRange = getDateRange(timeRange);
        const response = await fetch(`/api/analytics/revenue?storeId=${storeId}&from=${dateRange.from}&to=${dateRange.to}`, {
          credentials: 'include',
        });
        if (!response.ok) throw new Error('Failed to fetch revenue data');
        
        const result = await response.json();
        setData(result.data || []);
      } catch (error) {
        console.error('Revenue chart error:', error);
        setData([]);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [storeId, timeRange]);

  if (loading) {
    return <div className="h-[350px] flex items-center justify-center">Loading chart...</div>;
  }

  if (data.length === 0) {
    return <div className="h-[350px] flex items-center justify-center text-muted-foreground">No data available</div>;
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'BDT',
      minimumFractionDigits: 0,
    }).format(value);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  // Get computed colors for SVG rendering
  const getPrimaryColor = () => {
    if (typeof window === 'undefined') return '#3b82f6';
    // Check if dark mode
    const isDark = document.documentElement.classList.contains('dark');
    // Return appropriate color based on theme
    return isDark ? '#fbbf24' : '#3b82f6'; // amber in dark, blue in light
  };

  const getChartColor2 = () => {
    if (typeof window === 'undefined') return '#06b6d4';
    const isDark = document.documentElement.classList.contains('dark');
    return isDark ? '#34d399' : '#06b6d4'; // emerald in dark, cyan in light
  };

  const primaryColor = getPrimaryColor();
  const chart2Color = getChartColor2();

  return (
    <ResponsiveContainer width="100%" height={350}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
        <XAxis
          dataKey="date"
          tickFormatter={formatDate}
          tick={{ fontSize: 12 }}
        />
        <YAxis
          tickFormatter={formatCurrency}
          tick={{ fontSize: 12 }}
        />
        <Tooltip
          formatter={(value: number, name: string) => {
            if (name === 'Revenue') return [formatCurrency(value as number), 'Revenue'];
            return [value, 'Orders'];
          }}
          labelFormatter={formatDate}
          contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '0.5rem' }}
        />
        <Legend />
        <Line
          type="monotone"
          dataKey="revenue"
          stroke={primaryColor || '#3b82f6'}
          strokeWidth={2}
          dot={false}
          name="Revenue"
        />
        <Line
          type="monotone"
          dataKey="orders"
          stroke={chart2Color || '#06b6d4'}
          strokeWidth={2}
          dot={false}
          name="Orders"
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
