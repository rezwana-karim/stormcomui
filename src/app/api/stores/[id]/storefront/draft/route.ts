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
import { canManageStoreDraft } from '@/lib/store-permissions';
import {
  storefrontConfigSchema,
  formatValidationErrors,
  MAX_DRAFT_SIZE_BYTES,
} from '@/lib/storefront/validation';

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
    const hasPermission = await canManageStoreDraft(session.user.id, resolvedParams.id);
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
    const hasPermission = await canManageStoreDraft(session.user.id, resolvedParams.id);
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }

    const body = await request.json();

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json(
        { error: 'Invalid draft configuration: must be a JSON object' },
        { status: 400 }
      );
    }

    // Validate against canonical schema
    const validation = storefrontConfigSchema.safeParse(body);
    if (!validation.success) {
      const messages = formatValidationErrors(validation.error);
      return NextResponse.json(
        { error: 'Invalid draft configuration', details: messages.slice(0, 10) },
        { status: 400 }
      );
    }

    const serialized = JSON.stringify(validation.data);
    if (serialized.length > MAX_DRAFT_SIZE_BYTES) {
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
    const hasPermission = await canManageStoreDraft(session.user.id, resolvedParams.id);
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
