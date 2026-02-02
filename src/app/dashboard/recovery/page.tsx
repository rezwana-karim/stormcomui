/**
 * Cart Recovery Landing Page
 * 
 * Shows cart recovery overview for all stores with quick access
 * to individual store recovery dashboards.
 * 
 * @module app/dashboard/recovery/page
 */

import { Suspense } from 'react';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import {
  SidebarInset,
  SidebarProvider,
} from "@/components/ui/sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, TrendingUp, DollarSign, Package } from "lucide-react";

export const metadata = {
  title: 'Cart Recovery | StormCom',
  description: 'Abandoned cart recovery dashboard and analytics',
};

async function getStoresWithRecoveryStats(userId: string) {
  // Get user's accessible stores via organization memberships
  const memberships = await prisma.membership.findMany({
    where: { userId },
    include: {
      organization: {
        include: {
          store: true,
        },
      },
    },
  });

  const stores = memberships
    .map((m) => m.organization.store)
    .filter((store) => store !== null);

  // Get recovery stats for each store
  const storesWithStats = await Promise.all(
    stores.map(async (store) => {
      if (!store) return null;

      // Get recent abandoned carts count
      const abandonedCount = await prisma.cart.count({
        where: {
          storeId: store.id,
          status: 'ABANDONED',
          abandonedAt: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
          },
        },
      });

      // Get recovered carts count
      const recoveredCount = await prisma.cart.count({
        where: {
          storeId: store.id,
          status: 'RECOVERED',
          recoveredAt: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
          },
        },
      });

      // Get total recovery revenue
      const recoveredCarts = await prisma.cart.findMany({
        where: {
          storeId: store.id,
          status: 'RECOVERED',
          recoveredAt: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
          },
        },
        select: {
          totalValue: true,
        },
      });

      const totalRevenue = recoveredCarts.reduce((sum, cart) => sum + cart.totalValue, 0);

      // Check if recovery is enabled
      const recoveryConfig = await prisma.vendorRecoveryConfig.findUnique({
        where: { storeId: store.id },
      });

      return {
        ...store,
        stats: {
          abandoned: abandonedCount,
          recovered: recoveredCount,
          revenue: totalRevenue,
          recoveryRate: abandonedCount > 0 ? (recoveredCount / abandonedCount) * 100 : 0,
          isEnabled: recoveryConfig?.isEnabled ?? false,
        },
      };
    })
  );

  return storesWithStats.filter((s) => s !== null);
}

export default async function CartRecoveryPage() {
  const session = await getServerSession(authOptions);
  
  if (!session?.user?.id) {
    redirect('/login');
  }

  const stores = await getStoresWithRecoveryStats(session.user.id);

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
                <div className="flex flex-col gap-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h1 className="text-3xl font-bold tracking-tight">Cart Recovery</h1>
                      <p className="text-muted-foreground mt-2">
                        Monitor and manage abandoned cart recovery across all your stores
                      </p>
                    </div>
                  </div>

                  {stores.length === 0 ? (
                    <Card>
                      <CardContent className="py-12">
                        <div className="flex flex-col items-center justify-center text-center">
                          <Package className="h-12 w-12 text-muted-foreground mb-4" />
                          <h3 className="text-lg font-semibold mb-2">No Stores Found</h3>
                          <p className="text-sm text-muted-foreground mb-4">
                            Create a store to start using cart recovery features
                          </p>
                          <Button asChild>
                            <Link href="/dashboard/stores">Go to Stores</Link>
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                      {stores.map((store) => (
                        <Card key={store.id} className="relative overflow-hidden">
                          <CardHeader className="pb-3">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <CardTitle className="text-lg">{store.name}</CardTitle>
                                <CardDescription className="text-xs mt-1">
                                  {store.subdomain || 'No subdomain'}
                                </CardDescription>
                              </div>
                              <Badge variant={store.stats.isEnabled ? "default" : "secondary"}>
                                {store.stats.isEnabled ? "Enabled" : "Disabled"}
                              </Badge>
                            </div>
                          </CardHeader>
                          <CardContent className="space-y-4">
                            {/* Stats Grid */}
                            <div className="grid grid-cols-2 gap-3">
                              <div className="flex flex-col gap-1">
                                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                  <ShoppingCart className="h-3.5 w-3.5" />
                                  <span>Abandoned</span>
                                </div>
                                <div className="text-2xl font-bold">
                                  {store.stats.abandoned}
                                </div>
                              </div>

                              <div className="flex flex-col gap-1">
                                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                  <TrendingUp className="h-3.5 w-3.5" />
                                  <span>Recovered</span>
                                </div>
                                <div className="text-2xl font-bold">
                                  {store.stats.recovered}
                                </div>
                              </div>

                              <div className="flex flex-col gap-1">
                                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                  <DollarSign className="h-3.5 w-3.5" />
                                  <span>Revenue</span>
                                </div>
                                <div className="text-xl font-bold">
                                  ${store.stats.revenue.toFixed(2)}
                                </div>
                              </div>

                              <div className="flex flex-col gap-1">
                                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                  <TrendingUp className="h-3.5 w-3.5" />
                                  <span>Rate</span>
                                </div>
                                <div className="text-xl font-bold">
                                  {store.stats.recoveryRate.toFixed(1)}%
                                </div>
                              </div>
                            </div>

                            {/* View Details Button */}
                            <Button asChild className="w-full" variant="outline">
                              <Link href={`/dashboard/stores/${store.id}/recovery`}>
                                View Recovery Dashboard
                              </Link>
                            </Button>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}

                  {/* Info Card */}
                  <Card className="bg-muted/50">
                    <CardHeader>
                      <CardTitle className="text-base">About Cart Recovery</CardTitle>
                    </CardHeader>
                    <CardContent className="text-sm text-muted-foreground space-y-2">
                      <p>
                        Cart recovery helps you automatically re-engage customers who abandoned their shopping carts.
                      </p>
                      <ul className="list-disc list-inside space-y-1 ml-2">
                        <li>Send recovery messages via Facebook Messenger, Email, or SMS</li>
                        <li>Configure custom abandonment timeouts per store</li>
                        <li>Offer automatic discounts to incentivize completion</li>
                        <li>Track performance with detailed analytics</li>
                        <li>Integrate with Meta Pixel for retargeting campaigns</li>
                      </ul>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
