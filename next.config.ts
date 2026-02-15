import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Enable React Compiler for Next.js 16+ optimizations
  reactCompiler: true,
  
  // Skip TypeScript errors during build (safe since we run tsc separately)
  typescript: {
    ignoreBuildErrors: true,
  },
  
  // Turbopack is default in Next.js 16+ for faster builds
  // Enable persistent file system cache for faster dev rebuilds
  experimental: {
    turbopackFileSystemCacheForDev: true,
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
};

export default nextConfig;
