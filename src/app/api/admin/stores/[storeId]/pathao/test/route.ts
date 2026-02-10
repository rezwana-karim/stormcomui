// src/app/api/admin/stores/[storeId]/pathao/test/route.ts
// Test Pathao credentials before saving

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createTestPathaoService } from '@/lib/services/pathao.service';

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
    const { clientId, clientSecret, username, password, mode = 'sandbox' } = body;

    // Validate required fields
    if (!clientId || !clientSecret || !username || !password) {
      return NextResponse.json(
        { error: 'Missing required credentials: clientId, clientSecret, username, password' },
        { status: 400 }
      );
    }

    // Verify user has access to this store
    const store = await prisma.Store.findUnique({
      where: { id: storeId },
      select: { organizationId: true },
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

    // Super admins can test connections on any store; regular users need admin role
    if (!isSuperAdmin && (!membership || !['OWNER', 'ADMIN'].includes(membership.role))) {
      return NextResponse.json({ error: 'Access denied. Admin role required.' }, { status: 403 });
    }

    // Create test service and validate credentials
    const testService = createTestPathaoService({
      clientId,
      clientSecret,
      username,
      password,
      mode: mode as 'sandbox' | 'production',
    });

    console.log('[Pathao Test] Testing connection with mode:', mode);
    const result = await testService.testConnection();
    console.log('[Pathao Test] Result:', result);

    return NextResponse.json({
      success: result.success,
      message: result.message,
      stores: result.stores || [],
    });
  } catch (error) {
    console.error('Pathao credential test error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Connection test failed';
    return NextResponse.json(
      { 
        success: false,
        error: errorMessage,
        details: error instanceof Error ? error.stack : String(error),
      },
      { status: 500 }
    );
  }
}
