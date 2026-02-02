/**
 * Facebook OAuth API Routes Example
 * 
 * These are example implementations showing how to use the oauth-service.ts
 * in Next.js API routes for the complete Facebook Shop integration flow.
 * 
 * Copy these to your src/app/api/integrations/facebook/ directory and adapt as needed.
 */

// ============================================================================
// src/app/api/integrations/facebook/connect/route.ts
// ============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { generateOAuthUrl } from '@/lib/integrations/facebook/oauth-service';
import { prisma } from '@/lib/prisma';

/**
 * POST /api/integrations/facebook/connect
 * 
 * Initiates Facebook OAuth flow for a store
 * 
 * Body: { storeId: string }
 * Returns: { url: string, state: string }
 */
export async function POST(req: NextRequest) {
  try {
    // 1. Check authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // 2. Get and validate storeId
    const { storeId } = await req.json();
    if (!storeId) {
      return NextResponse.json(
        { error: 'storeId is required' },
        { status: 400 }
      );
    }

    // 3. Verify user has access to store
    const store = await prisma.store.findFirst({
      where: {
        id: storeId,
        storeStaff: {
          some: {
            userId: session.user.id,
          },
        },
      },
    });

    if (!store) {
      return NextResponse.json(
        { error: 'Store not found or access denied' },
        { status: 404 }
      );
    }

    // 4. Generate OAuth URL
    const redirectUri = `${process.env.NEXTAUTH_URL}/api/integrations/facebook/callback`;
    const { url, state } = await generateOAuthUrl(storeId, redirectUri);

    // 5. TODO: Store state temporarily for validation
    // await storeOAuthState({ state, storeId, redirectUri, ... });

    return NextResponse.json({ url, state });
  } catch (error) {
    console.error('Failed to generate OAuth URL:', error);
    return NextResponse.json(
      { error: 'Failed to start Facebook connection' },
      { status: 500 }
    );
  }
}

// ============================================================================
// src/app/api/integrations/facebook/callback/route.ts
// ============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getPageAccessTokens, exchangeCodeForToken, exchangeForLongLivedToken } from '@/lib/integrations/facebook/oauth-service';

/**
 * GET /api/integrations/facebook/callback?code=xxx&state=xxx
 * 
 * Handles Facebook OAuth callback
 * 
 * Query params: code, state
 * Returns: { pages: Array<{ id, name, category }> }
 */
export async function GET(req: NextRequest) {
  try {
    // 1. Check authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.redirect(new URL('/login', req.url));
    }

    // 2. Get code and state from callback
    const { searchParams } = new URL(req.url);
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const error = searchParams.get('error');

    // 3. Handle user denial
    if (error === 'access_denied') {
      return NextResponse.redirect(
        new URL('/dashboard/integrations?error=facebook_denied', req.url)
      );
    }

    // 4. Validate required params
    if (!code || !state) {
      return NextResponse.redirect(
        new URL('/dashboard/integrations?error=invalid_callback', req.url)
      );
    }

    // 5. TODO: Validate state
    // const storedState = await retrieveOAuthState(state);
    // if (!storedState) {
    //   return NextResponse.redirect(
    //     new URL('/dashboard/integrations?error=invalid_state', req.url)
    //   );
    // }

    // 6. Exchange code for token
    const redirectUri = `${process.env.NEXTAUTH_URL}/api/integrations/facebook/callback`;
    const shortToken = await exchangeCodeForToken(code, redirectUri);
    const { token: longToken } = await exchangeForLongLivedToken(shortToken);

    // 7. Get user's pages
    const pages = await getPageAccessTokens(longToken);

    // 8. Store pages temporarily and redirect to page selector
    // In production, store pages in session/database with code
    // For this example, we'll redirect to a page selector with query params

    const pagesParam = encodeURIComponent(JSON.stringify(
      pages.map(p => ({ id: p.id, name: p.name, category: p.category }))
    ));

    return NextResponse.redirect(
      new URL(
        `/dashboard/integrations/facebook/select-page?state=${state}&pages=${pagesParam}`,
        req.url
      )
    );
  } catch (error) {
    console.error('Facebook callback error:', error);
    return NextResponse.redirect(
      new URL('/dashboard/integrations?error=facebook_callback_failed', req.url)
    );
  }
}

// ============================================================================
// src/app/api/integrations/facebook/complete/route.ts
// ============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { completeOAuthFlow, OAuthError } from '@/lib/integrations/facebook/oauth-service';

/**
 * POST /api/integrations/facebook/complete
 * 
 * Completes Facebook OAuth flow with selected page
 * 
 * Body: { code: string, storeId: string, pageId: string }
 * Returns: { success: true, integration: { id, pageId, pageName } }
 */
