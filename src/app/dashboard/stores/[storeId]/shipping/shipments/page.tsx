// src/app/dashboard/stores/[storeId]/shipping/shipments/page.tsx
// Pathao Shipments Management Page - View, track, and manage all shipments

import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { ShipmentsClient } from './shipments-client';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';

interface ShipmentsPageProps {
  params: Promise<{ storeId: string }>;
}

export default async function ShipmentsPage({ params }: ShipmentsPageProps) {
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
      pathaoEnabled: true,
      pathaoStoreId: true,
      pathaoStoreName: true,
      pathaoMode: true,
      organization: {
        select: {
          id: true,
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

  const userRole = store.organization.memberships[0]?.role;
  const canViewShipments = isSuperAdmin || ['OWNER', 'ADMIN', 'MEMBER'].includes(userRole);

  if (!canViewShipments) {
    redirect(`/dashboard/stores/${storeId}`);
  }

  // Get shipments stats
  const stats = await prisma.order.groupBy({
    by: ['shippingStatus'],
    where: {
      storeId: store.id,
      pathaoConsignmentId: { not: null },
    },
    _count: true,
  });

  const totalShipments = await prisma.order.count({
    where: {
      storeId: store.id,
      pathaoConsignmentId: { not: null },
    },
  });

  const pendingShipments = await prisma.order.count({
    where: {
      storeId: store.id,
      pathaoConsignmentId: null,
      status: { in: ['PAID', 'PROCESSING'] },
    },
  });

  return (
    <div className="flex-1 space-y-6 p-8 pt-6">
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
            <BreadcrumbLink asChild>
              <Link href={`/dashboard/stores/${store.id}/shipping`}>Shipping</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Shipments</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Pathao Shipments</h2>
          <p className="text-muted-foreground">
            Manage shipments for {store.name}
          </p>
        </div>
      </div>

      <ShipmentsClient
        storeId={store.id}
        organizationId={store.organization.id}
        pathaoEnabled={store.pathaoEnabled}
        pathaoStoreName={store.pathaoStoreName}
        pathaoMode={store.pathaoMode}
        stats={{
          total: totalShipments,
          pending: pendingShipments,
          byStatus: stats.reduce((acc, s) => {
            acc[s.shippingStatus] = s._count;
            return acc;
          }, {} as Record<string, number>),
        }}
      />
    </div>
  );
}
