/**
 * Facebook OAuth Service
 * 
 * Handles OAuth 2.0 flow for Facebook Shop integration including:
 * - Authorization URL generation with CSRF protection
 * - Token exchange (short-lived to long-lived)
 * - Page access token retrieval
 * - Token validation and automatic refresh
 * 
 * OAuth Flow:
 * 1. User clicks "Connect Facebook" → generateOAuthUrl()
 * 2. Facebook redirects back → exchangeCodeForToken()
 * 3. Exchange for long-lived token → exchangeForLongLivedToken()
 * 4. Get page tokens → getPageAccessTokens()
 * 5. Save encrypted tokens to FacebookIntegration model
 * 
 * Security:
 * - All tokens are encrypted before storage using AES-256-CBC
 * - CSRF protection via state parameter with secure random generation
 * - appsecret_proof included in all API requests
 * - Token expiry tracking and automatic refresh
 * 
 * @module lib/integrations/facebook/oauth-service
 */

import crypto from 'crypto';
import { encrypt, decrypt } from './encryption';
import { createFacebookClient, FacebookAPIError } from './graph-api-client';
import {
  FACEBOOK_CONFIG,
  FACEBOOK_PERMISSIONS,
  OAUTH_URLS,
  TOKEN_REFRESH_BUFFER_DAYS,
} from './constants';
import { prisma } from '@/lib/prisma';
import type { FacebookIntegration } from '@prisma/client';

/**
 * OAuth state for CSRF protection
 * Stored temporarily in database or session
 */
interface OAuthState {
  state: string;
  storeId: string;
  redirectUri: string;
  createdAt: Date;
  expiresAt: Date;
}

/**
 * Short-lived user access token response
 */
interface ShortLivedTokenResponse {
  access_token: string;
  token_type: string;
  expires_in?: number;
}

/**
 * Long-lived token response
 */
interface LongLivedTokenResponse {
  access_token: string;
  token_type: string;
  expires_in?: number; // Typically 60 days
}

/**
 * Facebook Page with access token
 */
interface FacebookPage {
  id: string;
  name: string;
  access_token: string;
  category?: string;
  category_list?: Array<{
    id: string;
    name: string;
  }>;
  tasks?: string[]; // Page tasks (ANALYZE, ADVERTISE, MODERATE, CREATE_CONTENT, MANAGE)
}

/**
 * Page access tokens response
 */
interface PageAccessTokensResponse {
  data: FacebookPage[];
  paging?: {
    cursors?: {
      before: string;
      after: string;
    };
  };
}

/**
 * Token debug info response
 */
interface TokenDebugInfo {
  data: {
    app_id: string;
    type: string;
    application: string;
    expires_at: number;
    is_valid: boolean;
    issued_at: number;
    scopes: string[];
    user_id?: string;
    error?: {
      code: number;
      message: string;
      subcode: number;
    };
  };
}

/**
 * OAuth error types
 */
export class OAuthError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: unknown
  ) {
    super(message);
    this.name = 'OAuthError';
  }
}

/**
 * Generate a secure random state string for CSRF protection
 * 
 * @returns 32-byte random hex string
 */
