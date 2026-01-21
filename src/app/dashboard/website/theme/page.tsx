/**
 * Website Theme & Colors Page
 * 
 * Customize theme colors, fonts, and layout.
 * Redirects to appearance editor if store exists.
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
  IconArrowRight,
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
import { getAllThemeTemplates } from '@/lib/storefront/theme-templates';

export const metadata: Metadata = {
  title: 'Theme & Colors | Website Builder',
  description: 'Customize your storefront theme and colors',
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
            <Skeleton className="h-32 w-full rounded-t-lg" />
            <CardContent className="pt-4">
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-4 w-48 mt-2" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

async function ThemeContent() {
  const session = await getServerSession(authOptions);
  
  if (!session?.user?.id) {
    redirect('/login');
  }

  const store = await getActiveStore(session.user.id);

  // If user has a store, redirect to the appearance editor
  if (store) {
    redirect(`/dashboard/stores/${store.id}/appearance`);
  }

  const templates = getAllThemeTemplates();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Theme & Colors</h1>
        <p className="text-muted-foreground mt-1">
          Choose a theme and customize colors for your storefront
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
                Create a store to customize your theme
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

      {/* Theme Preview Cards */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Available Themes</h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {templates.map((template) => (
            <Card 
              key={template.id} 
              className="overflow-hidden cursor-not-allowed opacity-75"
            >
              {/* Theme Preview */}
              <div className="h-32 relative">
                <div className="absolute inset-0 flex">
                  <div 
                    className="flex-1 transition-all"
                    style={{ backgroundColor: template.theme.colors.primary }}
                  />
                  <div 
                    className="flex-1 transition-all"
                    style={{ backgroundColor: template.theme.colors.secondary }}
                  />
                  <div 
                    className="flex-1 transition-all"
                    style={{ backgroundColor: template.theme.colors.accent }}
                  />
                </div>
                <div className="absolute inset-0 flex items-end justify-center p-2 bg-gradient-to-t from-black/30 to-transparent">
                  <div className="flex gap-1">
                    {[0, 1, 2].map((i) => (
                      <div 
                        key={i} 
                        className="w-2 h-2 rounded-full bg-white/70"
                      />
                    ))}
                  </div>
                </div>
              </div>

              <CardHeader className="pb-2">
                <CardTitle className="text-lg">{template.name}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>{template.description}</CardDescription>
                <div className="flex gap-2 mt-4">
                  {Object.entries(template.theme.colors).slice(0, 4).map(([key, color]) => (
                    <div
                      key={key}
                      className="w-6 h-6 rounded border"
                      style={{ backgroundColor: color }}
                      title={key}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="text-center py-8">
        <p className="text-muted-foreground mb-4">
          Create a store to customize your theme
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

export default async function ThemePage() {
  return (
    <SidebarProvider>
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader />
        <main className="flex-1 p-6">
          <Suspense fallback={<LoadingSkeleton />}>
            <ThemeContent />
          </Suspense>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
