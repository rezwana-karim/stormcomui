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

export async function GET(req: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get user's store
    const store = await prisma.store.findFirst({
      where: {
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

    // Build OAuth URL
    const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/facebook/auth/callback`;
    
    const scopes = [
      'pages_show_list',
      'pages_read_engagement',
      'pages_manage_metadata',
      'commerce_manage_catalog',
      'commerce_manage_orders',
      'pages_messaging',
      'instagram_basic',
      'instagram_shopping_tag_products',
    ];

    const oauthUrl = new URL(FACEBOOK_OAUTH_URL);
    oauthUrl.searchParams.append('client_id', process.env.FACEBOOK_APP_ID);
    oauthUrl.searchParams.append('redirect_uri', redirectUri);
    oauthUrl.searchParams.append('state', state);
    oauthUrl.searchParams.append('scope', scopes.join(','));
    oauthUrl.searchParams.append('response_type', 'code');

    // Redirect to Facebook OAuth
    return NextResponse.redirect(oauthUrl.toString());
  } catch (error) {
    console.error('Facebook OAuth initiation error:', error);
    return NextResponse.json(
      { error: 'Failed to initiate Facebook OAuth' },
      { status: 500 }
    );
  }
}
