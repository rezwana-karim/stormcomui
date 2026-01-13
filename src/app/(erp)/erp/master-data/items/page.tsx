/**
 * Items List Page
 * Displays pharmaceutical items with search, filter, and actions
 */

import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/get-current-user';
import { ItemService } from '@/lib/services/erp/item.service';
import { ItemsListClient } from './items-list-client';

export const metadata = {
  title: 'Items | ERP Master Data',
  description: 'Manage pharmaceutical items and products',
};

async function getItems(organizationId: string) {
  try {
    const itemService = ItemService.getInstance();
    const result = await itemService.listItems({
      organizationId,
      page: 1,
      perPage: 50,
    });
    return result;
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
