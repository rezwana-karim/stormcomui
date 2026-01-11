/**
 * Warehouses List Page
 * Displays warehouses with inline create capability
 */

import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/get-current-user';
import { WarehousesClient } from './warehouses-client';

export const metadata = {
  title: 'Warehouses | ERP Master Data',
  description: 'Manage warehouse locations',
};

async function getWarehouses(_organizationId: string) {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  
  try {
    const response = await fetch(`${baseUrl}/api/erp/master-data/warehouses?perPage=50`, {
      cache: 'no-store',
    });

    if (!response.ok) {
      return { data: [], pagination: { page: 1, perPage: 50, total: 0, totalPages: 0 } };
    }

    return await response.json();
  } catch (_error) {
    return { data: [], pagination: { page: 1, perPage: 50, total: 0, totalPages: 0 } };
  }
}

export default async function WarehousesPage() {
  const user = await getCurrentUser();

  if (!user?.organizationId) {
    redirect('/dashboard');
  }

  const warehousesData = await getWarehouses(user.organizationId);

  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <Suspense fallback={<div>Loading...</div>}>
        <WarehousesClient initialData={warehousesData} />
      </Suspense>
    </div>
  );
}
