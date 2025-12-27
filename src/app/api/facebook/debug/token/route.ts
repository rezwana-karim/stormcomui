/**
 * Facebook Access Token Debugging Endpoint
 * 
 * Comprehensive diagnostics for Facebook Graph API token issues
 * Use this to debug why /me/accounts returns empty arrays
 * 
 * GET /api/facebook/debug/token?integrationId=xxx
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

interface FacebookDebugTokenResponse {
  data: {
    app_id: string;
    type: string;
    application: string;
    data_access_expires_at: number;
    expires_at: number;
    is_valid: boolean;
    issued_at: number;
    scopes: string[];
    granular_scopes?: Array<{
      scope: string;
      target_ids?: string[];
    }>;
    user_id: string;
  };
}

interface FacebookPermissionsResponse {
  data: Array<{
    permission: string;
    status: 'granted' | 'declined' | 'expired';
  }>;
}

interface DebugResult {
  tokenInfo: {
    isValid: boolean;
    expiresAt: string;
    userId: string;
    appId: string;
    scopes: string[];
    granularScopes?: unknown;
  };
  permissions: {
    granted: string[];
    missing: string[];
    required: string[];
  };
  diagnostics: {
    hasBusinessManagement: boolean;
    hasPagesShowList: boolean;
    canAccessPages: boolean;
    recommendedAction: string;
  };
  alternativeApis: {
    meAccounts: string;
    mePermissions: string;
    debugToken: string;
    directPageAccess: string;
  };
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const integrationId = searchParams.get('integrationId');

    if (!integrationId) {
      return NextResponse.json(
        { error: 'Missing integrationId parameter' },
        { status: 400 }
      );
    }

    // Get integration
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
        { error: 'No access token found for this integration' },
        { status: 400 }
      );
    }

    // Required permissions for /me/accounts to work
    const requiredPermissions = [
      'pages_show_list',
      'business_management', // CRITICAL: Required for Business Manager pages
    ];

    const recommendedPermissions = [
      'pages_read_engagement',
      'pages_manage_metadata',
    ];

    // 1. Debug the access token
    const debugTokenUrl = new URL('https://graph.facebook.com/v21.0/debug_token');
    debugTokenUrl.searchParams.append('input_token', accessToken);
    debugTokenUrl.searchParams.append(
      'access_token',
      `${process.env.FACEBOOK_APP_ID}|${process.env.FACEBOOK_APP_SECRET}`
    );

    const debugResponse = await fetch(debugTokenUrl.toString());
    const debugData: FacebookDebugTokenResponse = await debugResponse.json();

    console.log('[Token Debug] Token info:', JSON.stringify(debugData, null, 2));

    // 2. Get granted permissions
    const permissionsUrl = new URL('https://graph.facebook.com/v21.0/me/permissions');
    permissionsUrl.searchParams.append('access_token', accessToken);

    const permissionsResponse = await fetch(permissionsUrl.toString());
    const permissionsData: FacebookPermissionsResponse = await permissionsResponse.json();

    console.log('[Token Debug] Permissions:', JSON.stringify(permissionsData, null, 2));

    const grantedPermissions = permissionsData.data
      .filter((p) => p.status === 'granted')
      .map((p) => p.permission);

    const missingPermissions = requiredPermissions.filter(
      (p) => !grantedPermissions.includes(p)
    );

    // 3. Test /me/accounts endpoint
    const accountsUrl = new URL('https://graph.facebook.com/v21.0/me/accounts');
    accountsUrl.searchParams.append('access_token', accessToken);
    accountsUrl.searchParams.append('fields', 'id,name,access_token,tasks');
    accountsUrl.searchParams.append('limit', '100');
    accountsUrl.searchParams.append('debug', 'all');

    const accountsResponse = await fetch(accountsUrl.toString());
    const accountsData = await accountsResponse.json();

    console.log('[Token Debug] Accounts response:', JSON.stringify(accountsData, null, 2));

    // 4. Build diagnostics
    const hasBusinessManagement = grantedPermissions.includes('business_management');
    const hasPagesShowList = grantedPermissions.includes('pages_show_list');
    const canAccessPages = accountsData.data && accountsData.data.length > 0;

    let recommendedAction = '';
    if (!hasBusinessManagement) {
      recommendedAction = `CRITICAL: Missing 'business_management' permission. This is REQUIRED for Pages owned by Business Manager. 
      
ACTION REQUIRED:
1. Add 'business_management' to OAuth scopes in /api/facebook/auth/initiate
2. Re-authenticate the user to grant this permission
3. For Standard Access: User must have a Role on the Facebook App
4. For Advanced Access: Requires App Review + Business Verification

See: https://developers.facebook.com/docs/graph-api/changelog/non-versioned-changes/nvc-2023#user-accounts`;
    } else if (!hasPagesShowList) {
      recommendedAction = `Missing 'pages_show_list' permission. Add to OAuth scopes and re-authenticate.`;
    } else if (!canAccessPages) {
      recommendedAction = `All permissions granted but no Pages returned. Possible causes:
1. User is not Admin on any Pages
2. User is not listed as Admin/Developer/Tester in Facebook App settings
3. Page is not yet migrated to New Pages Experience
4. Try accessing Page directly using /{page-id} endpoint

WORKAROUND: Use manual Page ID entry (already implemented in your app)`;
    } else {
      recommendedAction = 'All checks passed! Pages should be accessible.';
    }

    const result: DebugResult = {
      tokenInfo: {
        isValid: debugData.data?.is_valid || false,
        expiresAt: debugData.data?.expires_at
          ? new Date(debugData.data.expires_at * 1000).toISOString()
          : 'N/A',
        userId: debugData.data?.user_id || 'N/A',
        appId: debugData.data?.app_id || 'N/A',
        scopes: debugData.data?.scopes || [],
        granularScopes: debugData.data?.granular_scopes,
      },
      permissions: {
        granted: grantedPermissions,
        missing: missingPermissions,
        required: [...requiredPermissions, ...recommendedPermissions],
      },
      diagnostics: {
        hasBusinessManagement,
        hasPagesShowList,
        canAccessPages,
        recommendedAction,
      },
      alternativeApis: {
        meAccounts: 'https://graph.facebook.com/v21.0/me/accounts?fields=id,name,access_token,tasks',
        mePermissions: 'https://graph.facebook.com/v21.0/me/permissions',
        debugToken: 'https://graph.facebook.com/v21.0/debug_token?input_token=YOUR_TOKEN',
        directPageAccess: 'https://graph.facebook.com/v21.0/{PAGE_ID}?fields=id,name,access_token',
      },
    };

    return NextResponse.json({
      success: true,
      data: result,
      rawResponses: {
        debugToken: debugData,
        permissions: permissionsData,
        accounts: accountsData,
      },
    });
  } catch (error) {
    console.error('[Token Debug] Error:', error);
    return NextResponse.json(
      {
        error: 'Failed to debug token',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
