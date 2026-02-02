/**
 * Recovery Dashboard Page
 * 
 * Main dashboard for abandoned cart recovery analytics and configuration.
 * 
 * @module app/dashboard/stores/[storeId]/recovery/page
 */

import { Suspense } from 'react';
import { Metadata } from 'next';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { RecoveryDashboard } from './_components/recovery-dashboard';
import { Skeleton } from '@/components/ui/skeleton';

export const metadata: Metadata = {
  title: 'Cart Recovery | Dashboard',
  description: 'Manage abandoned cart recovery campaigns and analytics',
};

interface PageProps {
  params: Promise<{
    storeId: string;
  }>;
}

async function getStoreAccess(storeId: string, userId: string) {
  // First check membership access
  const membership = await prisma.membership.findFirst({
    where: {
      userId,
      organization: {
        store: {
          id: storeId,
        },
      },
      role: { in: ['OWNER', 'ADMIN'] },
    },
    include: {
      organization: {
        include: {
          store: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  });

  if (!membership) return null;

  // Fetch VendorRecoveryConfig separately (not a relation on Store)
  const config = await prisma.vendorRecoveryConfig.findUnique({
    where: { storeId },
  });

  // Fetch FacebookIntegration separately
  const fbIntegration = await prisma.facebookIntegration.findFirst({
    where: { storeId },
    select: {
      id: true,
      pageId: true,
      pageName: true,
    },
  });

  return {
    membership,
    config,
    fbIntegration,
    store: membership.organization.store,
  };
}

export default async function RecoveryPage({ params }: PageProps) {
  const session = await getServerSession(authOptions);
  
  if (!session?.user?.id) {
    redirect('/login');
  }

  const { storeId } = await params;
  const access = await getStoreAccess(storeId, session.user.id);

  if (!access || !access.store) {
    redirect('/dashboard');
  }

  const hasMessenger = access.fbIntegration != null;

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Cart Recovery</h1>
        <p className="text-muted-foreground">
          Recover abandoned carts and increase revenue with automated messaging
        </p>
      </div>

      <Suspense fallback={<DashboardSkeleton />}>
        <RecoveryDashboard 
          storeId={storeId}
          storeName={access.store.name}
          config={access.config}
          hasMessenger={hasMessenger}
          messengerPage={access.fbIntegration || null}
        />
      </Suspense>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-80 rounded-xl" />
      <Skeleton className="h-64 rounded-xl" />
    </div>
  );
}
