/**
 * Store Integrations Page
 * 
 * Shows all available integrations for a specific store including:
 * - Facebook/Messenger for cart recovery
 * - Payment gateways (bKash, etc.)
 * - Other integrations
 */

import { Suspense } from 'react';
import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  MessageSquare, 
  CreditCard, 
  ArrowRight, 
  Check, 
  X,
  Webhook,
  Settings2,
  ShoppingBag
} from 'lucide-react';

export const metadata = {
  title: 'Store Integrations | Dashboard | StormCom',
  description: 'Manage integrations for your store',
};

interface PageProps {
  params: Promise<{ storeId: string }>;
}

async function getStoreIntegrations(storeId: string, userId: string) {
  // Verify user has access to this store
  const membership = await prisma.membership.findFirst({
    where: {
      userId,
      organization: {
        store: {
          id: storeId,
        },
      },
    },
    include: {
      organization: {
        include: {
          store: true,
        },
      },
    },
  });

  if (!membership?.organization.store) {
    return null;
  }

  // Get Facebook integration status
  const facebookIntegration = await prisma.facebookIntegration.findUnique({
    where: {
      storeId,
    },
    select: {
      id: true,
      isActive: true,
      messengerEnabled: true,
      pageName: true,
    },
  });

  return {
    store: membership.organization.store,
    facebook: facebookIntegration,
  };
}

export default async function StoreIntegrationsPage({ params }: PageProps) {
  const { storeId } = await params;
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect('/login');
  }

  const data = await getStoreIntegrations(storeId, session.user.id);

  if (!data) {
    notFound();
  }

  const { store, facebook } = data;

  const integrations = [
    {
      id: 'facebook',
      name: 'Facebook & Messenger',
      description: 'Connect Facebook for Messenger cart recovery, customer support, and order notifications',
      icon: MessageSquare,
      status: facebook?.isActive ? 'connected' : 'not_connected',
      details: facebook?.isActive ? `Connected to ${facebook.pageName}` : 'Not connected',
      messengerEnabled: facebook?.messengerEnabled,
      href: '/dashboard/integrations/facebook',
      color: 'text-blue-500',
      bgColor: 'bg-blue-500/10',
    },
    {
      id: 'bkash',
      name: 'bKash Payment',
      description: 'Accept payments via bKash mobile banking in Bangladesh',
      icon: CreditCard,
      status: 'not_connected',
      details: 'Coming soon',
      href: `/dashboard/stores/${storeId}/integrations/bkash`,
      color: 'text-pink-500',
      bgColor: 'bg-pink-500/10',
    },
    {
      id: 'webhooks',
      name: 'Webhooks',
      description: 'Send real-time event notifications to external services',
      icon: Webhook,
      status: 'available',
      details: 'Configure custom webhooks',
      href: '/dashboard/webhooks',
      color: 'text-purple-500',
      bgColor: 'bg-purple-500/10',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Store Integrations</h1>
        <p className="text-muted-foreground">
          Connect third-party services to enhance your store&apos;s functionality
        </p>
      </div>

      {/* Store Info */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <ShoppingBag className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-lg">{store.name}</CardTitle>
              <CardDescription>{store.subdomain || 'No subdomain'}</CardDescription>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Integrations Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {integrations.map((integration) => {
          const Icon = integration.icon;
          const isConnected = integration.status === 'connected';

          return (
            <Card key={integration.id} className="relative overflow-hidden">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${integration.bgColor}`}>
                    <Icon className={`h-6 w-6 ${integration.color}`} />
                  </div>
                  <Badge variant={isConnected ? 'default' : 'secondary'}>
                    {isConnected ? (
                      <>
                        <Check className="mr-1 h-3 w-3" />
                        Connected
                      </>
                    ) : (
                      <>
                        <X className="mr-1 h-3 w-3" />
                        Not Connected
                      </>
                    )}
                  </Badge>
                </div>
                <CardTitle className="mt-4">{integration.name}</CardTitle>
                <CardDescription>{integration.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    {integration.details}
                  </p>
                  
                  {integration.id === 'facebook' && integration.messengerEnabled && (
                    <Badge variant="outline" className="text-green-600 border-green-600">
                      <MessageSquare className="mr-1 h-3 w-3" />
                      Messenger Enabled
                    </Badge>
                  )}

                  <Button asChild className="w-full">
                    <Link href={integration.href}>
                      {isConnected ? (
                        <>
                          <Settings2 className="mr-2 h-4 w-4" />
                          Manage
                        </>
                      ) : (
                        <>
                          Connect
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </>
                      )}
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Help Section */}
      <Card>
        <CardHeader>
          <CardTitle>Need Help?</CardTitle>
          <CardDescription>
            Learn how to set up integrations for your store
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border p-4">
              <h4 className="font-medium">Facebook Messenger Setup</h4>
              <p className="mt-1 text-sm text-muted-foreground">
                Connect your Facebook page to enable automated cart recovery messages and customer support.
              </p>
              <Button variant="link" className="mt-2 h-auto p-0" asChild>
                <Link href="/dashboard/integrations/facebook">
                  Learn more →
                </Link>
              </Button>
            </div>
            <div className="rounded-lg border p-4">
              <h4 className="font-medium">Payment Integration</h4>
              <p className="mt-1 text-sm text-muted-foreground">
                Set up payment gateways to accept payments from customers securely.
              </p>
              <Button variant="link" className="mt-2 h-auto p-0" asChild>
                <Link href={`/dashboard/stores/${storeId}/integrations/bkash`}>
                  Learn more →
                </Link>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
