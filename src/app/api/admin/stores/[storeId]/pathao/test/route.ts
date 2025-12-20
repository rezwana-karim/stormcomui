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
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: { organizationId: true },
    });

    if (!store) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 });
    }

    const membership = await prisma.membership.findUnique({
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

    // Create test service and validate credentials
    const testService = createTestPathaoService({
      clientId,
      clientSecret,
      username,
      password,
      mode: mode as 'sandbox' | 'production',
    });

    const result = await testService.testConnection();

    return NextResponse.json({
      success: result.success,
      message: result.message,
      stores: result.stores || [],
    });
  } catch (error) {
    console.error('Pathao credential test error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Connection test failed' },
      { status: 500 }
    );
  }
}
