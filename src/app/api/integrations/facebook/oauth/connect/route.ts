/**
 * OAuth Connect Route
 * 
 * Initiates Facebook OAuth flow by redirecting to Facebook authorization page.
 * 
 * @route GET /api/integrations/facebook/oauth/connect
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { generateOAuthUrl } from '@/lib/integrations/facebook/oauth-service';
import { getOAuthRedirectUri } from '@/lib/integrations/facebook/constants';
import { prisma } from '@/lib/prisma';

export async function GET(_request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get user's store (assuming they have at least one with OWNER or ADMIN role)
    const membership = await prisma.Membership.findFirst({
      where: {
        userId: session.user.id,
        role: { in: ['OWNER', 'ADMIN'] },
      },
      include: {
        organization: {
          include: {
            store: true,
          },
        },
      },
    });

    if (!membership?.Organization?.Store) {
      return NextResponse.json(
        { error: 'Store not found. Please create a store first.' },
        { status: 404 }
      );
    }

    const storeId = membership.Organization.Store.id;
    // Sanitize the base URL to remove any trailing whitespace, CRLF characters, or slashes
    // This fixes production issues where environment variables may contain Windows line endings
    const rawBaseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
    const baseUrl = rawBaseUrl.trim().replace(/[\r\n]+/g, '').replace(/\/+$/, '');
    const redirectUri = getOAuthRedirectUri(baseUrl);

    // Generate OAuth URL with state for CSRF protection
    const { url, state } = await generateOAuthUrl(storeId, redirectUri);

    // Return the OAuth URL to redirect to
    return NextResponse.json({ url, state });
  } catch (error) {
    console.error('OAuth connect error:', error);
    return NextResponse.json(
      { error: 'Failed to generate OAuth URL' },
      { status: 500 }
    );
  }
}

