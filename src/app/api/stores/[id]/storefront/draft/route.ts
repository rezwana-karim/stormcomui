/**
 * Draft Storefront Configuration API
 *
 * Handles draft versions of storefront configuration separate from live config.
 * Drafts are auto-saved and don't affect the live storefront until explicitly published.
 *
 * GET /api/stores/[id]/storefront/draft - Get draft config
 * PUT /api/stores/[id]/storefront/draft - Update draft config (autosave)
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
 * GET /api/stores/[id]/storefront/draft
 * Get draft storefront configuration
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
        storefrontConfigDraft: true,
        storefrontConfig: true,
      },
    });

    if (!store) {
      return NextResponse.json(
        { error: 'Store not found' },
        { status: 404 }
      );
    }

    // Return draft if exists, otherwise return live config as starting point
    const draftConfig = store.storefrontConfigDraft 
      ? JSON.parse(store.storefrontConfigDraft)
      : store.storefrontConfig 
        ? JSON.parse(store.storefrontConfig)
        : null;

    return NextResponse.json({
      draft: draftConfig,
      hasDraft: !!store.storefrontConfigDraft,
    });
  } catch (error) {
    console.error('Failed to fetch draft config:', error);
    return NextResponse.json(
      { error: 'Failed to fetch draft configuration' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/stores/[id]/storefront/draft
 * Update draft configuration (autosave)
 */
export async function PUT(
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

    // Basic structural validation
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json(
        { error: 'Invalid draft configuration: must be a JSON object' },
        { status: 400 }
      );
    }
    
    const serialized = JSON.stringify(body);
    const MAX_DRAFT_SIZE = 512 * 1024; // 512KB limit
    if (serialized.length > MAX_DRAFT_SIZE) {
      return NextResponse.json(
        { error: 'Draft configuration too large' },
        { status: 413 }
      );
    }

    // Update draft config
    const updatedStore = await prisma.store.update({
      where: { id: resolvedParams.id },
      data: {
        storefrontConfigDraft: serialized,
        updatedAt: new Date(),
      },
      select: {
        id: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      updatedAt: updatedStore.updatedAt,
    });
  } catch (error) {
    console.error('Failed to save draft config:', error);
    return NextResponse.json(
      { error: 'Failed to save draft configuration' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/stores/[id]/storefront/draft
 * Discard draft and revert to live config
 */
export async function DELETE(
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

    await prisma.store.update({
      where: { id: resolvedParams.id },
      data: {
        storefrontConfigDraft: null,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Draft discarded',
    });
  } catch (error) {
    console.error('Failed to discard draft:', error);
    return NextResponse.json(
      { error: 'Failed to discard draft' },
      { status: 500 }
    );
  }
}
