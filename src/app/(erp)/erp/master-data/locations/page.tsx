/**
 * Locations Page
 * Tree browser with master-detail pattern
 */

import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/get-current-user';
import { LocationsClient } from './locations-client';

export const metadata = {
  title: 'Locations | ERP Master Data',
  description: 'Browse warehouse locations',
};

async function getLocations(_organizationId: string) {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  
  try {
    const response = await fetch(`${baseUrl}/api/erp/master-data/locations?perPage=100`, {
      cache: 'no-store',
    });

    if (!response.ok) {
      return { data: [] };
    }

    return await response.json();
  } catch (_error) {
    return { data: [] };
  }
}

export default async function LocationsPage() {
  const user = await getCurrentUser();

  if (!user?.organizationId) {
    redirect('/dashboard');
  }

  const locationsData = await getLocations(user.organizationId);

  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <Suspense fallback={<div>Loading...</div>}>
        <LocationsClient initialData={locationsData} />
      </Suspense>
    </div>
  );
}
