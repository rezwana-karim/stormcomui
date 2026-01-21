/**
 * E-commerce Settings & Customization Page
 * 
 * Centralized page for all e-commerce related customizations including
 * category pages, product displays, cart settings, and checkout customization.
 */

import { Suspense } from 'react';
import { Metadata } from 'next';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import prisma from '@/lib/prisma';
import { 
  IconFolder,
  IconShoppingCart,
  IconReceipt,
  IconTruck,
  IconCreditCard,
  IconTag,
  IconArrowRight,
  IconLayout,
} from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { AppSidebar } from '@/components/app-sidebar';
import { SiteHeader } from '@/components/site-header';
import {
  SidebarInset,
  SidebarProvider,
} from '@/components/ui/sidebar';

export const metadata: Metadata = {
  title: 'E-commerce Settings | Website Builder',
  description: 'Customize your e-commerce experience',
};

async function getActiveStore(userId: string) {
  const storeStaff = await prisma.storeStaff.findFirst({
    where: {
      userId,
      isActive: true,
    },
    include: {
      store: {
        select: {
          id: true,
          name: true,
          slug: true,
          storefrontConfig: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  return storeStaff?.store || null;
}

function LoadingSkeleton() {
  return (
    <div className="space-y-8">
      <Skeleton className="h-10 w-64" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <Card key={i}>
            <CardContent className="pt-6">
              <Skeleton className="h-10 w-10 rounded-lg" />
              <Skeleton className="h-6 w-32 mt-4" />
              <Skeleton className="h-4 w-48 mt-2" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

async function EcommerceContent() {
  const session = await getServerSession(authOptions);
  
  if (!session?.user?.id) {
    redirect('/login');
  }

  const store = await getActiveStore(session.user.id);

  // E-commerce customization options
  const ecommerceOptions = [
    {
      title: 'Category Pages',
      description: 'Design product category pages with filters, grids, and quick view modals',
      icon: IconFolder,
      href: store ? `/dashboard/stores/${store.id}/appearance?tab=categories` : '#',
      color: 'bg-teal-500',
      available: !!store,
    },
    {
      title: 'Product Display',
      description: 'Customize how products appear on your homepage and collection pages',
      icon: IconShoppingCart,
      href: store ? `/dashboard/stores/${store.id}/appearance?tab=products` : '#',
      color: 'bg-blue-500',
      available: !!store,
    },
    {
      title: 'Shopping Cart',
      description: 'Configure cart behavior, mini-cart display, and cart page layout',
      icon: IconReceipt,
      href: store ? `/dashboard/stores/${store.id}/appearance?tab=cart` : '#',
      color: 'bg-purple-500',
      available: false,
      badge: 'Coming Soon',
    },
    {
      title: 'Checkout Experience',
      description: 'Customize checkout flow, payment options, and confirmation pages',
      icon: IconCreditCard,
      href: store ? `/dashboard/stores/${store.id}/appearance?tab=checkout` : '#',
      color: 'bg-green-500',
      available: false,
      badge: 'Coming Soon',
    },
    {
      title: 'Shipping & Delivery',
      description: 'Set up shipping zones, rates, and delivery information display',
      icon: IconTruck,
      href: '/dashboard/settings/shipping',
      color: 'bg-orange-500',
      available: false,
      badge: 'Coming Soon',
    },
    {
      title: 'Promotions & Discounts',
      description: 'Configure how discounts, coupons, and sale badges are displayed',
      icon: IconTag,
      href: '/dashboard/coupons',
      color: 'bg-pink-500',
      available: !!store,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">E-commerce Settings</h1>
        <p className="text-muted-foreground mt-1">
          Customize your online store's shopping experience
        </p>
      </div>

      {/* Store Info or Warning */}
      {store ? (
        <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 border-blue-200 dark:border-blue-800">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-blue-500 text-white">
                <IconShoppingCart className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-lg">{store.name}</h3>
                <p className="text-sm text-muted-foreground">
                  Customize your e-commerce features and shopping experience
                </p>
              </div>
              <Button variant="outline" asChild>
                <Link href={`/store/${store.slug}`} target="_blank">
                  View Storefront
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20 border-amber-200 dark:border-amber-800">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-amber-500 text-white">
                <IconLayout className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-lg">No Store Selected</h3>
                <p className="text-sm text-muted-foreground">
                  Create or select a store to customize e-commerce features
                </p>
              </div>
              <Button asChild>
                <Link href="/dashboard/store-request">
                  Create Store
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* E-commerce Options Grid */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Customization Options</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ecommerceOptions.map((option) => (
            <Link 
              key={option.title} 
              href={option.href}
              className={`group ${!option.available ? 'pointer-events-none' : ''}`}
            >
              <Card className={`h-full transition-all ${
                option.available 
                  ? 'hover:shadow-md hover:border-primary/50 group-hover:bg-muted/50' 
                  : 'opacity-60 cursor-not-allowed'
              }`}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className={`w-10 h-10 rounded-lg ${option.color} flex items-center justify-center text-white mb-2`}>
                      <option.icon className="h-5 w-5" />
                    </div>
                    {option.badge && (
                      <span className="text-xs px-2 py-1 rounded-full bg-muted text-muted-foreground font-medium">
                        {option.badge}
                      </span>
                    )}
                  </div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    {option.title}
                    {option.available && (
                      <IconArrowRight className="h-4 w-4 opacity-0 -translate-x-2 transition-all group-hover:opacity-100 group-hover:translate-x-0" />
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>{option.description}</CardDescription>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>

      {/* Additional Info */}
      <Card>
        <CardHeader>
          <CardTitle>E-commerce Best Practices</CardTitle>
          <CardDescription>
            Tips for optimizing your online store
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <span className="text-primary mt-0.5">•</span>
              <span>Use clear category structures and filters to help customers find products quickly</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary mt-0.5">•</span>
              <span>Display high-quality product images with zoom and multiple view options</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary mt-0.5">•</span>
              <span>Make shipping costs and delivery times visible early in the shopping process</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary mt-0.5">•</span>
              <span>Optimize your checkout flow to reduce cart abandonment</span>
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

export default async function EcommercePage() {
  return (
    <SidebarProvider>
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader />
        <main className="flex-1 p-6">
          <Suspense fallback={<LoadingSkeleton />}>
            <EcommerceContent />
          </Suspense>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
