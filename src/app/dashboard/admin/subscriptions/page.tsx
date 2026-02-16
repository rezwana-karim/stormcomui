import { Suspense } from 'react';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { RevenueOverview } from '@/components/subscription/admin/revenue-overview';
import { SubscriptionsTable } from '@/components/subscription/admin/subscriptions-table';
import { PlanManagement } from '@/components/subscription/admin/plan-management';
import { AppSidebar } from '@/components/app-sidebar';
import { SiteHeader } from '@/components/site-header';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import type { Metadata } from 'next';
import type { CSSProperties } from 'react';

export const metadata: Metadata = {
  title: 'Subscription Management - Admin',
  description: 'Manage subscription plans, monitor revenue, and oversee all store subscriptions.',
};

export default async function AdminSubscriptionsPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect('/login');
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { isSuperAdmin: true },
  });

  if (!user?.isSuperAdmin) {
    redirect('/dashboard');
  }

  return (
    <SidebarProvider
      style={
        {
          '--sidebar-width': 'calc(var(--spacing) * 72)',
          '--header-height': 'calc(var(--spacing) * 12)',
        } as CSSProperties
      }
    >
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader />
        <div className="flex flex-1 flex-col">
          <div className="@container/main flex flex-1 flex-col gap-2">
            <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
              <div className="px-4 lg:px-6">
                <div className="flex-1 space-y-6">
                  <div>
                    <h1 className="text-3xl font-bold tracking-tight">Subscription Management</h1>
                    <p className="text-muted-foreground mt-1">
                      Monitor revenue, manage plans, and oversee store subscriptions.
                    </p>
                  </div>

                  <Tabs defaultValue="overview" className="space-y-4">
                    <TabsList>
                      <TabsTrigger value="overview">Revenue Overview</TabsTrigger>
                      <TabsTrigger value="subscriptions">Subscriptions</TabsTrigger>
                      <TabsTrigger value="plans">Plans</TabsTrigger>
                    </TabsList>

                    <TabsContent value="overview" className="space-y-4">
                      <Suspense fallback={<OverviewSkeleton />}>
                        <RevenueOverview />
                      </Suspense>
                    </TabsContent>

                    <TabsContent value="subscriptions" className="space-y-4">
                      <Suspense fallback={<TableSkeleton />}>
                        <SubscriptionsTable />
                      </Suspense>
                    </TabsContent>

                    <TabsContent value="plans" className="space-y-4">
                      <Suspense fallback={<TableSkeleton />}>
                        <PlanManagement />
                      </Suspense>
                    </TabsContent>
                  </Tabs>
                </div>
              </div>
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

function OverviewSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading revenue overview">
      <div className="grid gap-4 md:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-28 w-full rounded-lg" />
        ))}
      </div>
      <Skeleton className="h-64 w-full rounded-lg" />
    </div>
  );
}

function TableSkeleton() {
  return (
    <div className="space-y-3" role="status" aria-label="Loading data">
      <Skeleton className="h-10 w-64" />
      {[1, 2, 3, 4, 5].map((i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}
