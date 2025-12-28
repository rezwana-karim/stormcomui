import type { NextConfig } from "next";
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n.ts');

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  
  // Turbopack is default in Next.js 16+ for faster builds
  // Enable persistent file system cache for faster dev rebuilds
  experimental: {
    turbopackFileSystemCacheForDev: true,
  },
  
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "via.placeholder.com",
      },
    ],
  },
};

export default withNextIntl(nextConfig);
