// src/app/api/admin/stores/[storeId]/pathao/configure/route.ts
// Configure Pathao settings for a store

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { clearPathaoInstance } from '@/lib/services/pathao.service';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ storeId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { storeId } = await params;

    // Verify user has access to this store
    const store = await prisma.Store.findUnique({
      where: { id: storeId },
      select: {
        id: true,
        organizationId: true,
        pathaoClientId: true,
        pathaoUsername: true,
        pathaoStoreId: true,
        pathaoStoreName: true,
        pathaoMode: true,
        pathaoEnabled: true,
      },
    });

    if (!store) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 });
    }

    // Check if user is Super Admin
    const currentUser = await prisma.User.findUnique({
      where: { id: session.user.id },
      select: { isSuperAdmin: true },
    });
    const isSuperAdmin = currentUser?.isSuperAdmin ?? false;

    const membership = await prisma.Membership.findUnique({
      where: {
        userId_organizationId: {
          userId: session.user.id,
          organizationId: store.organizationId,
        },
      },
    });

    // Super admins can access any store; regular users need OWNER or ADMIN role
    if (!isSuperAdmin && (!membership || !['OWNER', 'ADMIN'].includes(membership.role))) {
      return NextResponse.json({ error: 'Access denied. Admin role required.' }, { status: 403 });
    }

    // Return config (without sensitive data)
    return NextResponse.json({
      success: true,
      config: {
        hasCredentials: !!(store.pathaoClientId && store.pathaoUsername),
        pathaoStoreId: store.pathaoStoreId,
        pathaoStoreName: store.pathaoStoreName,
        pathaoMode: store.pathaoMode || 'sandbox',
        pathaoEnabled: store.pathaoEnabled || false,
      },
    });
  } catch (error) {
    console.error('Get Pathao config error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to get configuration' },
      { status: 500 }
    );
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ storeId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { storeId } = await params;
    const body = await req.json();
    const {
      clientId,
      clientSecret,
      username,
      password,
      pathaoStoreId,
      pathaoStoreName,
      mode = 'sandbox',
      enabled = false,
    } = body;

    // Verify user has access to this store
    const store = await prisma.Store.findUnique({
      where: { id: storeId },
      select: { id: true, organizationId: true },
    });

    if (!store) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 });
    }

    // Check if user is Super Admin
    const currentUser = await prisma.User.findUnique({
      where: { id: session.user.id },
      select: { isSuperAdmin: true },
    });
    const isSuperAdmin = currentUser?.isSuperAdmin ?? false;

    const membership = await prisma.Membership.findUnique({
      where: {
        userId_organizationId: {
          userId: session.user.id,
          organizationId: store.organizationId,
        },
      },
    });

    // Super admins can update any store; regular users need OWNER or ADMIN role
    if (!isSuperAdmin && (!membership || !['OWNER', 'ADMIN'].includes(membership.role))) {
      return NextResponse.json({ error: 'Access denied. Admin role required.' }, { status: 403 });
    }

    // Build update data
    const updateData: Record<string, unknown> = {
      pathaoMode: mode,
      pathaoEnabled: enabled,
    };

    // Only update credentials if provided (allows partial updates)
    if (clientId !== undefined) updateData.pathaoClientId = clientId;
    if (clientSecret !== undefined) updateData.pathaoClientSecret = clientSecret;
    if (username !== undefined) updateData.pathaoUsername = username;
    if (password !== undefined) updateData.pathaoPassword = password;
    if (pathaoStoreId !== undefined) updateData.pathaoStoreId = pathaoStoreId ? Number(pathaoStoreId) : null;
    if (pathaoStoreName !== undefined) updateData.pathaoStoreName = pathaoStoreName;

    // Clear tokens when credentials change (force re-auth)
    if (clientId || clientSecret || username || password) {
      updateData.pathaoAccessToken = null;
      updateData.pathaoRefreshToken = null;
      updateData.pathaoTokenExpiry = null;
    }

    // Update store
    const updatedStore = await prisma.Store.update({
      where: { id: storeId },
      data: updateData,
      select: {
        id: true,
        pathaoStoreId: true,
        pathaoStoreName: true,
        pathaoMode: true,
        pathaoEnabled: true,
      },
    });

    // Clear cached service instance
    clearPathaoInstance(store.organizationId);

    return NextResponse.json({
      success: true,
      message: 'Pathao configuration saved successfully',
      store: updatedStore,
    });
  } catch (error) {
    console.error('Save Pathao config error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to save configuration' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ storeId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { storeId } = await params;

    // Verify user has access to this store
    const store = await prisma.Store.findUnique({
      where: { id: storeId },
      select: { id: true, organizationId: true },
    });

    if (!store) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 });
    }

    const membership = await prisma.Membership.findUnique({
      where: {
        userId_organizationId: {
          userId: session.user.id,
          organizationId: store.organizationId,
        },
      },
    });

    if (!membership || !['OWNER', 'ADMIN'].includes(membership.role)) {
      return NextResponse.json({ error: 'Access denied. Admin role required.' }, { status: 403 });
    }

    // Clear all Pathao settings
    await prisma.Store.update({
      where: { id: storeId },
      data: {
        pathaoClientId: null,
        pathaoClientSecret: null,
        pathaoUsername: null,
        pathaoPassword: null,
        pathaoRefreshToken: null,
        pathaoAccessToken: null,
        pathaoTokenExpiry: null,
        pathaoStoreId: null,
        pathaoStoreName: null,
        pathaoMode: 'sandbox',
        pathaoEnabled: false,
      },
    });

    // Clear cached service instance
    clearPathaoInstance(store.organizationId);

    return NextResponse.json({
      success: true,
      message: 'Pathao configuration removed',
    });
  } catch (error) {
    console.error('Delete Pathao config error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to remove configuration' },
      { status: 500 }
    );
  }
}
