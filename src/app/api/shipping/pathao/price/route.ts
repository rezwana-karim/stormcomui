import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getPathaoService, ITEM_TYPE, DELIVERY_TYPE } from '@/lib/services/pathao.service';
import { prisma } from '@/lib/prisma';

/**
 * POST /api/shipping/pathao/price
 * 
 * Calculate shipping price for a Pathao delivery
 * 
 * Body:
 * - organizationId: The store/organization ID for credentials
 * - recipientCityId: Destination city ID
 * - recipientZoneId: Destination zone ID
 * - itemWeight: Weight in kg
 * - deliveryType: 48 (normal) or 12 (express)
 * - itemType: 1 (document) or 2 (parcel)
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const {
      organizationId,
      recipientCityId,
      recipientZoneId,
      itemWeight = 0.5,
      deliveryType = DELIVERY_TYPE.NORMAL,
      itemType = ITEM_TYPE.PARCEL,
    } = body;

    if (!organizationId) {
      return NextResponse.json(
        { error: 'Organization ID is required' },
        { status: 400 }
      );
    }

    if (!recipientCityId || !recipientZoneId) {
      return NextResponse.json(
        { error: 'City and Zone are required' },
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

    // Get the store to check if it has pathaoStoreId
    const store = await prisma.store.findFirst({
      where: { organizationId },
      select: { pathaoStoreId: true },
    });

    if (!store?.pathaoStoreId) {
      return NextResponse.json(
        { error: 'Pathao pickup store not configured' },
        { status: 400 }
      );
    }

    // Get Pathao service (handles configuration internally)
    const pathaoService = await getPathaoService(organizationId);

    // Calculate price
    const priceInfo = await pathaoService.calculatePrice({
      store_id: store.pathaoStoreId,
      recipient_city: recipientCityId,
      recipient_zone: recipientZoneId,
      item_weight: itemWeight,
      delivery_type: deliveryType,
      item_type: itemType,
    });

    return NextResponse.json({
      success: true,
      price: priceInfo.price,
      discount: priceInfo.discount || 0,
      promo_discount: priceInfo.promo_discount || 0,
    });
  } catch (error) {
    console.error('Pathao price calculation error:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to calculate price',
      },
      { status: 500 }
    );
  }
}
