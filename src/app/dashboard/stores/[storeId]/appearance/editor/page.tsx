/**
 * Visual Theme Editor Page
 *
 * Full-screen Shopify-style visual editor for storefront customization.
 * No sidebar or header — the editor provides its own toolbar and layout.
 *
 * Route: /dashboard/stores/[storeId]/appearance/editor
 */

import { notFound } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { parseStorefrontConfig } from '@/lib/storefront/defaults';
import { EditorLayout } from '@/components/dashboard/storefront/editor/editor-layout';
import { EditorErrorBoundary } from '@/components/dashboard/storefront/editor/editor-error-boundary';
import type { Metadata } from 'next';

interface PageProps {
  params: Promise<{ storeId: string }>;
}

export const metadata: Metadata = {
  title: 'Visual Theme Editor | StormCom',
  description: 'Customize your storefront with the visual theme editor',
};

export default async function VisualEditorPage({ params }: PageProps) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    notFound();
  }

  const { storeId } = await params;

  // Check organization membership (OWNER or ADMIN can access editor)
  const orgMembership = await prisma.membership.findFirst({
    where: {
      userId: session.user.id,
      role: { in: ['OWNER', 'ADMIN'] },
      organization: {
        store: { id: storeId },
      },
    },
  });

  let hasAccess = !!orgMembership;

  // Check store staff access if not org-level member
  if (!hasAccess) {
    const staffAccess = await prisma.storeStaff.findFirst({
      where: {
        userId: session.user.id,
        storeId,
        isActive: true,
        role: { in: ['STORE_ADMIN', 'CONTENT_MANAGER'] },
      },
    });
    hasAccess = !!staffAccess;
  }

  if (!hasAccess) {
    notFound();
  }

  // Get store details with storefront config
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: {
      id: true,
      name: true,
      slug: true,
      storefrontConfig: true,
      storefrontConfigDraft: true,
    },
  });

  if (!store) {
    notFound();
  }

  // Use draft config if available, fall back to live config
  const rawConfig = store.storefrontConfigDraft || store.storefrontConfig;
  const config = parseStorefrontConfig(rawConfig, store.name);
  const hasDraft = !!store.storefrontConfigDraft;

  return (
    <EditorErrorBoundary storeId={store.id}>
      <EditorLayout
        storeId={store.id}
        storeName={store.name}
        storeSlug={store.slug}
        initialConfig={config}
        hasDraft={hasDraft}
      />
    </EditorErrorBoundary>
  );
}
