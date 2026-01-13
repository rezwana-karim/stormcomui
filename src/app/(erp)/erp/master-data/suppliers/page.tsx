/**
 * Suppliers List Page
 * Server component that fetches and displays suppliers
 */

import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/get-current-user';
import { SupplierService } from '@/lib/services/erp/supplier.service';
import { SuppliersListClient } from './suppliers-list-client';

export const metadata = {
  title: 'Suppliers | ERP Master Data',
  description: 'Manage supplier information',
};

async function getSuppliers(organizationId: string) {
  try {
    const supplierService = SupplierService.getInstance();
    const result = await supplierService.querySuppliers({
      organizationId,
      page: 1,
      perPage: 50,
    });
    return result;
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
