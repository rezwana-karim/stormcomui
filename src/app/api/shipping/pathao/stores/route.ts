/**
 * Pathao Stores API
 * GET: Fetch merchant's pickup stores from Pathao
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getPathaoService } from '@/lib/services/pathao.service';

/**
 * GET /api/shipping/pathao/stores
 * Get list of merchant's pickup stores from Pathao
 */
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

    // Get Pathao service and fetch stores
    const pathaoService = await getPathaoService(organizationId);
    const stores = await pathaoService.getStores();

    return NextResponse.json({
      success: true,
      stores,
    });
  } catch (error: unknown) {
    console.error('Pathao stores fetch error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Failed to fetch stores';
    return NextResponse.json(
      { 
        error: errorMessage,
        stores: [],
      },
      { status: 500 }
    );
  }
}

