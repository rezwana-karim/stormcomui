/**
 * Facebook OAuth Callback Endpoint
 * 
 * Handles OAuth callback from Facebook and completes the connection
 * 
 * GET /api/facebook/auth/callback
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { FacebookGraphAPI } from '@/lib/facebook/graph-api';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    
    // Handle OAuth errors (Facebook sends both formats)
    const error = searchParams.get('error') || searchParams.get('error_code');
    const errorDescription = searchParams.get('error_description') || searchParams.get('error_message');

    if (error) {
      console.error('Facebook OAuth error:', { error, errorDescription });
      
      // Special handling for domain configuration error (1349048)
      if (error === '1349048' || errorDescription?.includes("domain")) {
        return NextResponse.redirect(
          new URL(
            `/dashboard/integrations?error=${encodeURIComponent(
              'Domain Configuration Error: Please add "codestormhub.live" to your Facebook App Domains in Settings → Basic. See documentation for details.'
            )}`,
            process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
          )
        );
      }
      
      return NextResponse.redirect(
        new URL(
          `/dashboard/integrations?error=${encodeURIComponent(errorDescription || error)}`,
          process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
        )
      );
    }

    if (!code || !state) {
      return NextResponse.redirect(
        new URL(
          '/dashboard/integrations?error=Invalid OAuth callback parameters',
          process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
        )
      );
    }

    // Find integration with matching state
    const integration = await prisma.facebookIntegration.findFirst({
      where: { oauthState: state },
      include: { store: true },
    });

    if (!integration) {
      return NextResponse.redirect(
        new URL(
          '/dashboard/integrations?error=Invalid OAuth state. Please try again.',
          process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
        )
      );
    }

    // Exchange code for access token
    const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/facebook/auth/callback`;
    const tokenUrl = new URL('https://graph.facebook.com/v21.0/oauth/access_token');
    tokenUrl.searchParams.append('client_id', process.env.FACEBOOK_APP_ID!);
    tokenUrl.searchParams.append('client_secret', process.env.FACEBOOK_APP_SECRET!);
    tokenUrl.searchParams.append('code', code);
    tokenUrl.searchParams.append('redirect_uri', redirectUri);

    const tokenResponse = await fetch(tokenUrl.toString());
    const tokenData = await tokenResponse.json();

    if (!tokenResponse.ok || !tokenData.access_token) {
      console.error('Failed to exchange code for token:', tokenData);
      return NextResponse.redirect(
        new URL(
          `/dashboard/integrations?error=${encodeURIComponent(tokenData.error?.message || 'Failed to get access token')}`,
          process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
        )
      );
    }

    // Get long-lived user access token (60 days)
    const longLivedTokenData = await FacebookGraphAPI.getLongLivedToken(tokenData.access_token);

    // Get user's Facebook pages
    const pagesUrl = new URL('https://graph.facebook.com/v21.0/me/accounts');
    pagesUrl.searchParams.append('access_token', longLivedTokenData.access_token);
    
    const pagesResponse = await fetch(pagesUrl.toString());
    const pagesData = await pagesResponse.json();

    if (!pagesResponse.ok || !pagesData.data || pagesData.data.length === 0) {
      return NextResponse.redirect(
        new URL(
          '/dashboard/integrations?error=No Facebook Pages found. Please create a Facebook Page first.',
          process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
        )
      );
    }

    // Use the first page (or let user select in future enhancement)
    const page = pagesData.data[0];

    // Get page access token (never expires for some permission levels)
    const pageTokenData = await FacebookGraphAPI.getPageAccessToken(
      longLivedTokenData.access_token,
      page.id
    );

    // Calculate token expiration (60 days from now)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 60);

    // Update integration with page details and access token
    await prisma.facebookIntegration.update({
      where: { id: integration.id },
      data: {
        pageId: page.id,
        pageName: page.name,
        pageAccessToken: pageTokenData.access_token, // TODO: Encrypt this in production
        tokenExpiresAt: expiresAt,
        isActive: true,
        oauthState: null, // Clear state after successful connection
      },
    });

    // Create product catalog
    try {
      const fbApi = new FacebookGraphAPI({
        accessToken: pageTokenData.access_token,
        pageId: page.id,
      });

      const catalog = await fbApi.createCatalog(`StormCom - ${integration.store.name}`);

      // Update integration with catalog ID
      await prisma.facebookIntegration.update({
        where: { id: integration.id },
        data: {
          catalogId: catalog.id,
          catalogName: `StormCom - ${integration.store.name}`,
          lastSyncAt: new Date(),
        },
      });
    } catch (catalogError) {
      console.error('Failed to create catalog:', catalogError);
      // Continue anyway - catalog can be created later
    }

    // Redirect to success page
    return NextResponse.redirect(
      new URL(
        '/dashboard/integrations/facebook?success=true',
        process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
      )
    );
  } catch (error) {
    console.error('Facebook OAuth callback error:', error);
    return NextResponse.redirect(
      new URL(
        `/dashboard/integrations?error=${encodeURIComponent('Failed to complete Facebook connection')}`,
        process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
      )
    );
  }
}
