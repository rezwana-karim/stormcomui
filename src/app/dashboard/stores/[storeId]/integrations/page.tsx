/**
 * Store Integrations Page
 * 
 * Manage payment gateways and third-party integrations for a specific store.
 */

import { Suspense } from 'react';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import {
  SidebarInset,
  SidebarProvider,
} from "@/components/ui/sidebar";
import { StoreIntegrationsList } from '@/components/integrations/store-integrations-list';

export const metadata = {
  title: 'Integrations | Store Settings',
  description: 'Manage payment gateways and third-party integrations',
};

interface PageProps {
  params: Promise<{ storeId: string }>;
}

export default async function StoreIntegrationsPage({ params }: PageProps) {
  const session = await getServerSession(authOptions);
  const { storeId } = await params;

  if (!session?.user?.id) {
    redirect('/login');
  }

  // Check if user is owner or admin via organization membership
  const membership = await prisma.membership.findFirst({
    where: {
      userId: session.user.id,
      role: { in: ['OWNER', 'ADMIN'] },
      organization: {
        store: { id: storeId }
      }
    },
  });

  if (!membership) {
    redirect('/dashboard/stores');
  }

  // Fetch store details
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: {
      id: true,
      name: true,
      slug: true,
      bkashEnabled: true,
      bkashSandboxMode: true,
      bkashConfiguredAt: true,
    },
  });

  if (!store) {
    redirect('/dashboard/stores');
  }

  return (
    <SidebarProvider
      style={{
        "--sidebar-width": "calc(var(--spacing) * 72)",
        "--header-height": "calc(var(--spacing) * 12)",
      } as React.CSSProperties}
    >
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader />
        <div className="flex flex-1 flex-col">
          <div className="@container/main flex flex-1 flex-col gap-2">
            <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
              <div className="px-4 lg:px-6">
                <div className="space-y-6">
                  <div>
                    <h1 className="text-3xl font-bold tracking-tight">Integrations</h1>
                    <p className="text-muted-foreground">
                      Manage payment gateways and third-party integrations for {store.name}
                    </p>
                  </div>

                  <Suspense fallback={<div>Loading integrations...</div>}>
                    <StoreIntegrationsList store={store} />
                  </Suspense>
                </div>
              </div>
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
