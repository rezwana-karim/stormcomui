// src/app/dashboard/stores/[storeId]/shipping/page.tsx
// Pathao Courier Settings Configuration Page

import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { PathaoSettingsForm } from './pathao-settings-form';

interface PathaoSettingsPageProps {
  params: Promise<{ storeId: string }>;
}

export default async function PathaoSettingsPage({ params }: PathaoSettingsPageProps) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    redirect('/login');
  }

  const { storeId } = await params;

  // Verify user has access to this store
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: {
      id: true,
      name: true,
      organizationId: true,
      pathaoClientId: true,
      pathaoClientSecret: true,
      pathaoRefreshToken: true,
      pathaoStoreId: true,
      pathaoMode: true,
      organization: {
        select: {
          memberships: {
            where: { userId: session.user.id },
            select: { role: true },
          },
        },
      },
    },
  });

  if (!store || store.organization.memberships.length === 0) {
    redirect('/dashboard');
  }

  // Check if user is also store staff
  const isStoreStaff = await prisma.storeStaff.findUnique({
    where: {
      userId_storeId: {
        userId: session.user.id,
        storeId: store.id,
      },
      isActive: true,
    },
  });

  // Only allow OWNER, ADMIN, or STORE_ADMIN to configure Pathao
  const userRole = store.organization.memberships[0]?.role;
  const canManageShipping = 
    userRole === 'OWNER' || 
    userRole === 'ADMIN' || 
    isStoreStaff?.role === 'STORE_ADMIN';

  if (!canManageShipping) {
    redirect(`/dashboard/stores/${storeId}`);
  }

  const pathaoSettings = {
    clientId: store.pathaoClientId || '',
    clientSecret: store.pathaoClientSecret || '',
    refreshToken: store.pathaoRefreshToken || '',
    storeId: store.pathaoStoreId?.toString() || '',
    mode: store.pathaoMode || 'sandbox',
  };

  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Shipping Configuration</h2>
          <p className="text-muted-foreground">
            Configure Pathao Courier integration for {store.name}
          </p>
        </div>
      </div>

      <div className="grid gap-4">
        <PathaoSettingsForm 
          storeId={store.id} 
          storeName={store.name}
          initialSettings={pathaoSettings} 
        />
      </div>
    </div>
  );
}
