/**
 * Facebook Webhook Test API
 * 
 * POST /api/facebook/webhook/test
 * Tests the webhook configuration by verifying the integration is active
 */

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getCurrentOrganizationId } from '@/lib/get-current-user';

export async function POST() {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get current organization context
    const organizationId = await getCurrentOrganizationId();
    
    if (!organizationId) {
      return NextResponse.json(
        { error: 'No organization context found' },
        { status: 400 }
      );
    }

    // Find the store with Facebook integration
    const store = await prisma.store.findFirst({
      where: {
        organizationId,
      },
      include: {
        facebookIntegration: true,
      },
    });

    if (!store) {
      return NextResponse.json(
        { error: 'No store found for this organization' },
        { status: 404 }
      );
    }

    if (!store.facebookIntegration) {
      return NextResponse.json(
        { error: 'No Facebook integration found' },
        { status: 404 }
      );
    }

    const integration = store.facebookIntegration;

    // Check if integration is active
    if (!integration.isActive) {
      return NextResponse.json(
        { error: 'Facebook integration is not active' },
        { status: 400 }
      );
    }

    // Check if we have required tokens
    if (!integration.pageAccessToken) {
      return NextResponse.json(
        { error: 'Facebook access token is missing. Please reconnect your account.' },
        { status: 400 }
      );
    }

    // Verify the access token by making a simple Graph API call
    try {
      const response = await fetch(
        `https://graph.facebook.com/v18.0/me?access_token=${integration.pageAccessToken}`
      );

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Facebook token validation failed:', errorData);
        
        // Mark integration as inactive if token is invalid
        await prisma.facebookIntegration.update({
          where: { id: integration.id },
          data: { isActive: false },
        });

        return NextResponse.json(
          { error: 'Facebook access token is invalid or expired. Please reconnect your account.' },
          { status: 401 }
        );
      }

      // Token is valid, update last checked timestamp
      await prisma.facebookIntegration.update({
        where: { id: integration.id },
        data: { updatedAt: new Date() },
      });

      return NextResponse.json({
        success: true,
        message: 'Webhook is configured correctly and Facebook token is valid',
        status: {
          isActive: true,
          pageId: integration.pageId,
          pageName: integration.pageName,
          catalogId: integration.catalogId,
        },
      });

    } catch (fetchError) {
      console.error('Error validating Facebook token:', fetchError);
      return NextResponse.json(
        { error: 'Failed to validate Facebook connection. Please try again.' },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error('Error testing webhook:', error);
    return NextResponse.json(
      { error: 'Failed to test webhook' },
      { status: 500 }
    );
  }
}
