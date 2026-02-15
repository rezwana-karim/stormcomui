// src/app/api/shipping/pathao/cities/route.ts
// Get list of Pathao cities

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getPathaoService, getPathaoServiceByStoreId, PathaoService } from '@/lib/services/pathao.service';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const storeId = searchParams.get('storeId');
    const organizationId = searchParams.get('organizationId');

    if (!storeId && !organizationId) {
      return NextResponse.json({ error: 'Store ID or Organization ID required' }, { status: 400 });
    }

    // SECURITY: Session required only for storeId-based access (admin/authenticated users)
    // organizationId-based access is allowed unauthenticated for guest checkout UX
    // This is safe because: (1) rate-limited, (2) returns empty array if Pathao not enabled,
    // (3) city data is public information, (4) read-only endpoint
    const session = await getServerSession(authOptions);
    const isAuthenticated = !!session?.user?.id;

    let pathaoService: PathaoService | null = null;
    let isSuperAdmin = false;

    if (storeId) {
      // storeId access requires authentication
      if (!isAuthenticated) {
        return NextResponse.json({ error: 'Authentication required for store access' }, { status: 401 });
      }

      // Check if user is a Super Admin
      const currentUser = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { isSuperAdmin: true },
      });
      isSuperAdmin = currentUser?.isSuperAdmin ?? false;

      // Verify user has access to this store
      const store = await prisma.store.findUnique({
        where: { id: storeId },
        select: { organizationId: true },
      });

      if (!store) {
        return NextResponse.json({ error: 'Store not found' }, { status: 404 });
      }

      if (!isSuperAdmin) {
        const membership = await prisma.membership.findFirst({
          where: {
            userId: session.user.id,
            organizationId: store.organizationId,
          },
        });

        if (!membership) {
          return NextResponse.json({ error: 'Access denied to this store' }, { status: 403 });
        }
      }

      try {
        pathaoService = await getPathaoServiceByStoreId(storeId);
      } catch (_e) {
        // Pathao not enabled for this store
        pathaoService = null;
      }
    } else if (organizationId) {
      // organizationId access: allowed unauthenticated for guest checkout
      // but authenticated users must have membership if not super admin
      if (isAuthenticated) {
        const currentUser = await prisma.user.findUnique({
          where: { id: session.user.id },
          select: { isSuperAdmin: true },
        });
        isSuperAdmin = currentUser?.isSuperAdmin ?? false;

        if (!isSuperAdmin) {
          const membership = await prisma.membership.findFirst({
            where: {
              userId: session.user.id,
              organizationId,
            },
          });

          if (!membership) {
            return NextResponse.json({ error: 'Access denied to this organization' }, { status: 403 });
          }
        }
      }

      try {
        pathaoService = await getPathaoService(organizationId);
      } catch (_e) {
        // Pathao not enabled for this organization
        pathaoService = null;
      }
    }

    // If pathaoService is not available (Pathao not enabled), return empty cities list
    // This allows stores without Pathao to still complete checkout without selecting Pathao delivery location
    if (!pathaoService) {
      return NextResponse.json({ success: true, cities: [] });
    }

    try {
      const cities = await pathaoService.getCities();
      return NextResponse.json({ success: true, cities });
    } catch (pathaoError: unknown) {
      // If Pathao cities API fails, return empty list
      console.error('Pathao cities error:', pathaoError);
      return NextResponse.json({ success: true, cities: [] });
    }
  } catch (error: unknown) {
    console.error('Get cities error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch cities' },
      { status: 500 }
    );
  }
}

