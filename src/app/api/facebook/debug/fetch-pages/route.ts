/**
 * Facebook Pages Fetching - Alternative Methods
 * 
 * Implements multiple strategies to fetch Facebook Pages when /me/accounts fails
 * 
 * GET /api/facebook/debug/fetch-pages?integrationId=xxx
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

interface PageData {
  id: string;
  name: string;
  access_token?: string;
  category?: string;
  tasks?: string[];
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const integrationId = searchParams.get('integrationId');
    const pageId = searchParams.get('pageId'); // Optional: specific page to test

    if (!integrationId) {
      return NextResponse.json(
        { error: 'Missing integrationId parameter' },
        { status: 400 }
      );
    }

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

    if (!integration || !integration.store.organization.memberships.length) {
      return NextResponse.json(
        { error: 'Integration not found or unauthorized' },
        { status: 404 }
      );
    }

    const accessToken = integration.pageAccessToken;
    if (!accessToken) {
      return NextResponse.json(
        { error: 'No access token found' },
        { status: 400 }
      );
    }

    type ResultValue = { success: boolean; data?: unknown; error?: string; [key: string]: unknown };
    const results: Record<string, ResultValue> = {};

    // METHOD 1: Standard /me/accounts (likely failing)
    console.log('[Fetch Pages] Method 1: /me/accounts');
    try {
      const url1 = new URL('https://graph.facebook.com/v21.0/me/accounts');
      url1.searchParams.append('access_token', accessToken);
      url1.searchParams.append('fields', 'id,name,access_token,tasks,category');
      url1.searchParams.append('limit', '100');
      url1.searchParams.append('debug', 'all');

      const response1 = await fetch(url1.toString());
      const data1 = await response1.json();

      results.method1_me_accounts = {
        success: response1.ok && data1.data?.length > 0,
        statusCode: response1.status,
        pageCount: data1.data?.length || 0,
        data: data1.data || [],
        error: data1.error,
        debugMessages: data1.__debug__?.messages,
      };
    } catch (error) {
      results.method1_me_accounts = {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }

    // METHOD 2: Get user's businesses, then query pages
    console.log('[Fetch Pages] Method 2: /me/businesses -> pages');
    try {
      const url2 = new URL('https://graph.facebook.com/v21.0/me/businesses');
      url2.searchParams.append('access_token', accessToken);
      url2.searchParams.append('fields', 'id,name');

      const response2 = await fetch(url2.toString());
      const data2 = await response2.json();

      if (response2.ok && data2.data && data2.data.length > 0) {
        // For each business, get owned pages
        const businessPages: PageData[] = [];
        for (const business of data2.data) {
          const businessPagesUrl = new URL(
            `https://graph.facebook.com/v21.0/${business.id}/owned_pages`
          );
          businessPagesUrl.searchParams.append('access_token', accessToken);
          businessPagesUrl.searchParams.append('fields', 'id,name,category');

          const pagesResponse = await fetch(businessPagesUrl.toString());
          const pagesData = await pagesResponse.json();

          if (pagesData.data) {
            businessPages.push(...pagesData.data);
          }
        }

        results.method2_businesses_pages = {
          success: businessPages.length > 0,
          businessCount: data2.data.length,
          pageCount: businessPages.length,
          businesses: data2.data,
          pages: businessPages,
        };
      } else {
        results.method2_businesses_pages = {
          success: false,
          error: data2.error || 'No businesses found or permission denied',
        };
      }
    } catch (error) {
      results.method2_businesses_pages = {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }

    // METHOD 3: Direct page access (if pageId provided)
    if (pageId) {
      console.log(`[Fetch Pages] Method 3: Direct access /${pageId}`);
      try {
        const url3 = new URL(`https://graph.facebook.com/v21.0/${pageId}`);
        url3.searchParams.append('access_token', accessToken);
        url3.searchParams.append('fields', 'id,name,access_token,tasks,category');

        const response3 = await fetch(url3.toString());
        const data3 = await response3.json();

        results.method3_direct_page_access = {
          success: response3.ok && !data3.error,
          statusCode: response3.status,
          pageData: data3,
          error: data3.error,
        };
      } catch (error) {
        results.method3_direct_page_access = {
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        };
      }
    }

    // METHOD 4: Get user info and check page_id from token
    console.log('[Fetch Pages] Method 4: Token introspection');
    try {
      const url4 = new URL('https://graph.facebook.com/v21.0/debug_token');
      url4.searchParams.append('input_token', accessToken);
      url4.searchParams.append(
        'access_token',
        `${process.env.FACEBOOK_APP_ID}|${process.env.FACEBOOK_APP_SECRET}`
      );

      const response4 = await fetch(url4.toString());
      const data4 = await response4.json();

      results.method4_token_introspection = {
        success: response4.ok,
        granularScopes: data4.data?.granular_scopes,
        scopes: data4.data?.scopes,
        userId: data4.data?.user_id,
      };
    } catch (error) {
      results.method4_token_introspection = {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }

    // SUMMARY: Which method worked?
    const workingMethods = Object.entries(results)
      .filter(([_, value]) => value.success)
      .map(([key]) => key);

    return NextResponse.json({
      success: workingMethods.length > 0,
      summary: {
        totalMethods: Object.keys(results).length,
        workingMethods,
        recommendation:
          workingMethods.length > 0
            ? `Use ${workingMethods[0]} to fetch pages`
            : 'All methods failed. Check token permissions and user roles.',
      },
      results,
      documentation: {
        method1: 'Standard /me/accounts - requires pages_show_list + business_management',
        method2: '/me/businesses + /{business-id}/owned_pages - requires business_management',
        method3: 'Direct /{page-id} access - works if you know the Page ID',
        method4: 'Token introspection - shows granular scopes and permissions',
      },
    });
  } catch (error) {
    console.error('[Fetch Pages] Error:', error);
    return NextResponse.json(
      {
        error: 'Failed to fetch pages',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
