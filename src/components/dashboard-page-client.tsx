"use client";

// src/components/dashboard-page-client.tsx
// Client wrapper for dashboard with store selector

import { useState } from 'react';
import { StoreSelector } from '@/components/store-selector';
import { AnalyticsDashboard } from '@/components/analytics-dashboard';
import { ChartAreaInteractive } from "@/components/chart-area-interactive";
import { DataTable } from "@/components/data-table";
import { Card, CardContent } from '@/components/ui/card';
import { SubscriptionRenewalModal } from '@/components/subscription/subscription-renewal-modal';
import { TrialExpirationGuard } from '@/components/subscription/trial-expiration-guard';
import { GracePeriodGuard } from '@/components/subscription/grace-period-guard';

import data from "@/app/dashboard/data.json";

interface DashboardPageClientProps {
  isSuperAdmin: boolean;
}

export function DashboardPageClient({ isSuperAdmin }: DashboardPageClientProps) {
  const [storeId, setStoreId] = useState<string>('');

  return (
    <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
      {/* Trial Expiration Guard - Blocks access if trial expired (not for super admins) */}
      {storeId && !isSuperAdmin && <TrialExpirationGuard storeId={storeId} />}
      
      {/* Grace Period Guard - Shows payment reminder popup during grace period (not for super admins) */}
      {storeId && !isSuperAdmin && <GracePeriodGuard storeId={storeId} />}
      
      {/* Subscription Renewal Modal - Shows when subscription needs attention (not for super admins) */}
      {storeId && !isSuperAdmin && <SubscriptionRenewalModal storeId={storeId} />}
      
      {/* Store Selector */}
      <div className="flex items-center gap-4 px-4 lg:px-6">
        <label className="text-sm font-medium">Store:</label>
        <StoreSelector onStoreChange={setStoreId} />
      </div>

      {storeId ? (
        <>
          {/* Analytics Cards */}
          <AnalyticsDashboard storeId={storeId} />
          
          {/* Chart */}
          <div className="px-4 lg:px-6">
            <ChartAreaInteractive />
          </div>
          
          {/* Data Table */}
          <DataTable data={data} />
        </>
      ) : (
        <div className="px-4 lg:px-6">
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-sm text-muted-foreground">
                Select a store to view dashboard analytics
              </p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
