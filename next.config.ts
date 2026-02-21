import type { NextConfig } from "next";

/**
 * Dashboard Zone — Next.js Configuration (Primary Zone)
 *
 * This is the primary zone that handles:
 * - All dashboard routes (/dashboard/*, /admin/*, /settings/*, etc.)
 * - Authentication (NextAuth)
 * - API routes
 * - Proxy (subdomain routing)
 *
 * It also rewrites /store/* to the storefront zone (apps/storefront)
 * when STOREFRONT_URL is configured.
 *
 * @see docs/architecture/ZONE_OWNERSHIP.md
 * @see docs/architecture/ROUTING_CONTRACTS.md
 */

const STOREFRONT_URL = process.env.STOREFRONT_URL;

const nextConfig: NextConfig = {
  /* config options here */
  // Enable React Compiler for Next.js 16+ optimizations
  reactCompiler: true,
  
  // Strict mode for better development experience
  reactStrictMode: true,
  
  // Skip TypeScript errors during build (safe since we run tsc separately)
  typescript: {
    ignoreBuildErrors: true,
  },
  
  // Turbopack is default in Next.js 16+ for faster builds
  // Enable persistent file system cache for faster dev rebuilds
  experimental: {
    turbopackFileSystemCacheForDev: true,
    // Optimize package imports for better tree-shaking (experimental)
    optimizePackageImports: [
      '@radix-ui/react-accordion',
      '@radix-ui/react-alert-dialog',
      '@radix-ui/react-dialog',
      '@radix-ui/react-dropdown-menu',
      '@radix-ui/react-popover',
      '@radix-ui/react-scroll-area',
      '@radix-ui/react-select',
      '@radix-ui/react-tabs',
      '@radix-ui/react-tooltip',
      // Note: lucide-react and @tabler/icons-react are already optimized by default
    ],
  },
  
  // Production compression
  compress: true,
  
  // Remove X-Powered-By header for security
  poweredByHeader: false,
  
  // Generate ETags for better caching
  generateEtags: true,
  
  // HTTP Agent options for better connection management
  httpAgentOptions: {
    keepAlive: true,
  },
  
  // Comprehensive image optimization for both local and remote images
  images: {
    // Local patterns for images in /public
    localPatterns: [
      { pathname: "/assets/**" },
      { pathname: "/icons/**" },
      { pathname: "/images/**" },
    ],
    
    // Remote patterns for CDN and external services
    remotePatterns: [
      {
        protocol: "https",
        hostname: "via.placeholder.com",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "stripe.com",
      },
      {
        protocol: "https",
        hostname: "*.stripe.com",
      },
      {
        protocol: "https",
        hostname: "cdn.shopify.com",
      },
      {
        protocol: "https",
        hostname: "**.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "codestormhub.live",
      },
      {
        protocol: "https",
        hostname: "*.codestormhub.live",
      },
    ],
    
    // Image quality and format optimization
    unoptimized: false,
    formats: ["image/avif", "image/webp"],
    
    // Cache optimized images for better performance
    minimumCacheTTL: 31536000, // 1 year cache for versioned images
    
    // Maximum width optimization
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },
  
  // Production logging configuration
  logging: {
    fetches: {
      fullUrl: process.env.NODE_ENV === 'development',
    },
  },
  
  // Headers for enhanced security and performance
  async headers() {
    const headers = [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
      // Allow store storefronts to be embedded in iframes (for preview)
      {
        source: '/store/:path*',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
        ],
      },
    ];
    return headers;
  },
  
  // ─── Multi-Zone Rewrites ───────────────────────────────────────────────────
  // When STOREFRONT_URL is set, rewrite /store/* and asset paths to the
  // storefront zone. When not set, fall through to local /store routes.
  async rewrites() {
    if (!STOREFRONT_URL) {
      // No storefront zone configured — use fallback local routes
      return [];
    }

    return [
      // Rewrite storefront zone /_next/* assets (served under /sf prefix)
      {
        source: "/sf/_next/:path*",
        destination: `${STOREFRONT_URL}/_next/:path*`,
      },
      // Rewrite /store/* pages to storefront zone
      {
        source: "/store/:path*",
        destination: `${STOREFRONT_URL}/store/:path*`,
      },
      // Rewrite /checkout/* pages to storefront zone (checkout lives in storefront)
      {
        source: "/checkout/:path*",
        destination: `${STOREFRONT_URL}/checkout/:path*`,
      },
      // Rewrite /track/* pages to storefront zone (order tracking)
      {
        source: "/track/:path*",
        destination: `${STOREFRONT_URL}/track/:path*`,
      },
    ];
  },

  // Redirects for www to non-www (production)
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: 'www.codestormhub.live',
          },
        ],
        destination: 'https://codestormhub.live/:path*',
        permanent: true,
      },
    ];
  },

  // Transpile internal workspace packages
  transpilePackages: [
    "@stormcom/shared",
    "@stormcom/ui",
    "@stormcom/storefront-engine",
  ],
};

export default nextConfig;
