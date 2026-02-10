// src/app/api/shipping/pathao/calculate-price/route.ts
// Calculate shipping price for Pathao delivery

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getPathaoService, ITEM_TYPE, DELIVERY_TYPE } from '@/lib/services/pathao.service';

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const {
      organizationId,
      itemType, // 1=Document, 2=Parcel, 3=Fragile
      deliveryType, // 48=Normal, 12=On-demand
      itemWeight,
      recipientCity,
      recipientZone,
    } = body;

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

    // Get store configuration
    const store = await prisma.Store.findFirst({
      where: { organizationId },
      select: { pathaoStoreId: true },
    });

    if (!store?.pathaoStoreId) {
      return NextResponse.json({ error: 'Pathao store not configured' }, { status: 400 });
    }

    const pathaoService = await getPathaoService(organizationId);
    const priceInfo = await pathaoService.calculatePrice({
      store_id: store.pathaoStoreId,
      item_type: itemType || ITEM_TYPE.PARCEL, // Default to Parcel
      delivery_type: deliveryType || DELIVERY_TYPE.NORMAL, // Default to Normal
      item_weight: itemWeight || 1,
      recipient_city: recipientCity,
      recipient_zone: recipientZone,
    });

    return NextResponse.json({
      success: true,
      price: priceInfo.price,
      discount: priceInfo.discount || 0,
      currency: 'BDT',
    });
  } catch (error: unknown) {
    console.error('Calculate price error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to calculate price' },
      { status: 500 }
    );
  }
}

