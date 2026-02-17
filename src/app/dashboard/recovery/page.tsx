/**
 * Cart Recovery Landing Page
 * 
 * Redirects to user's primary store recovery dashboard for single-store isolation.
 * 
 * @module app/dashboard/recovery/page
 */

import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { getUserStores } from '@/lib/cart-recovery-db';
import { prisma } from '@/lib/prisma';

export const metadata = {
  title: 'Cart Recovery | StormCom',
  description: 'Abandoned cart recovery dashboard and analytics',
};

export default async function CartRecoveryPage() {
  const session = await getServerSession(authOptions);
  
  if (!session?.user?.id) {
    redirect('/login');
  }

  // First, try to get stores via getUserStores (organizations with stores)
  let stores = await getUserStores(session.user.id);
  
  // If no stores found via organizations, check if user owns any stores directly
  if (stores.length === 0) {
    const directStores = await prisma.store.findMany({
      where: {
        organizationId: {
          in: (await prisma.membership.findMany({
            where: { userId: session.user.id },
            select: { organizationId: true },
          })).map(m => m.organizationId),
        },
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        slug: true,
      },
    });
    stores = directStores as any;
  }

  if (stores.length === 0) {
    // No stores - redirect to dashboard home
    redirect('/dashboard');
  }

  // Redirect to the first store's recovery dashboard
  const primaryStore = stores[0];
  redirect(`/dashboard/stores/${primaryStore.id}/recovery`);
}
