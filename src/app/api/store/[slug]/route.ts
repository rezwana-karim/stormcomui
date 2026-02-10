import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

/**
 * GET /api/store/[slug]
 * Get public store information by slug
 * Used by checkout to get organizationId for Pathao address selector
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    if (!slug) {
      return NextResponse.json(
        { error: 'Store slug is required' },
        { status: 400 }
      );
    }

    const store = await prisma.Store.findFirst({
      where: {
        slug,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        organizationId: true,
        // Public info only - no sensitive data
        currency: true,
        storefrontConfig: true,
      },
    });

    if (!store) {
      return NextResponse.json(
        { error: 'Store not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      store: {
        id: store.id,
        name: store.name,
        slug: store.slug,
        description: store.description,
        organizationId: store.organizationId,
        currency: store.currency,
        storefrontConfig: store.storefrontConfig,
      },
    });
  } catch (error) {
    console.error('Error fetching store:', error);
    return NextResponse.json(
      { error: 'Failed to fetch store' },
      { status: 500 }
    );
  }
}
