// src/app/api/shipping/pathao/cities/route.ts
// Get list of Pathao cities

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

    const { searchParams } = new URL(req.url);
    const organizationId = searchParams.get('organizationId');

    if (!organizationId) {
      return NextResponse.json({ error: 'Organization ID required' }, { status: 400 });
    }

    // Check if user is a Super Admin
    const currentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { isSuperAdmin: true },
    });
    const isSuperAdmin = currentUser?.isSuperAdmin ?? false;

    // Verify user has access to this organization
    const membership = await prisma.membership.findUnique({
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

    const pathaoService = await getPathaoService(organizationId);
    const cities = await pathaoService.getCities();

    return NextResponse.json({ success: true, cities });
  } catch (error: unknown) {
    console.error('Get cities error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch cities' },
      { status: 500 }
    );
  }
}
