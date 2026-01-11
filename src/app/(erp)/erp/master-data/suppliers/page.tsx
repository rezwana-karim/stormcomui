/**
 * Suppliers List Page
 * Server component that fetches and displays suppliers
 */

import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/get-current-user';
import { SuppliersListClient } from './suppliers-list-client';

export const metadata = {
  title: 'Suppliers | ERP Master Data',
  description: 'Manage supplier information',
};

async function getSuppliers(_organizationId: string) {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  
  try {
    const response = await fetch(`${baseUrl}/api/erp/master-data/suppliers?perPage=50`, {
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      console.error('Failed to fetch suppliers:', response.statusText);
      return { data: [], pagination: { page: 1, perPage: 50, total: 0, totalPages: 0 } };
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching suppliers:', error);
    return { data: [], pagination: { page: 1, perPage: 50, total: 0, totalPages: 0 } };
  }
}

export default async function SuppliersPage() {
  const user = await getCurrentUser();

  if (!user?.organizationId) {
    redirect('/dashboard');
  }

  const suppliersData = await getSuppliers(user.organizationId);

  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <Suspense fallback={<div>Loading...</div>}>
        <SuppliersListClient initialData={suppliersData} />
      </Suspense>
    </div>
  );
}
