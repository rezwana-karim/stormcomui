import createMiddleware from 'next-intl/middleware';
import { locales } from './src/i18n';

export default createMiddleware({
  // A list of all locales that are supported
  locales,
  
  // Used when no locale matches
  defaultLocale: 'bn', // Bengali default for Bangladesh
  
  // Locale prefix strategy
  // 'as-needed' means /bn is hidden in URLs, only /en is shown
  localePrefix: 'as-needed',
  
  // Automatically detect locale from:
  // 1. URL path (/en/products)
  // 2. Cookie (NEXT_LOCALE)
  // 3. Accept-Language header
  localeDetection: true,
});

export const config = {
  // Match all pathnames except for:
  // - API routes (/api/*)
  // - Next.js internals (/_next/*)
  // - Static files (*.*)
  matcher: ['/', '/(en|bn)/:path*', '/((?!api|_next|_vercel|.*\\..*).*)'],
};
