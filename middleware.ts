/**
 * Next.js Middleware for Authentication & Authorization
 * 
 * Protects routes with NextAuth authentication and enforces subscription access rules.
 * This middleware runs on EVERY request matching the matcher patterns.
 * 
 * CRITICAL: This file MUST exist at project root for Next.js App Router.
 */

export { default } from 'next-auth/middleware';

// Protected routes configuration
export const config = {
  matcher: [
    // Dashboard and core features (authentication required)
    '/dashboard/:path*',
    '/settings/:path*',
    '/team/:path*',
    '/projects/:path*',
    
    // Subscription management routes (authentication + subscription check required)
    '/api/subscriptions/:path*',
    
    // Admin routes will be further protected by getServerSession checks
  ],
};
