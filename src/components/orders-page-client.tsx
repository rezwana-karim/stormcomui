"use client";

// src/components/orders-page-client.tsx
// Client wrapper for orders page

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { StoreSelector } from '@/components/store-selector';
import { Skeleton } from '@/components/ui/skeleton';

const OrdersTable = dynamic(
  () => import('@/components/orders-table').then(mod => mod.OrdersTable),
  {
    loading: () => (
      <div className="space-y-4">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-[400px] w-full" />
        <Skeleton className="h-10 w-64" />
      </div>
    ),
  }
);

export function OrdersPageClient() {
  const [storeId, setStoreId] = useState<string>('');

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <label className="text-sm font-medium">Store:</label>
        <StoreSelector onStoreChange={setStoreId} />
        {storeId && (
          <p className="text-xs text-muted-foreground">
            💡 Invoice buttons are in each order row
          </p>
        )}
      </div>

      {storeId ? (
        <OrdersTable storeId={storeId} />
      ) : (
        <div className="rounded-lg border bg-card p-12 text-center">
          <p className="text-sm text-muted-foreground">
            Select a store to view orders
          </p>
          <p className="text-xs text-muted-foreground mt-2">
            Once a store is selected, you&apos;ll see an &ldquo;Invoice&rdquo; button for each order
          </p>
        </div>
      )}
    </div>
  );
}
