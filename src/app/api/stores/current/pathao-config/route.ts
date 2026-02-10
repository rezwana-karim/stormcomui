/**
 * Pathao Configuration API
 * GET: Fetch current Pathao configuration for the store
 * PATCH: Update Pathao configuration
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { clearPathaoInstance } from '@/lib/services/pathao.service';

const pathaoConfigSchema = z.object({
  pathaoClientId: z.string().nullable().optional(),
  pathaoClientSecret: z.string().nullable().optional(),
  pathaoRefreshToken: z.string().nullable().optional(),
  pathaoStoreId: z.number().nullable().optional(),
  pathaoMode: z.enum(['sandbox', 'production']).optional(),
});

/**
 * GET /api/stores/current/pathao-config
 * Get Pathao configuration for the current user's store
 */
export async function GET(_request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Find user's membership and associated store
    const membership = await prisma.Membership.findFirst({
      where: { userId: session.user.id },
      include: {
        organization: {
          include: {
            store: true,
          },
        },
      },
    });

    if (!membership?.Organization?.Store) {
      return NextResponse.json({ error: 'No store found for user' }, { status: 404 });
    }

    const store = membership.Organization.Store;

    return NextResponse.json({
      pathaoClientId: store.pathaoClientId || '',
      pathaoClientSecret: store.pathaoClientSecret ? '********' : '', // Mask secret
      pathaoRefreshToken: store.pathaoRefreshToken ? '********' : '', // Mask token
      pathaoStoreId: store.pathaoStoreId,
      pathaoMode: store.pathaoMode || 'sandbox',
      organizationId: membership.organizationId,
      hasCredentials: !!(store.pathaoClientId && store.pathaoClientSecret && store.pathaoRefreshToken),
    });
  } catch (error) {
    console.error('Error fetching Pathao config:', error);
    return NextResponse.json(
      { error: 'Failed to fetch Pathao configuration' },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/stores/current/pathao-config
 * Update Pathao configuration for the current user's store
 */
export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = pathaoConfigSchema.parse(body);

    // Find user's membership and associated store
    const membership = await prisma.Membership.findFirst({
      where: { userId: session.user.id },
      include: {
        organization: {
          include: {
            store: true,
          },
        },
      },
    });

    if (!membership?.Organization?.Store) {
      return NextResponse.json({ error: 'No store found for user' }, { status: 404 });
    }

    // Check if user has permission to update store settings
    if (membership.role !== 'OWNER' && membership.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Insufficient permissions. Only OWNER or ADMIN can update settings.' },
        { status: 403 }
      );
    }

    const store = membership.Organization.Store;

    // Build update data - only include fields that are not masked
    const updateData: Record<string, string | number | null | undefined> = {};
    
    if (validatedData.pathaoMode !== undefined) {
      updateData.pathaoMode = validatedData.pathaoMode;
    }
    
    if (validatedData.pathaoStoreId !== undefined) {
      updateData.pathaoStoreId = validatedData.pathaoStoreId;
    }
    
    // Only update credentials if they're not masked values
    if (validatedData.pathaoClientId !== undefined && validatedData.pathaoClientId !== '********') {
      updateData.pathaoClientId = validatedData.pathaoClientId;
    }
    
    if (validatedData.pathaoClientSecret !== undefined && validatedData.pathaoClientSecret !== '********') {
      updateData.pathaoClientSecret = validatedData.pathaoClientSecret;
    }
    
    if (validatedData.pathaoRefreshToken !== undefined && validatedData.pathaoRefreshToken !== '********') {
      updateData.pathaoRefreshToken = validatedData.pathaoRefreshToken;
    }

    // Update store
    await prisma.Store.update({
      where: { id: store.id },
      data: updateData,
    });

    // Clear cached Pathao service instance to force re-initialization with new credentials
    clearPathaoInstance(membership.organizationId);

    // Create audit log
    await prisma.auditLog.create({
      data: {
        action: 'UPDATE_PATHAO_CONFIG',
        entityType: 'Store',
        entityId: store.id,
        userId: session.user.id,
        storeId: store.id,
        changes: JSON.stringify({
          updatedFields: Object.keys(updateData),
          pathaoMode: updateData.pathaoMode,
        }),
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Pathao configuration updated successfully',
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }
    
    console.error('Error updating Pathao config:', error);
    return NextResponse.json(
      { error: 'Failed to update Pathao configuration' },
      { status: 500 }
    );
  }
}

