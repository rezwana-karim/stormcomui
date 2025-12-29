/**
 * Facebook Manual Page Connection Endpoint
 * 
 * Allows users to connect a Facebook Page by entering the Page ID manually
 * This is useful when:
 * - Standard Access doesn't return the user's Pages
 * - User is not listed in the Facebook App's team roles
 * - User knows their Page ID and wants to bypass automatic detection
 * 
 * POST /api/facebook/auth/connect-page
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/**
 * Sanitize user input for safe logging.
 * Removes control characters that could be used for log injection attacks.
 */
function sanitizeForLog(input: string | null | undefined): string {
  if (!input) return '';
  return input.replace(/[\x00-\x1F\x7F\r\n\t]/g, '');
}

/**
 * Validate that a Facebook Page ID is in the expected numeric format.
 * Prevents SSRF attacks through URL manipulation.
 * 
 * @param pageId - The page ID to validate
 * @returns true if the page ID is a valid numeric string
 */
function validatePageId(pageId: string): boolean {
  return /^\d+$/.test(pageId);
}

export async function POST(req: NextRequest) {
  try {
    // Verify authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Parse request body
    const body = await req.json();
    const { pageId, integrationId } = body;

    if (!pageId || !integrationId) {
      return NextResponse.json(
        { error: 'Missing pageId or integrationId' },
        { status: 400 }
      );
    }

    // SSRF Prevention: Validate Page ID format before using in URL
    if (!validatePageId(pageId)) {
      console.error(`[Manual Page Connection] Invalid pageId format: ${sanitizeForLog(pageId)}`);
      return NextResponse.json(
        { error: 'Invalid Page ID format. Page ID must contain only numbers.' },
        { status: 400 }
      );
    }

    // Get the pending integration
    const integration = await prisma.facebookIntegration.findUnique({
      where: { id: integrationId },
      include: { 
        store: {
          include: {
            organization: {
              include: {
                memberships: {
                  where: { userId: session.user.id },
                },
              },
            },
          },
        },
      },
    });

    if (!integration) {
      return NextResponse.json(
        { error: 'Integration not found' },
        { status: 404 }
      );
    }

    // Verify the integration belongs to the user's organization
    if (!integration.store.organization.memberships.length) {
      return NextResponse.json(
        { error: 'Unauthorized - Integration does not belong to your organization' },
        { status: 403 }
      );
    }

    // Check if integration already has pageAccessToken (from OAuth flow)
    if (!integration.pageAccessToken) {
      return NextResponse.json(
        { error: 'No access token found. Please complete OAuth flow first.' },
        { status: 400 }
      );
    }

    console.log(`[Manual Page Connection] Verifying Page ID ${sanitizeForLog(pageId)} for integration ${sanitizeForLog(integrationId)}...`);

    // Verify the Page ID is accessible with the page access token
    try {
      const pageUrl = new URL(`https://graph.facebook.com/v21.0/${pageId}`);
      pageUrl.searchParams.append('access_token', integration.pageAccessToken);
      pageUrl.searchParams.append('fields', 'id,name,access_token,tasks,category');
      pageUrl.searchParams.append('debug', 'all');

      const pageResponse = await fetch(pageUrl.toString());
      const pageData = await pageResponse.json();

      console.log('[Manual Page Connection] Page verification response:', JSON.stringify({
        ok: pageResponse.ok,
        status: pageResponse.status,
        hasError: !!pageData.error,
        error: pageData.error,
        pageId: pageData.id,
        pageName: pageData.name,
      }, null, 2));

      // Check if we got an error
      if (!pageResponse.ok || pageData.error) {
        const errorMessage = pageData.error?.message || 'Failed to access Facebook Page';
        const errorCode = pageData.error?.code;
        
        console.error('[Manual Page Connection] Page verification failed:', pageData.error);

        // Provide specific error messages
        let userMessage = errorMessage;
        if (errorCode === 803) {
          userMessage = 'You do not have permission to access this Page. Make sure you are an Admin on the Page.';
        } else if (errorCode === 100) {
          userMessage = 'Invalid Page ID. Please check the Page ID and try again.';
        } else if (errorCode === 190) {
          userMessage = 'Your access token has expired. Please reconnect your Facebook account.';
        }

        return NextResponse.json(
          { 
            error: userMessage,
            details: pageData.error,
            pageId
          },
          { status: 400 }
        );
      }

      // Verify we got valid page data
      if (!pageData.id || !pageData.name) {
        return NextResponse.json(
          { error: 'Invalid response from Facebook. Page data is incomplete.' },
          { status: 500 }
        );
      }

      // Get page access token (should be in the response if user has permissions)
      let pageAccessToken = pageData.access_token;
      
      // If page access token not in response, use existing token
      if (!pageAccessToken) {
        console.log('[Manual Page Connection] Page access token not in response, using existing token');
        pageAccessToken = integration.pageAccessToken;
      }

      // Update the integration with Page data
      const updatedIntegration = await prisma.facebookIntegration.update({
        where: { id: integrationId },
        data: {
          pageId: pageData.id,
          pageName: pageData.name,
          pageAccessToken: pageAccessToken,
          isActive: true,
          lastSyncAt: new Date(),
        },
      });

      console.log(`[Manual Page Connection] Successfully connected Page ${pageData.name} (${pageData.id})`);

      return NextResponse.json({
        success: true,
        message: 'Facebook Page connected successfully!',
        page: {
          id: pageData.id,
          name: pageData.name,
          category: pageData.category,
        },
        integration: {
          id: updatedIntegration.id,
          isActive: updatedIntegration.isActive,
        },
      });

    } catch (error) {
      console.error('[Manual Page Connection] Unexpected error verifying Page:', error);
      return NextResponse.json(
        { 
          error: 'Failed to verify Facebook Page. Please try again.',
          details: error instanceof Error ? error.message : 'Unknown error'
        },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error('[Manual Page Connection] Server error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
