/**
 * Facebook OAuth Initiation Endpoint
 * 
 * Initiates Facebook OAuth flow for connecting a Facebook Page to a store
 * 
 * GET /api/facebook/auth/initiate
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { randomBytes } from 'crypto';

const FACEBOOK_OAUTH_URL = 'https://www.facebook.com/v21.0/dialog/oauth';

/**
 * Get Facebook OAuth scopes based on access level
 * 
 * STANDARD ACCESS (default):
 * - Works immediately with no app review
 * - Only for users with Role on app (admin, developer, tester)
 * - Perfect for development and testing
 * 
 * ADVANCED ACCESS:
 * - Requires Facebook App Review (3-7 days) + Business Verification (1-3 weeks)
 * - Works with any user
 * - Required for production
 * 
 * Set FACEBOOK_ACCESS_LEVEL="STANDARD" or "ADVANCED" in environment variables
 */
function getFacebookOAuthScopes(): string[] {
  const accessLevel = process.env.FACEBOOK_ACCESS_LEVEL || 'STANDARD';
  
  if (accessLevel === 'STANDARD') {
    // Standard Access - Works immediately for team members only
    // Perfect for development, testing, and internal tools
    return [
      'email',                      // Auto-granted in Standard Access
      'public_profile',             // Auto-granted in Standard Access
      'pages_show_list',            // List Pages (works for role holders)
      'pages_manage_metadata',      // Manage Page settings (works for role holders)
      'pages_read_engagement',      // Read Page engagement (works for role holders)
      'business_management',        // ⚠️ CRITICAL: Required for Business Manager pages (2023+ requirement)
      //                            // Without this, /me/accounts returns empty array for Pages owned by Business
      //                            // See: https://developers.facebook.com/docs/graph-api/changelog/non-versioned-changes/nvc-2023#user-accounts
    ];
  }
  
  // Advanced Access - Requires App Review + Business Verification
  // Required for production with external users and commerce features
  return [
    'email',                              // User email (basic info)
    'business_management',                // REQUIRED gateway permission for commerce
    'catalog_management',                 // Manage product catalogs
    'commerce_account_read_orders',       // Read commerce orders
    'commerce_account_manage_orders',     // Manage commerce orders
    'pages_show_list',                    // List Facebook Pages
    'pages_read_engagement',              // Read Page engagement
    'pages_manage_metadata',              // Manage Page settings
    'pages_messaging',                    // Send/receive Messenger messages
    'instagram_business_basic',           // Instagram Business account access (replaces deprecated instagram_basic)
    'instagram_content_publish',          // Publish Instagram content
  ];
}

/**
 * Get OAuth redirect URI with proper fallback
 * Prioritizes: NEXT_PUBLIC_APP_URL > NEXTAUTH_URL > localhost
 */
function getRedirectUri(): string {
  // Try NEXT_PUBLIC_APP_URL first (production)
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return `${process.env.NEXT_PUBLIC_APP_URL}/api/facebook/auth/callback`;
  }
  
  // Fallback to NEXTAUTH_URL (might include port)
  if (process.env.NEXTAUTH_URL) {
    return `${process.env.NEXTAUTH_URL}/api/facebook/auth/callback`;
  }
  
  // Last resort: localhost (development)
  return 'http://localhost:3000/api/facebook/auth/callback';
}

async function initiateOAuth(req: NextRequest, isPost: boolean = false) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Parse request body for organizationId/slug (POST only)
    let body: { organizationId?: string; slug?: string } = {};
    if (isPost) {
      try {
        body = await req.json();
      } catch {
        // Body is optional, will use first store if not provided
      }
    }

    const { organizationId, slug } = body;

    // Get user's store for the SPECIFIC organization
    const store = await prisma.store.findFirst({
      where: {
        ...(organizationId ? { organizationId } : {}),
        ...(slug ? { organization: { slug } } : {}),
        organization: {
          memberships: {
            some: {
              userId: session.user.id,
            },
          },
        },
      },
    });

    if (!store) {
      return NextResponse.json(
        { error: 'No store found for user' },
        { status: 404 }
      );
    }

    // Check if Facebook App credentials are configured
    if (!process.env.FACEBOOK_APP_ID || !process.env.FACEBOOK_APP_SECRET) {
      return NextResponse.json(
        { error: 'Facebook App not configured. Contact administrator.' },
        { status: 500 }
      );
    }

    // Generate random state for CSRF protection
    const state = randomBytes(32).toString('hex');

    // Store state in database for verification
    await prisma.facebookIntegration.upsert({
      where: { storeId: store.id },
      create: {
        storeId: store.id,
        pageId: '', // Will be filled after OAuth
        pageName: '',
        pageAccessToken: '',
        oauthState: state,
        isActive: false,
      },
      update: {
        oauthState: state,
      },
    });

    // Build OAuth URL with improved environment variable handling
    const redirectUri = getRedirectUri();
    const scopes = getFacebookOAuthScopes();
    const accessLevel = process.env.FACEBOOK_ACCESS_LEVEL || 'STANDARD';
    
    console.log(`[Facebook OAuth] Initiating with ${accessLevel} access level`);
    console.log(`[Facebook OAuth] Redirect URI: ${redirectUri}`);
    console.log(`[Facebook OAuth] Scopes: ${scopes.join(', ')}`);

    const oauthUrl = new URL(FACEBOOK_OAUTH_URL);
    oauthUrl.searchParams.append('client_id', process.env.FACEBOOK_APP_ID);
    oauthUrl.searchParams.append('redirect_uri', redirectUri);
    oauthUrl.searchParams.append('state', state);
    oauthUrl.searchParams.append('scope', scopes.join(','));
    oauthUrl.searchParams.append('response_type', 'code');

    // For POST requests, return JSON with url; for GET, redirect
    if (isPost) {
      return NextResponse.json({ 
        url: oauthUrl.toString(),
        accessLevel,
        redirectUri,
        scopes,
      });
    }
    return NextResponse.redirect(oauthUrl.toString());
  } catch (error) {
    console.error('Facebook OAuth initiation error:', error);
    
    // Check if it's a scope-related error
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    if (errorMessage.includes('scope') || errorMessage.includes('permission')) {
      return NextResponse.json(
        { 
          error: `Facebook OAuth scope error: ${errorMessage}`,
          hint: 'Your Facebook app may need Advanced Access approval. Set FACEBOOK_ACCESS_LEVEL=STANDARD for testing with team members only.',
          docs: 'https://developers.facebook.com/docs/graph-api/overview/access-levels/'
        },
        { status: 500 }
      );
    }
    
    return NextResponse.json(
      { error: `Failed to initiate Facebook OAuth: ${errorMessage}` },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  return initiateOAuth(req, false);
}

export async function POST(req: NextRequest) {
  return initiateOAuth(req, true);
}
