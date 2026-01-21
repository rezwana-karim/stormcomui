/**
 * Website Customization Page
 * 
 * Unified editor for customizing storefront sections.
 * Redirects to the store appearance page if a store is selected.
 */

import { Suspense } from 'react';
import { Metadata } from 'next';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import prisma from '@/lib/prisma';
import { 
  IconPalette,
  IconLayout,
  IconPhoto,
  IconShoppingCart,
  IconStar,
  IconMail,
  IconBrandFacebook,
  IconArrowRight,
  IconFolder,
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
  title: 'Customize Website | Website Builder',
  description: 'Customize your storefront sections and content',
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

async function CustomizeContent() {
  const session = await getServerSession(authOptions);
  
  if (!session?.user?.id) {
    redirect('/login');
  }

  const store = await getActiveStore(session.user.id);

  // If user has a store, redirect to the appearance editor
  if (store) {
    redirect(`/dashboard/stores/${store.id}/appearance`);
  }

  // Section editors available
  const sections = [
    {
      title: 'Hero Section',
      description: 'Customize the main banner with title, subtitle, and call-to-action',
      icon: IconPhoto,
      href: '#hero',
      color: 'bg-blue-500',
    },
    {
      title: 'Theme & Colors',
      description: 'Adjust colors, fonts, and overall theme settings',
      icon: IconPalette,
      href: '/dashboard/website/theme',
      color: 'bg-purple-500',
    },
    {
      title: 'Category Pages',
      description: 'Design product category pages with filters, grids, and quick view',
      icon: IconFolder,
      href: '#categories',
      color: 'bg-teal-500',
    },
    {
      title: 'Featured Products',
      description: 'Configure how products are displayed on the homepage',
      icon: IconShoppingCart,
      href: '#products',
      color: 'bg-green-500',
    },
    {
      title: 'Trust Badges',
      description: 'Add shipping, security, and guarantee badges',
      icon: IconStar,
      href: '#badges',
      color: 'bg-orange-500',
    },
    {
      title: 'Newsletter',
      description: 'Set up email subscription form settings',
      icon: IconMail,
      href: '#newsletter',
      color: 'bg-pink-500',
    },
    {
      title: 'Footer',
      description: 'Configure footer links, social media, and copyright',
      icon: IconBrandFacebook,
      href: '#footer',
      color: 'bg-slate-500',
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Customize Your Website</h1>
        <p className="text-muted-foreground mt-1">
          Edit sections and content to personalize your storefront
        </p>
      </div>

      {/* No Store Warning */}
      <Card className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20 border-amber-200 dark:border-amber-800">
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-lg bg-amber-500 text-white">
              <IconLayout className="h-6 w-6" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-lg">No Store Selected</h3>
              <p className="text-sm text-muted-foreground">
                Create or select a store to start customizing your website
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

      {/* Section Cards */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Available Sections</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map((section) => (
            <Card 
              key={section.title} 
              className="cursor-not-allowed opacity-60"
            >
              <CardHeader>
                <div className={`w-10 h-10 rounded-lg ${section.color} flex items-center justify-center text-white mb-2`}>
                  <section.icon className="h-5 w-5" />
                </div>
                <CardTitle className="text-lg flex items-center gap-2">
                  {section.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>{section.description}</CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="text-center py-8">
        <p className="text-muted-foreground mb-4">
          Create a store to unlock all customization features
        </p>
        <Button asChild size="lg">
          <Link href="/dashboard/store-request">
            Get Started
            <IconArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </div>
    </div>
  );
}

export default async function CustomizePage() {
  return (
    <SidebarProvider>
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader />
        <main className="flex-1 p-6">
          <Suspense fallback={<LoadingSkeleton />}>
            <CustomizeContent />
          </Suspense>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
