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
import { getUserStores, getStoreRecoveryStats } from '@/lib/cart-recovery-db';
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
  try {
    const stores = await getUserStores(userId);

    // Get recovery stats for each store
    const storesWithStats = await Promise.all(
      stores.map(async (store) => {
        if (!store) return null;

        const stats = await getStoreRecoveryStats(store.id);

        return {
          ...store,
          stats,
        };
      })
    );

    return storesWithStats.filter((s) => s !== null);
  } catch (error) {
    console.error('Error in getStoresWithRecoveryStats:', error);
    return [];
  }
}

export default async function CartRecoveryPage() {
  try {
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
  } catch (error) {
    console.error('Cart Recovery Page Error:', error);
    return (
      <SidebarProvider>
        <AppSidebar />
        <SiteHeader />
        <SidebarInset>
          <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
            <div className="container mx-auto px-4 py-8">
              <Card>
                <CardHeader>
                  <CardTitle className="text-destructive">Error Loading Cart Recovery</CardTitle>
                  <CardDescription>
                    There was a problem loading the cart recovery dashboard. Please check your database connection and try again.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Error: {error instanceof Error ? error.message : 'Unknown error occurred'}
                  </p>
                  <div className="mt-4">
                    <Button asChild>
                      <Link href="/dashboard">Return to Dashboard</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    );
  }
}
