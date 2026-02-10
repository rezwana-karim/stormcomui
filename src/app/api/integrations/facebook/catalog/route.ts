/**
 * Catalog Creation Route
 * 
 * Creates a new product catalog in Facebook Commerce Manager.
 * 
 * @route POST /api/integrations/facebook/catalog
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { ProductSyncService } from '@/lib/integrations/facebook/product-sync-service';
import { decrypt } from '@/lib/integrations/facebook/encryption';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { catalogName } = await request.json();

    if (!catalogName) {
      return NextResponse.json(
        { error: 'Catalog name is required' },
        { status: 400 }
      );
    }

    // Get user's store and Facebook integration
    const membership = await prisma.membership.findFirst({
      where: {
        userId: session.user.id,
        role: { in: ['OWNER', 'ADMIN'] },
      },
      include: {
        organization: {
          include: {
            store: {
              include: {
                facebookIntegration: true,
              },
            },
          },
        },
      },
    });

    if (!membership?.organization?.store) {
      return NextResponse.json(
        { error: 'Store not found' },
        { status: 404 }
      );
    }

    const integration = membership.organization.store.facebookIntegration;

    if (!integration || !integration.isActive) {
      return NextResponse.json(
        { error: 'Facebook integration not found or inactive' },
        { status: 404 }
      );
    }

    if (integration.catalogId) {
      return NextResponse.json(
        { error: 'Catalog already exists', catalogId: integration.catalogId },
        { status: 400 }
      );
    }

    // Get or fetch business ID
    let businessId = integration.businessId;
    const pageAccessToken = decrypt(integration.accessToken);

    // If no business ID, fetch it from Facebook and cache it
    if (!businessId) {
      try {
        const pageResponse = await fetch(
          `https://graph.facebook.com/v21.0/${integration.pageId}?fields=business{id,name}&access_token=${pageAccessToken}`
        );

        if (!pageResponse.ok) {
          const error = await pageResponse.json();
          throw new Error(error.error?.message || 'Failed to fetch business ID');
        }

        const pageData = await pageResponse.json();
        
        if (!pageData.business?.id) {
          return NextResponse.json(
            { 
              error: 'This Facebook Page is not associated with a Business Manager. Please connect your page to a Business Manager at business.facebook.com before creating a catalog.' 
            },
            { status: 400 }
          );
        }

        businessId = pageData.business.id;

        // Update integration with business ID for future use
        await prisma.facebookIntegration.update({
          where: { id: integration.id },
          data: { businessId },
        });
      } catch (error) {
        console.error('Failed to fetch business ID:', error);
        return NextResponse.json(
          { 
            error: error instanceof Error ? error.message : 'Failed to fetch business information from Facebook' 
          },
          { status: 500 }
        );
      }
    }

    // Ensure businessId is valid before creating catalog
    if (!businessId) {
      return NextResponse.json(
        { error: 'Business ID not found. Please ensure your Facebook Page is connected to a Business Manager.' },
        { status: 400 }
      );
    }

    // Create catalog
    const result = await ProductSyncService.createCatalog(
      integration.id,
      businessId,
      catalogName,
      pageAccessToken
    );

    if (result.error) {
      return NextResponse.json(
        { error: result.error },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      catalogId: result.catalogId,
      message: 'Catalog created successfully',
    });
  } catch (error) {
    console.error('Catalog creation error:', error);
    return NextResponse.json(
      { error: 'Failed to create catalog' },
      { status: 500 }
    );
  }
}

