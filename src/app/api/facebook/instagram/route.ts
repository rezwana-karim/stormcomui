/**
 * Instagram Shopping API Integration
 * 
 * Endpoints for managing Instagram Shopping features.
 * Works with the Facebook Commerce integration for product tagging.
 * 
 * GET /api/facebook/instagram - Get Instagram account status
 * POST /api/facebook/instagram - Connect Instagram business account
 * PUT /api/facebook/instagram - Update Instagram settings
 * 
 * @module api/facebook/instagram
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { decryptIfNeeded } from '@/lib/encryption';

const FACEBOOK_GRAPH_API_BASE = 'https://graph.facebook.com/v21.0';

/**
 * Instagram Business Account info
 */
interface _InstagramBusinessAccount {
  id: string;
  username: string;
  name?: string;
  profile_picture_url?: string;
  followers_count?: number;
  media_count?: number;
  is_shopping_enabled?: boolean;
}

/**
 * GET /api/facebook/instagram
 * 
 * Get Instagram account connection status and info.
 */
export async function GET(_req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get store's Facebook integration
    const store = await prisma.store.findFirst({
      where: {
        organization: {
          memberships: {
            some: { userId: session.user.id },
          },
        },
      },
      include: {
        facebookIntegration: true,
      },
    });

    if (!store) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 });
    }

    if (!store.facebookIntegration) {
      return NextResponse.json({
        connected: false,
        message: 'Facebook integration not set up. Connect Facebook first.',
      });
    }

    const integration = store.facebookIntegration;
    
    // Check if Instagram is connected
    if (!integration.instagramAccountId) {
      return NextResponse.json({
        connected: false,
        facebookConnected: true,
        message: 'Instagram business account not connected.',
      });
    }

    // Get Instagram account details from Graph API
    const accessToken = decryptIfNeeded(integration.pageAccessToken);
    
    try {
      const igUrl = new URL(`${FACEBOOK_GRAPH_API_BASE}/${integration.instagramAccountId}`);
      igUrl.searchParams.append('fields', 'id,username,name,profile_picture_url,followers_count,media_count');
      igUrl.searchParams.append('access_token', accessToken);

      const response = await fetch(igUrl.toString());
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to fetch Instagram account');
      }

      return NextResponse.json({
        connected: true,
        facebookConnected: true,
        account: {
          id: data.id,
          username: data.username,
          name: data.name,
          profilePictureUrl: data.profile_picture_url,
          followersCount: data.followers_count,
          mediaCount: data.media_count,
        },
        settings: {
          productTaggingEnabled: integration.instagramProductTagging,
          shoppingEnabled: integration.instagramShoppingEnabled,
        },
      });
    } catch (apiError) {
      // Account ID exists but API call failed
      return NextResponse.json({
        connected: true,
        facebookConnected: true,
        accountId: integration.instagramAccountId,
        error: apiError instanceof Error ? apiError.message : 'Failed to fetch account details',
        settings: {
          productTaggingEnabled: integration.instagramProductTagging,
          shoppingEnabled: integration.instagramShoppingEnabled,
        },
      });
    }
  } catch (error) {
    console.error('Instagram status error:', error);
    return NextResponse.json(
      { error: 'Failed to get Instagram status' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/facebook/instagram
 * 
 * Connect Instagram business account.
 * Fetches the Instagram business account linked to the Facebook Page.
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get store's Facebook integration
    const store = await prisma.store.findFirst({
      where: {
        organization: {
          memberships: {
            some: { userId: session.user.id },
          },
        },
      },
      include: {
        facebookIntegration: true,
      },
    });

    if (!store) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 });
    }

    if (!store.facebookIntegration) {
      return NextResponse.json(
        { error: 'Connect Facebook first before adding Instagram' },
        { status: 400 }
      );
    }

    const integration = store.facebookIntegration;
    const accessToken = decryptIfNeeded(integration.pageAccessToken);

    // Get Instagram business account linked to the Facebook Page
    const pageIgUrl = new URL(`${FACEBOOK_GRAPH_API_BASE}/${integration.pageId}`);
    pageIgUrl.searchParams.append('fields', 'instagram_business_account');
    pageIgUrl.searchParams.append('access_token', accessToken);

    const pageResponse = await fetch(pageIgUrl.toString());
    const pageData = await pageResponse.json();

    if (!pageResponse.ok) {
      throw new Error(pageData.error?.message || 'Failed to fetch page data');
    }

    if (!pageData.instagram_business_account) {
      return NextResponse.json({
        success: false,
        error: 'No Instagram business account linked to this Facebook Page',
        instructions: [
          'Go to your Instagram app settings',
          'Switch to a Professional account (Business or Creator)',
          'Link your Instagram to your Facebook Business Page',
          'Return here and try again',
        ],
      }, { status: 400 });
    }

    const igAccountId = pageData.instagram_business_account.id;

    // Get Instagram account details
    const igUrl = new URL(`${FACEBOOK_GRAPH_API_BASE}/${igAccountId}`);
    igUrl.searchParams.append('fields', 'id,username,name,profile_picture_url,followers_count');
    igUrl.searchParams.append('access_token', accessToken);

    const igResponse = await fetch(igUrl.toString());
    const igData = await igResponse.json();

    if (!igResponse.ok) {
      throw new Error(igData.error?.message || 'Failed to fetch Instagram account');
    }

    // Update integration with Instagram account
    await prisma.facebookIntegration.update({
      where: { id: integration.id },
      data: {
        instagramAccountId: igAccountId,
        instagramUsername: igData.username,
        instagramShoppingEnabled: true,
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      account: {
        id: igAccountId,
        username: igData.username,
        name: igData.name,
        profilePictureUrl: igData.profile_picture_url,
        followersCount: igData.followers_count,
      },
    });
  } catch (error) {
    console.error('Instagram connect error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to connect Instagram' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/facebook/instagram
 * 
 * Update Instagram settings.
 * 
 * Body:
 * - productTaggingEnabled?: boolean
 * - shoppingEnabled?: boolean
 */
export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { productTaggingEnabled, shoppingEnabled } = body;

    // Get store's Facebook integration
    const store = await prisma.store.findFirst({
      where: {
        organization: {
          memberships: {
            some: { userId: session.user.id },
          },
        },
      },
      include: {
        facebookIntegration: true,
      },
    });

    if (!store) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 });
    }

    if (!store.facebookIntegration) {
      return NextResponse.json(
        { error: 'Facebook integration not connected' },
        { status: 400 }
      );
    }

    if (!store.facebookIntegration.instagramAccountId) {
      return NextResponse.json(
        { error: 'Instagram account not connected' },
        { status: 400 }
      );
    }

    // Update settings
    const updateData: Record<string, unknown> = { updatedAt: new Date() };
    if (typeof productTaggingEnabled === 'boolean') {
      updateData.instagramProductTagging = productTaggingEnabled;
    }
    if (typeof shoppingEnabled === 'boolean') {
      updateData.instagramShoppingEnabled = shoppingEnabled;
    }

    await prisma.facebookIntegration.update({
      where: { id: store.facebookIntegration.id },
      data: updateData,
    });

    return NextResponse.json({
      success: true,
      settings: {
        productTaggingEnabled: productTaggingEnabled ?? store.facebookIntegration.instagramProductTagging,
        shoppingEnabled: shoppingEnabled ?? store.facebookIntegration.instagramShoppingEnabled,
      },
    });
  } catch (error) {
    console.error('Instagram settings update error:', error);
    return NextResponse.json(
      { error: 'Failed to update Instagram settings' },
      { status: 500 }
    );
  }
}
