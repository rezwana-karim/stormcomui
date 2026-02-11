/**
 * Facebook Messenger Page
 * 
 * Two-column layout for viewing and managing Facebook Messenger conversations
 */

import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { MessengerPageClient } from './client';
import { Loader2 } from 'lucide-react';

export const metadata = {
  title: 'Facebook Messenger | StormCom',
  description: 'Manage your Facebook Messenger conversations',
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
  };
}

export default async function MessengerPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect('/auth/signin');
  }

  const { hasStore, integration } = await getIntegrationStatus(session.user.id);

  if (!hasStore) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <div className="text-center space-y-4">
          <h1 className="text-2xl font-bold">No Store Found</h1>
          <p className="text-muted-foreground">
            You need to have a store to use Facebook Messenger integration.
          </p>
        </div>
      </div>
    );
  }

  if (!integration || !integration.isActive) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <div className="text-center space-y-4">
          <h1 className="text-2xl font-bold">Facebook Not Connected</h1>
          <p className="text-muted-foreground">
            Please connect your Facebook page first.
          </p>
          <a
            href="/dashboard/integrations/facebook"
            className="inline-block text-primary hover:underline"
          >
            Go to Facebook Integration
          </a>
        </div>
      </div>
    );
  }

  if (!integration.messengerEnabled) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <div className="text-center space-y-4">
          <h1 className="text-2xl font-bold">Messenger Not Enabled</h1>
          <p className="text-muted-foreground">
            Messenger integration is not enabled for your Facebook page.
          </p>
          <a
            href="/dashboard/integrations/facebook"
            className="inline-block text-primary hover:underline"
          >
            Go to Facebook Integration
          </a>
        </div>
      </div>
    );
  }

  return (
    <Suspense
      fallback={
        <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <MessengerPageClient />
    </Suspense>
  );
}
