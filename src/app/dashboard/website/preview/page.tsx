/**
 * Website Preview Page
 * 
 * Live preview of the storefront with device size switching.
 * Uses client-side store selection.
 */

import { Suspense } from 'react';
import { Metadata } from 'next';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';
import { AppSidebar } from '@/components/app-sidebar';
import { SiteHeader } from '@/components/site-header';
import {
  SidebarInset,
  SidebarProvider,
} from '@/components/ui/sidebar';
import { PreviewClient } from '@/components/dashboard/website/preview-client';

export const metadata: Metadata = {
  title: 'Preview | Website Builder',
  description: 'Preview your storefront on different devices',
};

function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex justify-between">
        <div>
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-4 w-96 mt-2" />
        </div>
        <Skeleton className="h-10 w-[200px]" />
      </div>
      <Skeleton className="h-[600px] w-full rounded-lg" />
    </div>
  );
}

export default async function PreviewPage() {
  const session = await getServerSession(authOptions);
  
  if (!session?.user?.id) {
    redirect('/login');
  }

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 72)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as React.CSSProperties
      }
    >
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader />
        <main className="flex-1 p-6">
          <Suspense fallback={<LoadingSkeleton />}>
            <PreviewClient />
          </Suspense>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
