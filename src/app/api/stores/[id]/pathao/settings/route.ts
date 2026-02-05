// src/app/api/stores/[id]/pathao/settings/route.ts
// API endpoint for managing Pathao settings for a store

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { clearPathaoInstance } from '@/lib/services/pathao.service';

const pathaoSettingsSchema = z.object({
  pathaoClientId: z.string().min(1).optional().nullable(),
  pathaoClientSecret: z.string().min(1).optional().nullable(),
  pathaoRefreshToken: z.string().min(1).optional().nullable(),
  pathaoStoreId: z.number().int().positive().optional().nullable(),
  pathaoMode: z.enum(['sandbox', 'production']).optional().nullable(),
});

/**
 * GET /api/stores/[id]/pathao/settings
 * Get Pathao settings for a store
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const params = await context.params;
    const storeId = params.id;

    // Verify user has access to this store
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: {
        id: true,
        organizationId: true,
        pathaoClientId: true,
        pathaoClientSecret: true,
        pathaoRefreshToken: true,
        pathaoStoreId: true,
        pathaoMode: true,
        organization: {
          select: {
            memberships: {
              where: { userId: session.user.id },
              select: { role: true },
            },
          },
        },
      },
    });

    if (!store || store.organization.memberships.length === 0) {
      return NextResponse.json({ error: 'Store not found or access denied' }, { status: 404 });
    }

    // Check if user is store staff
    const isStoreStaff = await prisma.storeStaff.findUnique({
      where: {
        userId_storeId: {
          userId: session.user.id,
          storeId: store.id,
        },
        isActive: true,
      },
    });

    // Only OWNER, ADMIN, or STORE_ADMIN can view settings
    const userRole = store.organization.memberships[0]?.role;
    const canManageShipping =
      userRole === 'OWNER' ||
      userRole === 'ADMIN' ||
      isStoreStaff?.role === 'STORE_ADMIN';

    if (!canManageShipping) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    return NextResponse.json({
      settings: {
        pathaoClientId: store.pathaoClientId,
        pathaoClientSecret: store.pathaoClientSecret ? '••••••••' : null, // Mask secret
        pathaoRefreshToken: store.pathaoRefreshToken ? '••••••••' : null, // Mask token
        pathaoStoreId: store.pathaoStoreId,
        pathaoMode: store.pathaoMode,
      },
    });
  } catch (error) {
    console.error('Get Pathao settings error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Failed to get settings';
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

/**
 * PATCH /api/stores/[id]/pathao/settings
 * Update Pathao settings for a store
 */
export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const params = await context.params;
    const storeId = params.id;

    // Parse and validate request body
    const body = await req.json();
    const validatedData = pathaoSettingsSchema.parse(body);

    // Verify user has access to this store
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: {
        id: true,
        organizationId: true,
        organization: {
          select: {
            memberships: {
              where: { userId: session.user.id },
              select: { role: true },
            },
          },
        },
      },
    });

    if (!store || store.organization.memberships.length === 0) {
      return NextResponse.json({ error: 'Store not found or access denied' }, { status: 404 });
    }

    // Check if user is store staff
    const isStoreStaff = await prisma.storeStaff.findUnique({
      where: {
        userId_storeId: {
          userId: session.user.id,
          storeId: store.id,
        },
        isActive: true,
      },
    });

    // Only OWNER, ADMIN, or STORE_ADMIN can update settings
    const userRole = store.organization.memberships[0]?.role;
    const canManageShipping =
      userRole === 'OWNER' ||
      userRole === 'ADMIN' ||
      isStoreStaff?.role === 'STORE_ADMIN';

    if (!canManageShipping) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    // Update store with Pathao settings
    const updatedStore = await prisma.store.update({
      where: { id: storeId },
      data: {
        pathaoClientId: validatedData.pathaoClientId,
        pathaoClientSecret: validatedData.pathaoClientSecret,
        pathaoRefreshToken: validatedData.pathaoRefreshToken,
        pathaoStoreId: validatedData.pathaoStoreId,
        pathaoMode: validatedData.pathaoMode,
      },
      select: {
        id: true,
        pathaoClientId: true,
        pathaoStoreId: true,
        pathaoMode: true,
      },
    });

    // Clear cached Pathao service instance to force re-initialization with new credentials
    clearPathaoInstance(store.organizationId);

    return NextResponse.json({
      success: true,
      message: 'Pathao settings updated successfully',
      settings: {
        pathaoClientId: updatedStore.pathaoClientId,
        pathaoStoreId: updatedStore.pathaoStoreId,
        pathaoMode: updatedStore.pathaoMode,
      },
    });
  } catch (error) {
    console.error('Update Pathao settings error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.issues },
        { status: 400 }
      );
    }

    const errorMessage = error instanceof Error ? error.message : 'Failed to update settings';
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
