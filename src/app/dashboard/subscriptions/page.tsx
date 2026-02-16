import { Suspense } from 'react';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { SubscriptionBanner } from '@/components/subscription/subscription-banner';
import { PlanSelector } from '@/components/subscription/plan-selector';
import { BillingHistory } from '@/components/subscription/billing-history';
import { CancelSubscriptionDialog } from '@/components/subscription/cancel-dialog';
import type { Metadata } from 'next';
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import {
  SidebarInset,
  SidebarProvider,
} from "@/components/ui/sidebar";

export const metadata: Metadata = {
  title: 'Subscriptions - StormCom',
  description: 'Manage your subscription plans and billing',
};

export default async function SubscriptionsPage() {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    redirect('/login');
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
            <div className="flex flex-col gap-6 py-4 md:gap-8 md:py-6">
              <div className="px-4 lg:px-6 space-y-8">
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-3xl font-bold tracking-tight">Subscriptions</h1>
                    <p className="text-muted-foreground">
                      Manage your subscription plan and billing
                    </p>
                  </div>
                  <CancelSubscriptionDialog />
                </div>

                <Suspense fallback={<div className="animate-pulse h-32 bg-muted rounded-lg" />}>
                  <SubscriptionBanner />
                </Suspense>

                <section aria-labelledby="plans-heading">
                  <h2 id="plans-heading" className="text-xl font-semibold mb-4">
                    Available Plans
                  </h2>
                  <Suspense fallback={<div className="animate-pulse h-64 bg-muted rounded-lg" />}>
                    <PlanSelector />
                  </Suspense>
                </section>

                <section aria-labelledby="billing-heading">
                  <h2 id="billing-heading" className="text-xl font-semibold mb-4">
                    Billing History
                  </h2>
                  <Suspense fallback={<div className="animate-pulse h-40 bg-muted rounded-lg" />}>
                    <BillingHistory />
                  </Suspense>
                </section>
              </div>
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
