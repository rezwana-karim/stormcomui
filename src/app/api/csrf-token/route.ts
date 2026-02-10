/**
 * CSRF Token API Route
 * 
 * Generates and returns CSRF tokens for client-side use.
 * The token is returned in both response body and as a cookie.
 * 
 * @module app/api/csrf-token/route
 */

import { NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-middleware';
import { generateCsrfToken, CSRF_CONFIG } from '@/lib/csrf';

export const dynamic = 'force-dynamic';

/**
 * GET /api/csrf-token
 * 
 * Generates and returns a CSRF token for client-side use.
 */
export const GET = apiHandler({}, async () => {
  // Generate a new CSRF token
  const csrfToken = await generateCsrfToken();

  // Create response with token
  const response = NextResponse.json(
    {
      csrfToken,
      expiresIn: CSRF_CONFIG.ttl, // 24 hours in milliseconds
    },
    { status: 200 }
  );

  // Set CSRF token as HTTP-only cookie
  response.cookies.set({
    name: CSRF_CONFIG.cookieName,
    value: csrfToken,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production', // HTTPS only in production
    sameSite: 'lax', // CSRF protection via SameSite
    path: '/',
    maxAge: CSRF_CONFIG.ttl / 1000, // Convert ms to seconds
  });

  return response;
});

/**
 * OPTIONS /api/csrf-token
 * 
 * CORS preflight handler
 */
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}

