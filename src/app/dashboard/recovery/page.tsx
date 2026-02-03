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

export const metadata = {
  title: 'Cart Recovery | StormCom',
  description: 'Abandoned cart recovery dashboard and analytics',
};

export default async function CartRecoveryPage() {
  const session = await getServerSession(authOptions);
  
  if (!session?.user?.id) {
    redirect('/login');
  }

  // Get user's stores and redirect to their primary/first store's recovery page
  // This ensures single-store isolation instead of showing all accessible stores
  const stores = await getUserStores(session.user.id);
  
  if (stores.length === 0) {
    redirect('/dashboard/stores');
  }

  // Redirect to the first store's recovery dashboard
  const primaryStore = stores[0];
  redirect(`/dashboard/stores/${primaryStore.id}/recovery`);
}
