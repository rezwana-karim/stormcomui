/**
 * Items List Page
 * Displays pharmaceutical items with search, filter, and actions
 */

import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/get-current-user';
import { ItemsListClient } from './items-list-client';

export const metadata = {
  title: 'Items | ERP Master Data',
  description: 'Manage pharmaceutical items and products',
};

async function getItems(_organizationId: string) {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  
  try {
    const response = await fetch(`${baseUrl}/api/erp/items?perPage=50`, {
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      console.error('Failed to fetch items:', response.statusText);
      return { data: [], pagination: { page: 1, perPage: 50, total: 0, totalPages: 0 } };
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching items:', error);
    return { data: [], pagination: { page: 1, perPage: 50, total: 0, totalPages: 0 } };
  }
}

export default async function ItemsPage() {
  const user = await getCurrentUser();

  if (!user?.organizationId) {
    redirect('/dashboard');
  }

  const itemsData = await getItems(user.organizationId);

  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <Suspense fallback={<div>Loading...</div>}>
        <ItemsListClient initialData={itemsData} />
      </Suspense>
    </div>
  );
}