export async function POST(req: NextRequest) {
  try {
    // 1. Check authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // 2. Get request body
    const { code, storeId, pageId } = await req.json();

    if (!code || !storeId || !pageId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // 3. Verify user has access to store
    const store = await prisma.store.findFirst({
      where: {
        id: storeId,
        storeStaff: {
          some: {
            userId: session.user.id,
          },
        },
      },
    });

    if (!store) {
      return NextResponse.json(
        { error: 'Store not found or access denied' },
        { status: 404 }
      );
    }

    // 4. Complete OAuth flow
    const redirectUri = `${process.env.NEXTAUTH_URL}/api/integrations/facebook/callback`;
    
    const integration = await completeOAuthFlow({
      code,
      storeId,
      redirectUri,
      selectedPageId: pageId,
    });

    // 5. Return success
    return NextResponse.json({
      success: true,
      integration: {
        id: integration.id,
        pageId: integration.pageId,
        pageName: integration.pageName,
        pageCategory: integration.pageCategory,
      },
    });
  } catch (error) {
    console.error('Failed to complete OAuth flow:', error);

    if (error instanceof OAuthError) {
      return NextResponse.json(
        {
          error: error.message,
          code: error.code,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to complete Facebook connection' },
      { status: 500 }
    );
  }
}

// ============================================================================
// src/app/api/integrations/facebook/disconnect/route.ts
// ============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { revokeAccess, OAuthError } from '@/lib/integrations/facebook/oauth-service';
import { prisma } from '@/lib/prisma';

/**
 * DELETE /api/integrations/facebook/disconnect
 * 
 * Disconnects Facebook integration
 * 
 * Body: { integrationId: string }
 * Returns: { success: true }
 */
export async function DELETE(req: NextRequest) {
  try {
    // 1. Check authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // 2. Get integration ID
    const { integrationId } = await req.json();
    if (!integrationId) {
      return NextResponse.json(
        { error: 'integrationId is required' },
        { status: 400 }
      );
    }

    // 3. Verify user has access to integration's store
    const integration = await prisma.facebookIntegration.findUnique({
      where: { id: integrationId },
      include: {
        store: {
          include: {
            storeStaff: {
              where: { userId: session.user.id },
            },
          },
        },
      },
    });

    if (!integration || integration.store.storeStaff.length === 0) {
      return NextResponse.json(
        { error: 'Integration not found or access denied' },
        { status: 404 }
      );
    }

    // 4. Revoke access
    await revokeAccess(integrationId);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to disconnect Facebook:', error);

    if (error instanceof OAuthError) {
      return NextResponse.json(
        {
          error: error.message,
          code: error.code,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to disconnect Facebook' },
      { status: 500 }
    );
  }
}

// ============================================================================
// src/app/api/integrations/facebook/status/route.ts
// ============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { validateToken } from '@/lib/integrations/facebook/oauth-service';
import { decrypt } from '@/lib/integrations/facebook/encryption';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/integrations/facebook/status?storeId=xxx
 * 
 * Gets Facebook integration status for a store
 * 
 * Query params: storeId
 * Returns: { connected: boolean, integration?: {...} }
 */
export async function GET(req: NextRequest) {
  try {
    // 1. Check authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // 2. Get storeId
    const { searchParams } = new URL(req.url);
    const storeId = searchParams.get('storeId');

    if (!storeId) {
      return NextResponse.json(
        { error: 'storeId is required' },
        { status: 400 }
      );
    }

    // 3. Verify user has access to store
    const store = await prisma.store.findFirst({
      where: {
        id: storeId,
        storeStaff: {
          some: {
            userId: session.user.id,
          },
        },
      },
    });

    if (!store) {
      return NextResponse.json(
        { error: 'Store not found or access denied' },
        { status: 404 }
      );
    }

    // 4. Get integration
    const integration = await prisma.facebookIntegration.findUnique({
      where: { storeId },
    });

    if (!integration) {
      return NextResponse.json({ connected: false });
    }

    // 5. Validate token (optional - can be slow)
    let tokenValid = true;
    try {
      const token = decrypt(integration.accessToken);
      const info = await validateToken(token);
      tokenValid = info.is_valid;
    } catch (error) {
      console.error('Failed to validate token:', error);
      tokenValid = false;
    }

    return NextResponse.json({
      connected: true,
      integration: {
        id: integration.id,
        pageId: integration.pageId,
        pageName: integration.pageName,
        pageCategory: integration.pageCategory,
        isActive: integration.isActive,
        tokenValid,
        lastSyncAt: integration.lastSyncAt,
        errorCount: integration.errorCount,
        lastError: integration.lastError,
      },
    });
  } catch (error) {
    console.error('Failed to get integration status:', error);
    return NextResponse.json(
      { error: 'Failed to get integration status' },
      { status: 500 }
    );
  }
}
