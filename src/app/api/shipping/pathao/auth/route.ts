// src/app/api/shipping/pathao/auth/route.ts
// Test Pathao authentication

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getPathaoService } from '@/lib/services/pathao.service';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get organization ID from query params
    const { searchParams } = new URL(req.url);
    const organizationId = searchParams.get('organizationId');

    if (!organizationId) {
      return NextResponse.json({ error: 'Organization ID required' }, { status: 400 });
    }

    // Check if user is a Super Admin
    const currentUser = await prisma.User.findUnique({
      where: { id: session.user.id },
      select: { isSuperAdmin: true },
    });
    const isSuperAdmin = currentUser?.isSuperAdmin ?? false;

    // Verify user has access to this organization
    const membership = await prisma.Membership.findUnique({
      where: {
        userId_organizationId: {
          userId: session.user.id,
          organizationId,
        },
      },
    });

    // Super admins can access any organization; regular users need membership
    if (!isSuperAdmin && !membership) {
      return NextResponse.json({ error: 'Access denied to this organization' }, { status: 403 });
    }

    // Test authentication
    const pathaoService = await getPathaoService(organizationId);
    const result = await pathaoService.testConnection();

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.message },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: result.message,
      stores: result.stores,
    });
  } catch (error: unknown) {
    console.error('Pathao auth test error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Authentication failed';
    return NextResponse.json(
      { 
        error: errorMessage,
        details: String(error),
      },
      { status: 500 }
    );
  }
}

