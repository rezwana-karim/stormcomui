import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getPathaoService } from '@/lib/services/pathao.service';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/shipping/pathao/track
 * 
 * Track a Pathao consignment by consignment ID
 * 
 * Query Parameters:
 * - consignmentId: The Pathao consignment ID
 * - organizationId: The store/organization ID for credentials
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const consignmentId = searchParams.get('consignmentId');
    const organizationId = searchParams.get('organizationId');

    if (!consignmentId) {
      return NextResponse.json(
        { error: 'Consignment ID is required' },
        { status: 400 }
      );
    }

    if (!organizationId) {
      return NextResponse.json(
        { error: 'Organization ID is required' },
        { status: 400 }
      );
    }

    // Check if user is a Super Admin
    const currentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { isSuperAdmin: true },
    });
    const isSuperAdmin = currentUser?.isSuperAdmin ?? false;

    // Verify user has access to this organization
    const membership = await prisma.membership.findFirst({
      where: {
        userId: session.user.id,
        organizationId,
      },
    });

    // Super admins can access any organization; regular users need membership
    if (!isSuperAdmin && !membership) {
      return NextResponse.json(
        { error: 'Access denied to this organization' },
        { status: 403 }
      );
    }

    // Get Pathao service (handles configuration internally)
    const pathaoService = await getPathaoService(organizationId);

    // Track the order
    const tracking = await pathaoService.trackOrder(consignmentId);

    return NextResponse.json({
      success: true,
      tracking,
    });
  } catch (error) {
    console.error('Pathao track error:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to track shipment',
      },
      { status: 500 }
    );
  }
}
