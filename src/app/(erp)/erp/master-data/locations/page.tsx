/**
 * Locations Page
 * Tree browser with master-detail pattern
 */

import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/get-current-user';
import { prisma } from '@/lib/prisma';
import { LocationsClient } from './locations-client';

export const metadata = {
  title: 'Locations | ERP Master Data',
  description: 'Browse warehouse locations',
};

async function getLocations(organizationId: string) {
  try {
    // Get all locations with their warehouse information
    const locations = await prisma.erpLocation.findMany({
      where: {
        warehouse: {
          organizationId,
        },
      },
      include: {
        warehouse: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
      },
      orderBy: [
        { warehouse: { name: 'asc' } },
        { code: 'asc' },
      ],
      take: 100,
    });

    return { data: locations };
  } catch (error) {
    console.error('Error fetching locations:', error);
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