function generateSecureState(): string {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Store OAuth state temporarily for CSRF validation
 * States expire after 10 minutes
 * 
 * @param state - OAuth state object
 */
async function storeOAuthState(state: OAuthState): Promise<void> {
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
  
  await prisma.facebookOAuthState.create({
    data: {
      stateToken: state.state,
      storeId: state.storeId,
      expiresAt,
    },
  });
  
  // Clean up expired states (older than 10 minutes)
  await prisma.facebookOAuthState.deleteMany({
    where: {
      expiresAt: {
        lt: new Date(),
      },
    },
  });
}

/**
 * Retrieve OAuth state from storage
 * 
 * @param stateToken - State token from OAuth callback
 * @returns OAuth state if found and not expired
 */
export async function retrieveOAuthState(stateToken: string): Promise<OAuthState | null> {
  const oauthState = await prisma.facebookOAuthState.findUnique({
    where: {
      stateToken,
    },
  });
  
  if (!oauthState) {
    return null;
  }
  
  // Check if expired
  if (oauthState.expiresAt < new Date()) {
    // Delete expired state
    await prisma.facebookOAuthState.delete({
      where: {
        id: oauthState.id,
      },
    });
    return null;
  }
  
  // Delete state after retrieval (one-time use)
  await prisma.facebookOAuthState.delete({
    where: {
      id: oauthState.id,
    },
  });
  
  return {
    state: oauthState.stateToken,
    storeId: oauthState.storeId,
    redirectUri: '', // Not stored, must be provided
    createdAt: oauthState.createdAt,
    expiresAt: oauthState.expiresAt,
  };
}

/**
 * Generate Facebook OAuth authorization URL
 * 
 * Generates a URL that redirects users to Facebook for authorization.
 * Includes CSRF protection via state parameter.
 * 
 * @param storeId - Store ID to associate with this OAuth flow
 * @param redirectUri - Your callback URL (must match Facebook App settings)
 * @returns Object with authorization URL and state token
 * 
 * @example
 * const { url, state } = await generateOAuthUrl(
 *   'store_123',
 *   'https://example.com/api/integrations/facebook/oauth/callback'
 * );
 * // Store state in session/database for validation
 * // Redirect user to url
 * 
 * @throws {OAuthError} If Facebook config is invalid
 */
export async function generateOAuthUrl(
  storeId: string,
  redirectUri: string
): Promise<{ url: string; state: string }> {
  if (!FACEBOOK_CONFIG.APP_ID) {
    throw new OAuthError(
      'Facebook App ID is not configured',
      'MISSING_CONFIG'
    );
  }

  // Generate secure state for CSRF protection
  const state = generateSecureState();
  
  // Store state for validation on callback
  const oauthState: OAuthState = {
    state,
    storeId,
    redirectUri,
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
  };
  
  await storeOAuthState(oauthState);

  // Build authorization URL
  const params = new URLSearchParams({
    client_id: FACEBOOK_CONFIG.APP_ID,
    redirect_uri: redirectUri,
    state,
    scope: FACEBOOK_PERMISSIONS.join(','),
    response_type: 'code',
    auth_type: 'rerequest', // Force permission dialog even if previously granted
  });

  const url = `${OAUTH_URLS.AUTHORIZE}?${params.toString()}`;

  return { url, state };
}

/**
 * Exchange authorization code for short-lived user access token
 * 
 * Called after Facebook redirects back to your callback URL.
 * 
 * @param code - Authorization code from Facebook callback
 * @param redirectUri - Same redirect URI used in authorization request
 * @returns Short-lived user access token
 * 
 * @example
 * const token = await exchangeCodeForToken(
 *   code,
 *   'https://example.com/api/integrations/facebook/oauth/callback'
 * );
 * 
 * @throws {OAuthError} If code is invalid or exchange fails
 */
export async function exchangeCodeForToken(
  code: string,
  redirectUri: string
): Promise<string> {
  if (!code) {
    throw new OAuthError(
      'Authorization code is required',
      'MISSING_CODE'
    );
  }

  if (!FACEBOOK_CONFIG.APP_ID || !FACEBOOK_CONFIG.APP_SECRET) {
    throw new OAuthError(
      'Facebook App credentials are not configured',
      'MISSING_CONFIG'
    );
  }

  try {
    const params = new URLSearchParams({
      client_id: FACEBOOK_CONFIG.APP_ID,
      client_secret: FACEBOOK_CONFIG.APP_SECRET,
      redirect_uri: redirectUri,
      code,
    });

    const response = await fetch(`${OAUTH_URLS.ACCESS_TOKEN}?${params.toString()}`);
    
    if (!response.ok) {
      const error = await response.json();
      throw new OAuthError(
        error.error?.message || 'Failed to exchange code for token',
        'TOKEN_EXCHANGE_FAILED',
        error
      );
    }

    const data = await response.json() as ShortLivedTokenResponse;
    
    if (!data.access_token) {
      throw new OAuthError(
        'No access token in response',
        'INVALID_RESPONSE',
        data
      );
    }

    return data.access_token;
  } catch (error) {
    if (error instanceof OAuthError) {
      throw error;
    }
    
    throw new OAuthError(
      'Failed to exchange authorization code',
      'EXCHANGE_ERROR',
      error
    );
  }
}

/**
 * Exchange short-lived token for long-lived token (60 days)
 * 
 * Facebook short-lived tokens expire in ~1 hour.
 * Long-lived tokens expire in ~60 days.
 * 
 * @param shortLivedToken - Short-lived user access token
 * @returns Object with long-lived token and expiry info
 * 
 * @example
 * const { token, expiresIn } = await exchangeForLongLivedToken(shortToken);
 * // Store token securely (encrypted)
 * 
 * @throws {OAuthError} If exchange fails
 */
export async function exchangeForLongLivedToken(
  shortLivedToken: string
): Promise<{ token: string; expiresIn?: number; expiresAt?: Date }> {
  if (!shortLivedToken) {
    throw new OAuthError(
      'Short-lived token is required',
      'MISSING_TOKEN'
    );
  }

  if (!FACEBOOK_CONFIG.APP_ID || !FACEBOOK_CONFIG.APP_SECRET) {
    throw new OAuthError(
      'Facebook App credentials are not configured',
      'MISSING_CONFIG'
    );
  }

  try {
    const params = new URLSearchParams({
      grant_type: 'fb_exchange_token',
      client_id: FACEBOOK_CONFIG.APP_ID,
      client_secret: FACEBOOK_CONFIG.APP_SECRET,
      fb_exchange_token: shortLivedToken,
    });

    const response = await fetch(`${OAUTH_URLS.ACCESS_TOKEN}?${params.toString()}`);
    
    if (!response.ok) {
      const error = await response.json();
      throw new OAuthError(
        error.error?.message || 'Failed to exchange for long-lived token',
        'LONG_LIVED_EXCHANGE_FAILED',
        error
      );
    }

    const data = await response.json() as LongLivedTokenResponse;
    
    if (!data.access_token) {
      throw new OAuthError(
        'No access token in response',
        'INVALID_RESPONSE',
        data
      );
    }

    // Calculate expiry date if expires_in is provided
    let expiresAt: Date | undefined;
    if (data.expires_in) {
      expiresAt = new Date(Date.now() + data.expires_in * 1000);
    }

    return {
      token: data.access_token,
      expiresIn: data.expires_in,
      expiresAt,
    };
  } catch (error) {
    if (error instanceof OAuthError) {
      throw error;
    }
    
    throw new OAuthError(
      'Failed to exchange for long-lived token',
      'EXCHANGE_ERROR',
      error
    );
  }
}

/**
 * Get all Facebook Pages managed by user with their access tokens
 * 
 * User must have granted pages_show_list permission.
 * Page tokens are long-lived and don't expire (unless permissions are revoked).
 * 
 * @param userToken - Long-lived user access token
 * @returns Array of pages with their access tokens
 * 
 * @example
 * const pages = await getPageAccessTokens(longLivedToken);
 * pages.forEach(page => {
 *   console.log(`${page.name} (${page.id}): ${page.access_token}`);
 * });
 * 
 * @throws {OAuthError} If user has no pages or API call fails
 */
export async function getPageAccessTokens(
  userToken: string
): Promise<FacebookPage[]> {
  if (!userToken) {
    throw new OAuthError(
      'User access token is required',
      'MISSING_TOKEN'
    );
  }

  try {
    const client = createFacebookClient({
      accessToken: userToken,
      appSecret: FACEBOOK_CONFIG.APP_SECRET,
    });

    // Request pages with access tokens
    // Note: 'perms' field is deprecated in Graph API v24.0 and causes Error #100
    // 'tasks' field is valid and returns: ANALYZE, ADVERTISE, MODERATE, CREATE_CONTENT, MANAGE
    const response = await client.get<PageAccessTokensResponse>('/me/accounts', {
      fields: 'id,name,access_token,category,category_list,tasks',
    });

    if (!response.data || response.data.length === 0) {
      throw new OAuthError(
        'No Facebook Pages found. User must be a page admin.',
        'NO_PAGES_FOUND'
      );
    }

    return response.data;
  } catch (error) {
    if (error instanceof OAuthError) {
      throw error;
    }

    if (error instanceof FacebookAPIError) {
      throw new OAuthError(
        `Facebook API error: ${error.message}`,
        'API_ERROR',
        {
          code: error.code,
          subcode: error.subcode,
          type: error.type,
          traceId: error.traceId,
        }
      );
    }
    
    throw new OAuthError(
      'Failed to retrieve page access tokens',
      'GET_PAGES_ERROR',
      error
    );
  }
}

/**
 * Validate an access token
 * 
 * Checks if token is valid and returns debug info including expiry.
 * 
 * @param accessToken - Access token to validate
 * @returns Token debug info including validity and expiry
 * 
 * @example
 * const info = await validateToken(token);
 * if (!info.is_valid) {
 *   console.log('Token is invalid:', info.error);
 * }
 * 
 * @throws {OAuthError} If validation request fails
 */
export async function validateToken(
  accessToken: string
): Promise<TokenDebugInfo['data']> {
  if (!accessToken) {
    throw new OAuthError(
      'Access token is required',
      'MISSING_TOKEN'
    );
  }

  if (!FACEBOOK_CONFIG.APP_ID || !FACEBOOK_CONFIG.APP_SECRET) {
    throw new OAuthError(
      'Facebook App credentials are not configured',
      'MISSING_CONFIG'
    );
  }

  try {
    // Use app access token to debug user token
    const appAccessToken = `${FACEBOOK_CONFIG.APP_ID}|${FACEBOOK_CONFIG.APP_SECRET}`;
    
    const client = createFacebookClient({
      accessToken: appAccessToken,
    });

    const response = await client.get<TokenDebugInfo>('/debug_token', {
      input_token: accessToken,
    });

    return response.data;
  } catch (error) {
    if (error instanceof FacebookAPIError) {
      throw new OAuthError(
        `Failed to validate token: ${error.message}`,
        'VALIDATION_FAILED',
        {
          code: error.code,
          subcode: error.subcode,
          type: error.type,
        }
      );
    }
    
    throw new OAuthError(
      'Failed to validate access token',
      'VALIDATION_ERROR',
      error
    );
  }
}

/**
 * Refresh token if it's close to expiry
 * 
 * Automatically checks token expiry and refreshes if within buffer period.
 * Page tokens typically don't expire, but this handles user tokens.
 * 
 * @param integration - Facebook integration record
 * @returns Updated integration if token was refreshed, null if refresh not needed
 * 
 * @example
 * const updated = await refreshTokenIfNeeded(integration);
 * if (updated) {
 *   console.log('Token was refreshed');
 * }
 * 
 * @throws {OAuthError} If refresh fails when needed
 */
export async function refreshTokenIfNeeded(
  integration: FacebookIntegration
): Promise<FacebookIntegration | null> {
  // Check if token has expiry set
  if (!integration.tokenExpiresAt) {
    // Page tokens don't expire - no refresh needed
    return null;
  }

  // Calculate days until expiry
  const now = new Date();
  const expiresAt = new Date(integration.tokenExpiresAt);
  const daysUntilExpiry = (expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);

  // Check if within refresh buffer
  if (daysUntilExpiry > TOKEN_REFRESH_BUFFER_DAYS) {
    // Token is still valid, no refresh needed
    return null;
  }

  // Token is expiring soon or expired - try to refresh
  try {
    // Decrypt current token
    const currentToken = decrypt(integration.accessToken);
    
    // Validate current token
    const debugInfo = await validateToken(currentToken);
    
    if (!debugInfo.is_valid) {
      throw new OAuthError(
        'Token is invalid and cannot be refreshed. User must re-authenticate.',
        'TOKEN_INVALID'
      );
    }

    // Exchange for new long-lived token
    const { token: newToken, expiresAt: newExpiresAt } = await exchangeForLongLivedToken(
      currentToken
    );

    // Encrypt new token
    const encryptedToken = encrypt(newToken);

    // Update integration
    const updated = await prisma.facebookIntegration.update({
      where: { id: integration.id },
      data: {
        accessToken: encryptedToken,
        tokenExpiresAt: newExpiresAt,
        lastError: null,
        errorCount: 0,
      },
    });

    return updated;
  } catch (error) {
    // Log error but don't throw - allow caller to handle
    console.error('Failed to refresh token:', error);
    
    // Update error count
    await prisma.facebookIntegration.update({
      where: { id: integration.id },
      data: {
        errorCount: { increment: 1 },
        lastError: error instanceof Error ? error.message : 'Token refresh failed',
      },
    });

    if (error instanceof OAuthError) {
      throw error;
    }

    throw new OAuthError(
      'Failed to refresh token',
      'REFRESH_ERROR',
      error
    );
  }
}

/**
 * Complete OAuth flow and save integration
 * 
 * High-level function that handles the complete OAuth flow:
 * 1. Exchange code for short-lived token
 * 2. Exchange for long-lived token
 * 3. Get page access tokens
 * 4. Save selected page integration
 * 
 * @param params - OAuth completion parameters
 * @returns Created FacebookIntegration record
 * 
 * @example
 * const integration = await completeOAuthFlow({
 *   code: 'auth_code_from_callback',
 *   storeId: 'store_123',
 *   redirectUri: 'https://example.com/api/integrations/facebook/oauth/callback',
 *   selectedPageId: 'page_456',
 * });
 * 
 * @throws {OAuthError} If any step fails
 */
export async function completeOAuthFlow(params: {
  code: string;
  storeId: string;
  redirectUri: string;
  selectedPageId?: string;
}): Promise<FacebookIntegration> {
  const { code, storeId, redirectUri, selectedPageId } = params;

  try {
    // Step 1: Exchange code for short-lived token
    const shortLivedToken = await exchangeCodeForToken(code, redirectUri);

    // Step 2: Exchange for long-lived token
    const { token: longLivedToken, expiresAt: _userTokenExpiresAt } = 
      await exchangeForLongLivedToken(shortLivedToken);

    // Step 3: Get page access tokens
    const pages = await getPageAccessTokens(longLivedToken);

    // Determine selected page. If the callback did not include a page id,
    // try to pick a sensible default: if the user only has one page, use it;
    // if multiple pages exist, auto-select the first one (but log a warning).
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let selectedPage = undefined as any;
    if (selectedPageId) {
      selectedPage = pages.find(page => page.id === selectedPageId);
      if (!selectedPage) {
        throw new OAuthError(
          `Page ${selectedPageId} not found in user's pages`,
          'PAGE_NOT_FOUND'
        );
      }
    } else {
      if (pages.length === 0) {
        throw new OAuthError(
          'User has no Facebook Pages',
          'NO_PAGES'
        );
      }
      if (pages.length === 1) {
        selectedPage = pages[0];
      } else {
        // Multiple pages but none selected in the callback: pick the first page
        // to keep the flow working in development. Log a warning so this can be
        // revisited for a more interactive selection flow.
        console.warn('Multiple Facebook Pages found for user and no page_id provided; auto-selecting the first page:', pages[0]?.id);
        selectedPage = pages[0];
      }
    }

    // Check if page has required permissions
    if (!selectedPage.access_token) {
      throw new OAuthError(
        'Selected page does not have access token. User may not have sufficient permissions.',
        'NO_PAGE_TOKEN'
      );
    }

    // Encrypt page access token (page tokens don't expire unless revoked)
    const encryptedPageToken = encrypt(selectedPage.access_token);

    // Get primary category
    const category = selectedPage.category || 
      selectedPage.category_list?.[0]?.name || 
      'Unknown';

    // Create or update integration
    const integration = await prisma.facebookIntegration.upsert({
      where: { storeId },
      update: {
        accessToken: encryptedPageToken,
        tokenExpiresAt: null, // Page tokens don't expire
        pageId: selectedPage.id,
        pageName: selectedPage.name,
        pageCategory: category,
        isActive: true,
        lastError: null,
        errorCount: 0,
      },
      create: {
        storeId,
        accessToken: encryptedPageToken,
        tokenExpiresAt: null,
        pageId: selectedPage.id,
        pageName: selectedPage.name,
        pageCategory: category,
        isActive: true,
      },
    });

    return integration;
  } catch (error) {
    if (error instanceof OAuthError) {
      throw error;
    }
    
    // Log detailed error for debugging
    console.error('Complete OAuth flow error:', {
      error,
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    
    throw new OAuthError(
      'Failed to complete OAuth flow',
      'OAUTH_FLOW_ERROR',
      error
    );
  }
}

/**
 * Revoke Facebook access and delete integration
 * 
 * Deauthorizes the app and removes stored tokens.
 * 
 * @param integrationId - Facebook integration ID
 * 
 * @example
 * await revokeAccess('integration_123');
 * 
 * @throws {OAuthError} If revocation fails
 */
export async function revokeAccess(integrationId: string): Promise<void> {
  try {
    // Get integration
    const integration = await prisma.facebookIntegration.findUnique({
      where: { id: integrationId },
    });

    if (!integration) {
      throw new OAuthError(
        'Integration not found',
        'NOT_FOUND'
      );
    }

    // Decrypt token
    const accessToken = decrypt(integration.accessToken);

    // Revoke permissions
    try {
      const client = createFacebookClient({
        accessToken,
        appSecret: FACEBOOK_CONFIG.APP_SECRET,
      });

      await client.delete('/me/permissions');
    } catch (error) {
      // Log but don't throw - continue with deletion even if revoke fails
      console.error('Failed to revoke permissions:', error);
    }

    // Delete integration (cascade deletes related records)
    await prisma.facebookIntegration.delete({
      where: { id: integrationId },
    });
  } catch (error) {
    if (error instanceof OAuthError) {
      throw error;
    }
    
    throw new OAuthError(
      'Failed to revoke access',
      'REVOKE_ERROR',
      error
    );
  }
}

