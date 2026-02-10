import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getPathaoService, getPathaoServiceByStoreId } from '@/lib/services/pathao.service';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/shipping/pathao/track
 * 
 * Track a Pathao consignment by consignment ID
 * 
 * Query Parameters:
 * - consignmentId: The Pathao consignment ID
 * - storeId: The store ID for credentials (preferred)
 * - organizationId: The organization ID for credentials (fallback)
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const consignmentId = searchParams.get('consignmentId');
    const storeId = searchParams.get('storeId');
    const organizationId = searchParams.get('organizationId');

    if (!consignmentId) {
      return NextResponse.json(
        { error: 'Consignment ID is required' },
        { status: 400 }
      );
    }

    if (!storeId && !organizationId) {
      return NextResponse.json(
        { error: 'Store ID or Organization ID is required' },
        { status: 400 }
      );
    }

    // Check if user is a Super Admin
    const currentUser = await prisma.User.findUnique({
      where: { id: session.user.id },
      select: { isSuperAdmin: true },
    });
    const isSuperAdmin = currentUser?.isSuperAdmin ?? false;

    // Get Pathao service - prefer storeId if available
    let pathaoService;
    if (storeId) {
      // Verify user has access to this store
      const store = await prisma.Store.findUnique({
        where: { id: storeId },
        select: { organizationId: true },
      });

      if (!store) {
        return NextResponse.json({ error: 'Store not found' }, { status: 404 });
      }

      // Super admins can access any store; regular users need membership
      if (!isSuperAdmin) {
        const membership = await prisma.Membership.findFirst({
          where: {
            userId: session.user.id,
            organizationId: store.organizationId,
          },
        });

        if (!membership) {
          return NextResponse.json(
            { error: 'Access denied to this store' },
            { status: 403 }
          );
        }
      }

      pathaoService = await getPathaoServiceByStoreId(storeId);
    } else if (organizationId) {
      // Verify user has access to this organization
      if (!isSuperAdmin) {
        const membership = await prisma.Membership.findFirst({
          where: {
            userId: session.user.id,
            organizationId,
          },
        });

        if (!membership) {
          return NextResponse.json(
            { error: 'Access denied to this organization' },
            { status: 403 }
          );
        }
      }

      pathaoService = await getPathaoService(organizationId);
    }

    if (!pathaoService) {
      return NextResponse.json(
        { error: 'Failed to initialize Pathao service' },
        { status: 500 }
      );
    }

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

