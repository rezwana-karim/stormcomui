/**
 * Messenger Integration Page
 * 
 * Shows Facebook Messenger integration since Messenger is part of Facebook integration
 */

import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MessageSquare, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export const metadata = {
  title: 'Messenger Integration | Dashboard | StormCom',
  description: 'Facebook Messenger integration for customer messaging',
};

async function getIntegrationStatus(userId: string) {
  // Get user's store
  const membership = await prisma.membership.findFirst({
    where: {
      userId,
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
    return { hasStore: false, integration: null };
  }

  // Get Facebook integration
  const integration = await prisma.facebookIntegration.findUnique({
    where: {
      storeId: membership.organization.store.id,
    },
    select: {
      id: true,
      isActive: true,
      messengerEnabled: true,
      pageName: true,
    },
  });

  return { 
    hasStore: true, 
    integration,
    storeId: membership.organization.store.id 
  };
}

export default async function MessengerIntegrationPage() {
  const session = await getServerSession(authOptions);
  
  if (!session?.user?.id) {
    redirect('/login');
  }

  const { hasStore, integration, storeId } = await getIntegrationStatus(session.user.id);

  if (!hasStore) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
        <MessageSquare className="h-12 w-12 text-muted-foreground mb-4" />
        <h1 className="text-2xl font-bold mb-2">No Store Found</h1>
        <p className="text-muted-foreground mb-4">
          You need to create a store before setting up Messenger integration.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Messenger Integration</h1>
          <p className="text-muted-foreground">
            Connect Facebook Messenger to chat with customers and recover abandoned carts
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Facebook Messenger
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {integration && integration.isActive ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-green-50 border border-green-200 rounded-lg">
                <div>
                  <h3 className="font-medium text-green-900">Connected</h3>
                  <p className="text-sm text-green-700">
                    Page: {integration.pageName}
                  </p>
                  <p className="text-sm text-green-700">
                    Messenger: {integration.messengerEnabled ? 'Enabled' : 'Disabled'}
                  </p>
                </div>
                <Link href="/dashboard/integrations/facebook/messages">
                  <Button variant="outline" size="sm">
                    View Messages
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <Card className="p-4">
                  <h4 className="font-medium mb-2">Customer Messaging</h4>
                  <p className="text-sm text-muted-foreground mb-3">
                    Respond to customer messages directly from your dashboard
                  </p>
                  <Link href="/dashboard/integrations/facebook/messages">
                    <Button size="sm" variant="outline">
                      Open Messenger Inbox
                    </Button>
                  </Link>
                </Card>

                <Card className="p-4">
                  <h4 className="font-medium mb-2">Cart Recovery</h4>
                  <p className="text-sm text-muted-foreground mb-3">
                    Send automated recovery messages for abandoned carts
                  </p>
                  <Link href={`/dashboard/stores/${storeId}/recovery?tab=settings`}>
                    <Button size="sm" variant="outline">
                      Configure Recovery
                    </Button>
                  </Link>
                </Card>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">Facebook Not Connected</h3>
              <p className="text-muted-foreground mb-4">
                Connect your Facebook page to enable Messenger integration for customer support and cart recovery.
              </p>
              <Link href="/dashboard/integrations/facebook">
                <Button>
                  Connect Facebook Page
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Messenger Features</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <h4 className="font-medium">Customer Support</h4>
              <p className="text-sm text-muted-foreground">
                Respond to customer inquiries directly through Messenger
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="font-medium">Abandoned Cart Recovery</h4>
              <p className="text-sm text-muted-foreground">
                Send personalized recovery messages to customers who left items in their cart
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="font-medium">Order Updates</h4>
              <p className="text-sm text-muted-foreground">
                Send automated order confirmations and shipping updates
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}