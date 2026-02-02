/**
 * Facebook Integration Dashboard Page
 * 
 * Main page for managing Facebook Shop integration.
 * Displays connection status, sync stats, and provides integration controls.
 */

import { Suspense } from 'react';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { FacebookDashboard } from '@/components/integrations/facebook/dashboard';
import { AppSidebar } from '@/components/app-sidebar';
import { SiteHeader } from '@/components/site-header';
import {
  SidebarInset,
  SidebarProvider,
} from '@/components/ui/sidebar';

export const metadata = {
  title: 'Facebook Shop Integration | Dashboard',
  description: 'Manage your Facebook Shop integration and sync products',
};

async function getIntegration(userId: string) {
  // Get user's store and Facebook integration
  const membership = await prisma.membership.findFirst({
    where: {
      userId,
      role: { in: ['OWNER', 'ADMIN'] },
    },
    include: {
      organization: {
        include: {
          store: {
            include: {
              facebookIntegration: {
                include: {
                  facebookProducts: {
                    take: 5,
                    orderBy: { lastSyncAt: 'desc' },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  return membership?.organization?.store?.facebookIntegration;
}

export default async function FacebookIntegrationPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect('/login');
  }

  const integration = await getIntegration(session.user.id);

  return (
    <SidebarProvider
      style={{
        '--sidebar-width': 'calc(var(--spacing) * 72)',
        '--header-height': 'calc(var(--spacing) * 12)',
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
                    <h1 className="text-3xl font-bold tracking-tight">
                      Facebook Shop Integration
                    </h1>
                    <p className="text-muted-foreground">
                      Connect your store to Facebook and Instagram Shopping
                    </p>
                  </div>

                  <Suspense fallback={<div>Loading integration status...</div>}>
                    <FacebookDashboard integration={integration} />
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
