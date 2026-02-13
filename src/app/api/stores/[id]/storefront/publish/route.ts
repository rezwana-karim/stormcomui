/**
 * Publish Storefront Configuration API
 *
 * Publishes draft changes to live storefront and creates version snapshot.
 * This makes draft changes visible to customers.
 *
 * POST /api/stores/[id]/storefront/publish
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

/**
 * Check if user has permission to manage store
 */
async function checkStorePermission(userId: string, storeId: string): Promise<boolean> {
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    include: {
      organization: {
        include: {
          memberships: {
            where: {
              userId,
            },
          },
        },
      },
      staff: {
        where: {
          userId,
          isActive: true,
        },
      },
    },
  });

  if (!store) return false;
  
  // Check if user is organization owner or admin (only they can publish)
  if (store.organization.memberships.length > 0) {
    const membership = store.organization.memberships[0];
    return membership.role === 'OWNER' || membership.role === 'ADMIN';
  }
  
  return false;
}

/**
 * POST /api/stores/[id]/storefront/publish
 * Publish draft configuration to live
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const resolvedParams = await params;
    const hasPermission = await checkStorePermission(session.user.id, resolvedParams.id);
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Forbidden - Only admins can publish changes' },
        { status: 403 }
      );
    }

    // Get store with current config and draft
    const store = await prisma.store.findUnique({
      where: { id: resolvedParams.id },
      select: {
        storefrontConfig: true,
        storefrontConfigDraft: true,
        storefrontConfigVersions: true,
      },
    });

    if (!store) {
      return NextResponse.json(
        { error: 'Store not found' },
        { status: 404 }
      );
    }

    if (!store.storefrontConfigDraft) {
      return NextResponse.json(
        { error: 'No draft changes to publish' },
        { status: 400 }
      );
    }

    // Create version snapshot of current live config
    const versions: Array<{
      config: unknown;
      publishedAt: string;
      publishedBy: string;
      version: number;
    }> = store.storefrontConfigVersions 
      ? JSON.parse(store.storefrontConfigVersions)
      : [];

    // Add current live config to version history (if exists)
    if (store.storefrontConfig) {
      versions.push({
        config: JSON.parse(store.storefrontConfig),
        publishedAt: new Date().toISOString(),
        publishedBy: session.user.id,
        version: versions.length + 1,
      });

      // Keep only last 20 versions
      if (versions.length > 20) {
        versions.shift();
      }
    }

    // Publish draft to live and clear draft
    await prisma.store.update({
      where: { id: resolvedParams.id },
      data: {
        storefrontConfig: store.storefrontConfigDraft,
        storefrontConfigDraft: null,
        storefrontConfigVersions: JSON.stringify(versions),
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Changes published successfully',
      version: versions.length,
    });
  } catch (error) {
    console.error('Failed to publish config:', error);
    return NextResponse.json(
      { error: 'Failed to publish configuration' },
      { status: 500 }
    );
  }
}
