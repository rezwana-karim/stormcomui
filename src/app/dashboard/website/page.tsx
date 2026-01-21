/**
 * Website Builder Dashboard - Main Page
 * 
 * Landing page for the website builder feature.
 * Shows quick actions and recent activity.
 */

import { Suspense } from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import prisma from '@/lib/prisma';
import { 
  IconLayout,
  IconPalette,
  IconEye,
  IconTemplate,
  IconBrush,
  IconDeviceDesktop,
  IconArrowRight,
  IconFolder,
  IconShoppingBag,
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
  title: 'Website Builder | Dashboard',
  description: 'Build and customize your storefront website',
};

async function getActiveStore(userId: string) {
  // Get the first store the user has access to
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

function LoadingCard() {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-4 w-48" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-24 w-full" />
      </CardContent>
    </Card>
  );
}

async function WebsiteBuilderContent() {
  const session = await getServerSession(authOptions);
  
  if (!session?.user?.id) {
    redirect('/login');
  }

  const store = await getActiveStore(session.user.id);

  const quickActions = [
    {
      title: 'Choose Template',
      description: 'Browse templates organized by category',
      href: '/dashboard/website/templates',
      icon: IconTemplate,
      color: 'bg-blue-500',
    },
    {
      title: 'E-commerce',
      description: 'Customize categories, products, and cart',
      href: '/dashboard/website/ecommerce',
      icon: IconShoppingBag,
      color: 'bg-emerald-500',
    },
    {
      title: 'Customize Theme',
      description: 'Edit colors, fonts, and layout',
      href: store ? `/dashboard/stores/${store.id}/appearance` : '/dashboard/website/theme',
      icon: IconPalette,
      color: 'bg-purple-500',
    },
    {
      title: 'Edit Sections',
      description: 'Manage hero, products, and content',
      href: '/dashboard/website/customize',
      icon: IconBrush,
      color: 'bg-green-500',
    },
    {
      title: 'Preview Site',
      description: 'See how your storefront looks',
      href: store ? `/store/${store.slug}` : '/dashboard/website/preview',
      icon: IconEye,
      color: 'bg-orange-500',
      external: true,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Website Builder</h1>
          <p className="text-muted-foreground mt-1">
            Design and customize your storefront in minutes
          </p>
        </div>
        {store && (
          <Button asChild>
            <Link href={`/store/${store.slug}`} target="_blank">
              <IconEye className="mr-2 h-4 w-4" />
              View Live Site
            </Link>
          </Button>
        )}
      </div>

      {/* Current Store Info */}
      {store ? (
        <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 border-blue-200 dark:border-blue-800">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-blue-500 text-white">
                <IconDeviceDesktop className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-lg">{store.name}</h3>
                <p className="text-sm text-muted-foreground">
                  {store.storefrontConfig ? 'Customized storefront' : 'Default template applied'}
                </p>
              </div>
              <Button variant="outline" asChild>
                <Link href="/dashboard/stores">
                  Switch Store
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
                  Create or select a store to start building your website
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

      {/* Quick Actions */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quickActions.map((action) => (
            <Link 
              key={action.title} 
              href={action.href}
              target={action.external ? '_blank' : undefined}
              className="group"
            >
              <Card className="h-full transition-all hover:shadow-md hover:border-primary/50 group-hover:bg-muted/50">
                <CardHeader className="pb-2">
                  <div className={`w-10 h-10 rounded-lg ${action.color} flex items-center justify-center text-white mb-2`}>
                    <action.icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    {action.title}
                    <IconArrowRight className="h-4 w-4 opacity-0 -translate-x-2 transition-all group-hover:opacity-100 group-hover:translate-x-0" />
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>{action.description}</CardDescription>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>

      {/* Getting Started Guide */}
      <Card>
        <CardHeader>
          <CardTitle>Getting Started</CardTitle>
          <CardDescription>
            Follow these steps to set up your storefront
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ol className="space-y-4">
            <li className="flex items-start gap-4">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
                1
              </div>
              <div>
                <h4 className="font-medium">Choose a Template</h4>
                <p className="text-sm text-muted-foreground">
                  Browse our collection of professionally designed templates organized by industry
                </p>
              </div>
            </li>
            <li className="flex items-start gap-4">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
                2
              </div>
              <div>
                <h4 className="font-medium">Customize Your Design</h4>
                <p className="text-sm text-muted-foreground">
                  Adjust colors, fonts, and layout to match your brand identity
                </p>
              </div>
            </li>
            <li className="flex items-start gap-4">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
                3
              </div>
              <div>
                <h4 className="font-medium">Add Your Products</h4>
                <p className="text-sm text-muted-foreground">
                  Upload products, set prices, and organize them into categories
                </p>
              </div>
            </li>
            <li className="flex items-start gap-4">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
                4
              </div>
              <div>
                <h4 className="font-medium">Preview and Launch</h4>
                <p className="text-sm text-muted-foreground">
                  Preview your storefront and publish it when you&apos;re ready
                </p>
              </div>
            </li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}

export default async function WebsiteBuilderPage() {
  return (
    <SidebarProvider>
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader />
        <main className="flex-1 p-6">
          <Suspense fallback={
            <div className="space-y-8">
              <Skeleton className="h-10 w-64" />
              <LoadingCard />
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[1, 2, 3, 4].map((i) => (
                  <LoadingCard key={i} />
                ))}
              </div>
            </div>
          }>
            <WebsiteBuilderContent />
          </Suspense>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
