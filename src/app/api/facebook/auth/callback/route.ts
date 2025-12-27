/**
 * Facebook OAuth Callback Endpoint
 * 
 * Handles OAuth callback from Facebook and completes the connection
 * 
 * GET /api/facebook/auth/callback
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { FacebookGraphAPI, FacebookAPIError } from '@/lib/facebook/graph-api';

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

    // Debug token to verify permissions (helps diagnose /me/accounts issues)
    try {
      const tokenDebug = await FacebookGraphAPI.debugAccessToken(longLivedTokenData.access_token);
      console.log('[Facebook Callback] Token debug:', {
        isValid: tokenDebug.isValid,
        hasBusinessManagement: tokenDebug.hasBusinessManagement,
        hasPagesShowList: tokenDebug.hasPagesShowList,
        scopes: tokenDebug.scopes,
      });

      // Check for critical missing permissions
      if (!tokenDebug.hasPagesShowList) {
        return NextResponse.redirect(
          new URL(
            `/dashboard/integrations?error=${encodeURIComponent('Missing pages_show_list permission. Please try again and grant all requested permissions.')}`,
            process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
          )
        );
      }

      if (!tokenDebug.hasBusinessManagement) {
        console.warn('[Facebook Callback] Missing business_management permission. Pages owned by Business Manager may not be visible.');
      }
    } catch (debugError) {
      console.error('[Facebook Callback] Token debug failed:', debugError);
      // Continue anyway - debug is not critical
    }

    // Get user's Facebook pages using improved helper method
    let pages: Array<{ id: string; name: string; access_token?: string; category?: string; tasks?: string[] }>;
    
    try {
      pages = await FacebookGraphAPI.getUserPages(longLivedTokenData.access_token);
      console.log(`[Facebook Callback] Successfully fetched ${pages.length} pages`);
    } catch (error) {
      console.error('[Facebook Callback] Failed to fetch pages:', error);
      
      // Provide specific error guidance
      if (error instanceof FacebookAPIError) {
        let errorUrl = `/dashboard/integrations?error=${encodeURIComponent(error.message)}`;
        
        // Add action hint for missing business_management
        if (error.code === 1349048) {
          errorUrl += '&action=missing_business_management';
        } else {
          errorUrl += '&action=manual_page_id';
        }
        
        return NextResponse.redirect(
          new URL(errorUrl, process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000')
        );
      }
      
      // Generic error fallback
      return NextResponse.redirect(
        new URL(
          `/dashboard/integrations?error=${encodeURIComponent('Failed to fetch Facebook Pages. Please try manual Page ID entry.')}&action=manual_page_id`,
          process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
        )
      );
    }

    // Use the first page (or let user select in future enhancement)
    const page = pages[0];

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
