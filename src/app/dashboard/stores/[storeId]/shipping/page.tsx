// src/app/dashboard/stores/[storeId]/shipping/page.tsx
// Pathao Courier Settings Configuration Page

import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { PathaoSettingsForm } from './pathao-settings-form';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';

interface PathaoSettingsPageProps {
  params: Promise<{ storeId: string }>;
}

export default async function PathaoSettingsPage({ params }: PathaoSettingsPageProps) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    redirect('/login');
  }

  const { storeId } = await params;

  // Check if user is a Super Admin
  const currentUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { isSuperAdmin: true },
  });
  const isSuperAdmin = currentUser?.isSuperAdmin ?? false;

  // Verify store exists and get user's access level
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: {
      id: true,
      name: true,
      organizationId: true,
      pathaoClientId: true,
      pathaoClientSecret: true,
      pathaoUsername: true,
      pathaoPassword: true,
      pathaoRefreshToken: true,
      pathaoStoreId: true,
      pathaoStoreName: true,
      pathaoMode: true,
      pathaoEnabled: true,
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

  // Super admins can access any store; regular users need membership
  if (!store || (!isSuperAdmin && store.organization.memberships.length === 0)) {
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

  // Only allow Super Admin, OWNER, ADMIN, or STORE_ADMIN to configure Pathao
  const userRole = store.organization.memberships[0]?.role;
  const canManageShipping = 
    isSuperAdmin ||
    userRole === 'OWNER' || 
    userRole === 'ADMIN' || 
    isStoreStaff?.role === 'STORE_ADMIN';

  if (!canManageShipping) {
    redirect(`/dashboard/stores/${storeId}`);
  }

  const pathaoSettings = {
    clientId: store.pathaoClientId || '',
    clientSecret: store.pathaoClientSecret || '',
    username: store.pathaoUsername || '',
    password: store.pathaoPassword || '',
    refreshToken: store.pathaoRefreshToken || '',
    storeId: store.pathaoStoreId?.toString() || '',
    storeName: store.pathaoStoreName || '',
    mode: store.pathaoMode || 'sandbox',
    enabled: store.pathaoEnabled || false,
  };

  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      {/* Breadcrumb Navigation */}
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/dashboard">Dashboard</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/dashboard/stores">Stores</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href={`/dashboard/stores/${store.id}/shipping`}>{store.name}</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Shipping Settings</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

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
