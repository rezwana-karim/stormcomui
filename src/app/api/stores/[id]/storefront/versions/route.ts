/**
 * Storefront Configuration Versions API
 *
 * Handles version history and restoration.
 *
 * GET /api/stores/[id]/storefront/versions - List all versions
 * POST /api/stores/[id]/storefront/versions - Restore a specific version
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
  
  // Check if user is organization owner or admin
  if (store.organization.memberships.length > 0) {
    const membership = store.organization.memberships[0];
    if (membership.role === 'OWNER' || membership.role === 'ADMIN') {
      return true;
    }
  }
  
  // Check if user is staff with STORE_ADMIN or CONTENT_MANAGER role
  if (store.staff.length > 0) {
    const staffMember = store.staff[0];
    return staffMember.role === 'STORE_ADMIN' || staffMember.role === 'CONTENT_MANAGER';
  }
  
  return false;
}

/**
 * GET /api/stores/[id]/storefront/versions
 * Get version history
 */
export async function GET(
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
        { error: 'Forbidden' },
        { status: 403 }
      );
    }

    const store = await prisma.store.findUnique({
      where: { id: resolvedParams.id },
      select: {
        storefrontConfigVersions: true,
      },
    });

    if (!store) {
      return NextResponse.json(
        { error: 'Store not found' },
        { status: 404 }
      );
    }

    const versions = store.storefrontConfigVersions 
      ? JSON.parse(store.storefrontConfigVersions)
      : [];

    // Get user details for each version
    const userIds = [...new Set(versions.map((v: { publishedBy: string }) => v.publishedBy))];
    const users = await prisma.user.findMany({
      where: { id: { in: userIds as string[] } },
      select: { id: true, name: true, email: true },
    });

    const userMap = new Map(users.map(u => [u.id, u]));

    // Enrich versions with user info
    const enrichedVersions = versions.map((v: {
      config: unknown;
      publishedAt: string;
      publishedBy: string;
      version: number;
    }) => ({
      version: v.version,
      publishedAt: v.publishedAt,
      publishedBy: {
        id: v.publishedBy,
        name: userMap.get(v.publishedBy)?.name || 'Unknown',
        email: userMap.get(v.publishedBy)?.email || '',
      },
      // Don't include full config in list (too large)
    }));

    return NextResponse.json({
      versions: enrichedVersions.reverse(), // Latest first
    });
  } catch (error) {
    console.error('Failed to fetch versions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch version history' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/stores/[id]/storefront/versions
 * Restore a specific version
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
        { error: 'Forbidden' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { version } = body;

    if (typeof version !== 'number') {
      return NextResponse.json(
        { error: 'Version number is required' },
        { status: 400 }
      );
    }

    const store = await prisma.store.findUnique({
      where: { id: resolvedParams.id },
      select: {
        storefrontConfigVersions: true,
      },
    });

    if (!store) {
      return NextResponse.json(
        { error: 'Store not found' },
        { status: 404 }
      );
    }

    const versions: Array<{
      config: unknown;
      publishedAt: string;
      publishedBy: string;
      version: number;
    }> = store.storefrontConfigVersions 
      ? JSON.parse(store.storefrontConfigVersions)
      : [];

    const targetVersion = versions.find(v => v.version === version);

    if (!targetVersion) {
      return NextResponse.json(
        { error: 'Version not found' },
        { status: 404 }
      );
    }

    // Restore version to draft (so user can review before publishing)
    await prisma.store.update({
      where: { id: resolvedParams.id },
      data: {
        storefrontConfigDraft: JSON.stringify(targetVersion.config),
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      message: `Version ${version} restored to draft. Review and publish to make it live.`,
    });
  } catch (error) {
    console.error('Failed to restore version:', error);
    return NextResponse.json(
      { error: 'Failed to restore version' },
      { status: 500 }
    );
  }
}
