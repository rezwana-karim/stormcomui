import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: false,
  
  // Skip TypeScript errors during build (safe since we run tsc separately)
  typescript: {
    ignoreBuildErrors: true,
  },
  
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

export default nextConfig;
