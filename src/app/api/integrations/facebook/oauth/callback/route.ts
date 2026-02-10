/**
 * OAuth Callback Route
 * 
 * Handles Facebook OAuth callback after user authorizes the app.
 * Completes the OAuth flow and stores the integration.
 * 
 * @route GET /api/integrations/facebook/oauth/callback
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { completeOAuthFlow, OAuthError } from '@/lib/integrations/facebook/oauth-service';
import { getOAuthRedirectUri } from '@/lib/integrations/facebook/constants';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      // Redirect to login with error
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('error', 'unauthorized');
      loginUrl.searchParams.set('message', 'Please log in to connect Facebook');
      return NextResponse.redirect(loginUrl);
    }

    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const stateToken = searchParams.get('state');
    const selectedPageId = searchParams.get('page_id'); // User's selected page (optional)
    const error = searchParams.get('error');
    const errorDescription = searchParams.get('error_description');

    // Handle OAuth errors from Facebook
    if (error) {
      console.error('Facebook OAuth error:', error, errorDescription);
      const dashboardUrl = new URL('/dashboard/integrations', request.url);
      dashboardUrl.searchParams.set('error', error);
      if (errorDescription) {
        dashboardUrl.searchParams.set('message', errorDescription);
      }
      return NextResponse.redirect(dashboardUrl);
    }

    // Handle silent authorization failure (Development mode with unauthorized user)
    // When a Facebook account is NOT added as Admin/Developer/Tester in the app,
    // Facebook shows the permission dialog but returns NO code and NO error parameters
    if (!code && !error) {
      console.error('Facebook OAuth silent failure - likely unauthorized user in Development mode');
      const dashboardUrl = new URL('/dashboard/integrations', request.url);
      dashboardUrl.searchParams.set('error', 'unauthorized_user');
      dashboardUrl.searchParams.set(
        'message', 
        'Authorization failed. If the app is in Development mode, make sure your Facebook account is added as an Admin, Developer, or Tester in the Facebook App settings at developers.facebook.com'
      );
      return NextResponse.redirect(dashboardUrl);
    }

    // Validate required parameters (page_id is optional - will auto-select if missing)
    if (!code || !stateToken) {
      const dashboardUrl = new URL('/dashboard/integrations', request.url);
      dashboardUrl.searchParams.set('error', 'missing_params');
      dashboardUrl.searchParams.set('message', 'Missing authorization code or state token');
      return NextResponse.redirect(dashboardUrl);
    }

    // Sanitize the base URL to remove any trailing whitespace, CRLF characters, or slashes
    // This fixes production issues where environment variables may contain Windows line endings
    const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
    const redirectUri = getOAuthRedirectUri(baseUrl);

    try {
      // Validate state token (CSRF protection)
      const { retrieveOAuthState } = await import('@/lib/integrations/facebook/oauth-service');
      const stateObj = await retrieveOAuthState(stateToken);
      
      if (!stateObj) {
        throw new Error('Invalid or expired state token');
      }

      // Complete OAuth flow and create integration
      // selectedPageId is optional - completeOAuthFlow will auto-select if missing
      const integration = await completeOAuthFlow({
        code,
        redirectUri,
        storeId: stateObj.storeId,
        selectedPageId: selectedPageId || undefined,
      });

      // Setup webhooks automatically after successful OAuth
      try {
        const { setupWebhooksForIntegration } = await import('@/lib/integrations/facebook/webhook-manager');
        const webhookResult = await setupWebhooksForIntegration(integration.id);
        
        if (!webhookResult.success) {
          console.warn('Some webhook subscriptions failed:', webhookResult.failed);
        }
      } catch (webhookError) {
        // Log but don't fail the OAuth flow
        console.error('Failed to setup webhooks:', webhookError);
      }

      // Redirect to success page
      const successUrl = new URL('/dashboard/integrations/facebook', request.url);
      successUrl.searchParams.set('success', 'true');
      successUrl.searchParams.set('page', integration.pageName);
      return NextResponse.redirect(successUrl);
    } catch (error) {
      if (error instanceof OAuthError) {
        console.error('OAuth flow error:', error.code, error.message, {
          cause: error.cause,
          stack: error.stack,
        });
        const dashboardUrl = new URL('/dashboard/integrations', request.url);
        dashboardUrl.searchParams.set('error', error.code);
        dashboardUrl.searchParams.set('message', error.message);
        return NextResponse.redirect(dashboardUrl);
      }
      throw error;
    }
  } catch (error) {
    console.error('OAuth callback error:', {
      error,
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    const dashboardUrl = new URL('/dashboard/integrations', request.url);
    dashboardUrl.searchParams.set('error', 'oauth_failed');
    dashboardUrl.searchParams.set('message', 'Failed to complete Facebook connection');
    return NextResponse.redirect(dashboardUrl);
  }
}

