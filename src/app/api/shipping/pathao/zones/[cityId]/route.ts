// src/app/api/shipping/pathao/zones/[cityId]/route.ts
// Get zones for a specific city

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getPathaoService, getPathaoServiceByStoreId } from '@/lib/services/pathao.service';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ cityId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const params = await context.params;
    const cityId = parseInt(params.cityId);

    if (isNaN(cityId)) {
      return NextResponse.json({ error: 'Invalid city ID' }, { status: 400 });
    }

    const { searchParams } = new URL(req.url);
    const storeId = searchParams.get('storeId');
    const organizationId = searchParams.get('organizationId');

    if (!storeId && !organizationId) {
      return NextResponse.json({ error: 'Store ID or Organization ID required' }, { status: 400 });
    }

    // Check if user is a Super Admin
    const currentUser = await prisma.User.findUnique({
      where: { id: session.user.id },
      select: { isSuperAdmin: true },
    });
    const isSuperAdmin = currentUser?.isSuperAdmin ?? false;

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

      if (!isSuperAdmin) {
        const membership = await prisma.Membership.findFirst({
          where: {
            userId: session.user.id,
            organizationId: store.organizationId,
          },
        });

        if (!membership) {
          return NextResponse.json({ error: 'Access denied to this store' }, { status: 403 });
        }
      }

      pathaoService = await getPathaoServiceByStoreId(storeId);
    } else if (organizationId) {
      if (!isSuperAdmin) {
        const membership = await prisma.Membership.findFirst({
          where: {
            userId: session.user.id,
            organizationId,
          },
        });

        if (!membership) {
          return NextResponse.json({ error: 'Access denied to this organization' }, { status: 403 });
        }
      }

      pathaoService = await getPathaoService(organizationId);
    }

    if (!pathaoService) {
      return NextResponse.json({ error: 'Failed to initialize Pathao service' }, { status: 500 });
    }

    const zones = await pathaoService.getZones(cityId);

    return NextResponse.json({ success: true, zones });
  } catch (error: unknown) {
    console.error('Get zones error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch zones' },
      { status: 500 }
    );
  }
}
