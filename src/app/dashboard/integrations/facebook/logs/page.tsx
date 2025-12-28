/**
 * Facebook Sync Logs Page
 * 
 * Displays sync operation logs for the Facebook Shop integration.
 * 
 * @module app/dashboard/integrations/facebook/logs/page
 */

import { Suspense } from 'react';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getCurrentOrganizationId } from '@/lib/get-current-user';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import {
  SidebarInset,
  SidebarProvider,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import { SyncLogsTable } from "@/components/integrations/facebook/sync-logs-table";
import Link from "next/link";

export default async function FacebookLogsPage() {
  const session = await getServerSession(authOptions);
  
  if (!session?.user) {
    redirect('/login');
  }

  const organizationId = await getCurrentOrganizationId();
  
  if (!organizationId) {
    redirect('/onboarding');
  }

  // Get store with Facebook integration and sync logs
  const store = await prisma.store.findFirst({
    where: {
      organizationId,
    },
    include: {
      facebookIntegration: {
        include: {
          syncLogs: {
            orderBy: { createdAt: 'desc' },
            take: 100, // Limit to last 100 logs
          },
        },
      },
    },
  });

  const integration = store?.facebookIntegration;

  // Transform logs to match component expected format
  const logs = integration?.syncLogs?.map(log => ({
    id: log.id,
    operation: log.operation as 'CREATE_PRODUCT' | 'UPDATE_PRODUCT' | 'DELETE_PRODUCT' | 'SYNC_ORDER' | 'SYNC_MESSAGE' | 'WEBHOOK',
    entityType: log.entityType || 'Unknown',
    entityName: log.entityId || 'Unknown',
    status: log.status as 'success' | 'failed',
    error: log.errorMessage || undefined,
    createdAt: log.createdAt.toISOString(),
  })) || [];

  return (
    <SidebarProvider>
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader />
        <div className="flex flex-1 flex-col">
          <div className="@container/main flex flex-1 flex-col gap-2">
            <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6 px-4 lg:px-6">
              {/* Header */}
              <div className="flex items-center gap-4">
                <Link href="/dashboard/integrations/facebook">
                  <Button variant="ghost" size="sm" className="gap-2">
                    <ArrowLeft className="h-4 w-4" />
                    Back to Facebook Shop
                  </Button>
                </Link>
              </div>

              <div className="flex flex-col gap-2">
                <h1 className="text-2xl font-bold tracking-tight">Sync Logs</h1>
                <p className="text-muted-foreground">
                  View the history of sync operations for your Facebook Shop integration.
                </p>
              </div>

              {/* Logs Table */}
              <Card>
                <CardHeader>
                  <CardTitle>Sync Operation History</CardTitle>
                  <CardDescription>
                    All sync operations including products, orders, and inventory updates.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {integration ? (
                    <Suspense fallback={<div className="text-center py-8">Loading logs...</div>}>
                      <SyncLogsTable logs={logs} />
                    </Suspense>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      No Facebook integration connected. Please connect your Facebook Shop first.
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
