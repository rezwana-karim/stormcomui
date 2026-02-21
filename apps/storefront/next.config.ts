import type { NextConfig } from "next";
import { STOREFRONT_ASSET_PREFIX } from "@stormcom/shared/zones";

/**
 * Storefront Zone — Next.js Configuration
 *
 * This is the secondary zone that renders tenant-facing store pages.
 * The dashboard zone (root app) rewrites /store/* paths here.
 *
 * Key differences from dashboard zone:
 * - Has assetPrefix "/sf" to avoid _next collisions
 * - No NextAuth (auth lives in dashboard)
 * - No Prisma migrations (dashboard owns the database)
 * - Lighter dependency footprint
 *
 * @see docs/architecture/ZONE_OWNERSHIP.md
 * @see docs/architecture/DECISIONS.md (ADR-005)
 */
const nextConfig: NextConfig = {
  // Asset prefix to avoid _next collision with dashboard zone
  assetPrefix: STOREFRONT_ASSET_PREFIX,

  // Enable React Compiler for Next.js 16+ optimizations
  reactCompiler: true,

  // Strict mode for better development experience
  reactStrictMode: true,

  // Skip TypeScript errors during build (safe since we run tsc separately)
  typescript: {
    ignoreBuildErrors: true,
  },

  experimental: {
    // Turbopack persistent cache for faster dev rebuilds
    turbopackFileSystemCacheForDev: true,
  },

  // Production compression
  compress: true,

  // Remove X-Powered-By header for security
  poweredByHeader: false,

  // Generate ETags for better caching
  generateEtags: true,

  // Image optimization
  images: {
    localPatterns: [
      { pathname: "/assets/**" },
      { pathname: "/icons/**" },
      { pathname: "/images/**" },
    ],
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
    unoptimized: false,
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 31536000,
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },

  // Logging
  logging: {
    fetches: {
      fullUrl: process.env.NODE_ENV === "development",
    },
  },

  // Security headers
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-DNS-Prefetch-Control", value: "on" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
          // SAMEORIGIN for storefront to allow theme editor iframe preview
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-XSS-Protection", value: "1; mode=block" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },

  // Transpile internal packages
  transpilePackages: [
    "@stormcom/shared",
    "@stormcom/ui",
    "@stormcom/storefront-engine",
  ],
};

export default nextConfig;
