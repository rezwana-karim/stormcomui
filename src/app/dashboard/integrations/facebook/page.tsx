/**
 * Facebook Shop Integration Settings Page
 * 
 * Main dashboard page for managing Facebook Shop integration.
 * Displays connection status, product sync, orders, messages, and settings.
 * 
 * @module app/dashboard/integrations/facebook/page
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
import { AlertCircle, ArrowLeft } from "lucide-react";
import { ConnectionStatus } from "@/components/integrations/facebook/connection-status";
import { FacebookIntegrationTabs } from "@/components/integrations/facebook/facebook-integration-tabs";
import { OrganizationSelector } from "@/components/organization-selector";
import Link from "next/link";

// Type for integration data passed to components
interface IntegrationData {
  id: string;
  pageName: string;
  pageId: string;
  catalogId: string | null;
  catalogName: string | null;
  isActive: boolean;
  lastSyncAt: Date | null;
  createdAt: Date;
  status: 'active' | 'inactive' | 'error';
}

interface ProductData {
  id: string;
  productId: string;
  facebookProductId?: string;
  name: string;
  sku: string;
  thumbnail?: string;
  price: number;
  facebookSyncStatus: 'synced' | 'pending' | 'failed' | 'not_synced';
  lastSyncedAt?: string;
}

interface OrderData {
  id: string;
  facebookOrderId: string;
  customerName: string;
  totalAmount: number;
  currency: string;
  status: 'pending' | 'processing' | 'completed' | 'cancelled' | 'refunded';
  createdAt: string;
}

interface MessageData {
  id: string;
  facebookUserId: string;
  customerName?: string;
  message: string;
  createdAt: string;
  isRead: boolean;
  hasReplied: boolean;
}

interface LogData {
  id: string;
  operation: 'CREATE_PRODUCT' | 'UPDATE_PRODUCT' | 'DELETE_PRODUCT' | 'SYNC_ORDER' | 'SYNC_MESSAGE' | 'WEBHOOK';
  entityType: string;
  entityId: string | null;
  entityName: string;
  externalId: string | null;
  status: 'success' | 'failed';
  error?: string;
  createdAt: string;
}

export const metadata = {
  title: 'Facebook Shop Integration | Dashboard',
  description: 'Manage your Facebook Shop integration',
};

async function FacebookIntegrationContent() {
  const session = await getServerSession(authOptions);
  
  if (!session?.user) {
    redirect('/login');
  }

  // Get current organization context (REQUIRED for multi-tenant queries)
  const organizationId = await getCurrentOrganizationId();
  
  console.log('[FacebookPage] organizationId:', organizationId, 'userId:', session.user.id);
  
  // If no organization, show a helpful message instead of redirecting to onboarding
  if (!organizationId) {
    console.log('[FacebookPage] No organizationId found');
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <AlertCircle className="h-12 w-12 text-muted-foreground" />
        <h2 className="text-2xl font-semibold">No Organization Selected</h2>
        <p className="text-muted-foreground text-center max-w-md">
          Please select an organization from the sidebar to manage Facebook Shop integration.
        </p>
        <Link href="/dashboard/integrations">
          <Button>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Integrations
          </Button>
        </Link>
      </div>
    );
  }

  // Fetch Facebook integration directly from database (Server Component)
  let integration: IntegrationData | null = null;
  let products: ProductData[] = [];
  let orders: OrderData[] = [];
  let messages: MessageData[] = [];
  let logs: LogData[] = [];

  try {
    // Get store for current organization
    const store = await prisma.store.findFirst({
      where: {
        organizationId,
      },
      include: {
        facebookIntegration: true,
      },
    });

    if (!store) {
      console.error('No store found for organization:', organizationId);
      // Show not connected message
    } else if (store.facebookIntegration) {
      // Integration exists, fetch related data
      integration = {
        id: store.facebookIntegration.id,
        pageName: store.facebookIntegration.pageName,
        pageId: store.facebookIntegration.pageId,
        catalogId: store.facebookIntegration.catalogId,
        catalogName: store.facebookIntegration.catalogName,
        isActive: store.facebookIntegration.isActive,
        lastSyncAt: store.facebookIntegration.lastSyncAt,
        createdAt: store.facebookIntegration.createdAt,
        status: store.facebookIntegration.isActive ? 'active' : 'inactive',
      } as IntegrationData;

      // Fetch products, orders, messages, logs from database
      const [
        productsData,
        ordersData,
        messagesData,
        logsData,
      ] = await Promise.all([
        prisma.facebookProduct.findMany({
          where: { integrationId: store.facebookIntegration.id },
          take: 50,
          orderBy: { updatedAt: 'desc' },
          include: {
            product: {
              select: {
                name: true,
                sku: true,
                images: true,
                price: true,
              },
            },
          },
        }),
        prisma.facebookOrder.findMany({
          where: { integrationId: store.facebookIntegration.id },
          take: 20,
          orderBy: { createdAt: 'desc' },
        }),
        prisma.facebookMessage.findMany({
          where: { integrationId: store.facebookIntegration.id },
          take: 20,
          orderBy: { timestamp: 'desc' },
        }),
        prisma.facebookSyncLog.findMany({
          where: { integrationId: store.facebookIntegration.id },
          take: 50,
          orderBy: { createdAt: 'desc' },
        }),
      ]);

      // Transform to expected format
      products = productsData.map((p) => {
        // Safely parse images JSON with error handling
        let images: string[] = [];
        if (p.product.images) {
          try {
            images = JSON.parse(p.product.images as string);
          } catch {
            // Log warning but continue - invalid JSON shouldn't crash the page
            console.warn(`[Facebook Integration] Failed to parse images for product ${p.productId}`);
          }
        }
        const syncStatusMap: Record<string, 'synced' | 'pending' | 'failed' | 'not_synced'> = {
          'SYNCED': 'synced',
          'PENDING': 'pending',
          'FAILED': 'failed',
          'OUT_OF_SYNC': 'not_synced',
        };
        
        return {
          id: p.id,
          productId: p.productId,
          facebookProductId: p.facebookProductId,
          name: p.product.name,
          sku: p.product.sku,
          thumbnail: images[0] || undefined,
          price: p.product.price,
          facebookSyncStatus: syncStatusMap[p.syncStatus] || 'not_synced',
          lastSyncedAt: p.lastSyncedAt?.toISOString(),
        };
      });

      orders = ordersData.map((o) => {
        const statusMap: Record<string, 'pending' | 'processing' | 'completed' | 'cancelled' | 'refunded'> = {
          'CREATED': 'pending',
          'PROCESSING': 'processing',
          'SHIPPED': 'processing',
          'COMPLETED': 'completed',
          'DELIVERED': 'completed',
          'CANCELLED': 'cancelled',
          'CANCELED': 'cancelled',
          'REFUNDED': 'refunded',
        };
        
        return {
          id: o.id,
          facebookOrderId: o.facebookOrderId,
          customerName: o.buyerName,
          totalAmount: o.totalAmount,
          currency: o.currency,
          status: statusMap[o.facebookStatus] || 'pending',
          createdAt: o.createdAt.toISOString(),
        };
      });

      messages = messagesData.map((m) => ({
        id: m.id,
        facebookUserId: m.senderId,
        customerName: m.senderName || undefined,
        message: m.messageText || '',
        createdAt: m.timestamp.toISOString(),
        isRead: m.isRead,
        hasReplied: m.isReplied,
      }));

      logs = logsData.map((l) => ({
        id: l.id,
        operation: (l.operation || 'WEBHOOK') as 'CREATE_PRODUCT' | 'UPDATE_PRODUCT' | 'DELETE_PRODUCT' | 'SYNC_ORDER' | 'SYNC_MESSAGE' | 'WEBHOOK',
        entityType: l.entityType,
        entityId: l.entityId,
        entityName: l.entityId || l.externalId || 'Unknown',
        externalId: l.externalId,
        status: (l.status === 'SUCCESS' ? 'success' : 'failed') as 'success' | 'failed',
        error: l.errorMessage || undefined,
        createdAt: l.createdAt.toISOString(),
      }));
    }
  } catch (error) {
    console.error('Error fetching Facebook integration data:', error);
  }

  // If no integration, show not connected message
  if (!integration) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <AlertCircle className="h-12 w-12 text-muted-foreground" />
        <h2 className="text-2xl font-semibold">Facebook Shop Not Connected</h2>
        <p className="text-muted-foreground text-center max-w-md">
          Connect your Facebook Business Page to start selling on Facebook and Instagram.
        </p>
        <Link href="/dashboard/integrations">
          <Button>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Integrations
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ConnectionStatus integration={integration} />

      <FacebookIntegrationTabs
        integration={integration}
        products={products}
        orders={orders}
        messages={messages}
        logs={logs}
      />
    </div>
  );
}

export default async function FacebookIntegrationPage() {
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
            <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
              <div className="px-4 lg:px-6">
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <Button variant="ghost" size="icon" asChild>
                        <Link href="/dashboard/integrations">
                          <ArrowLeft className="h-4 w-4" />
                        </Link>
                      </Button>
                      <div>
                        <h1 className="text-3xl font-bold tracking-tight">Facebook Shop</h1>
                        <p className="text-muted-foreground">
                          Manage your Facebook and Instagram shop integration
                        </p>
                      </div>
                    </div>
                    
                    {/* Organization Selector - reload page when changed for fresh Server Component data */}
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-muted-foreground">Organization:</span>
                      <OrganizationSelector reloadOnChange={true} />
                    </div>
                  </div>

                  <Suspense fallback={<div>Loading integration details...</div>}>
                    <FacebookIntegrationContent />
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
