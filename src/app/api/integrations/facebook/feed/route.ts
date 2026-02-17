/**
 * Meta Product Feed API Route
 *
 * Generates and serves product feeds for Meta Catalog import.
 * Supports both CSV and XML (RSS 2.0) formats.
 *
 * Usage:
 * - GET /api/integrations/facebook/feed?storeId=xxx&format=csv
 * - GET /api/integrations/facebook/feed?storeId=xxx&format=xml
 *
 * @module api/integrations/facebook/feed
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateStoreFeed } from '@/lib/integrations/facebook/feed-generator';

/**
 * Ensures app URL has proper protocol
 */
function getAppUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!envUrl) return 'http://localhost:3000';
  if (envUrl.startsWith('http://') || envUrl.startsWith('https://')) return envUrl;
  const protocol = envUrl.includes('localhost') ? 'http://' : 'https://';
  return `${protocol}${envUrl}`;
}

export const dynamic = 'force-dynamic';
export const revalidate = 0;

/**
 * GET - Generate and serve product feed
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('storeId');
    const format = (searchParams.get('format') || 'csv') as 'csv' | 'xml';
    const includeOutOfStock = searchParams.get('includeOutOfStock') !== 'false';

    // Validate store ID
    if (!storeId) {
      return NextResponse.json(
        { error: 'storeId parameter is required' },
        { status: 400 }
      );
    }

    // Verify store exists and has Facebook integration
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: {
        id: true,
        name: true,
        slug: true,
        customDomain: true,
        subdomain: true,
        facebookIntegration: {
          select: { id: true, isActive: true },
        },
      },
    });

    if (!store) {
      return NextResponse.json(
        { error: 'Store not found' },
        { status: 404 }
      );
    }

    // Check if Facebook integration is active (optional, for security)
    // Uncomment to restrict feed access to stores with active integration
    // if (!store.facebookIntegration?.isActive) {
    //   return NextResponse.json(
    //     { error: 'Facebook integration not active' },
    //     { status: 403 }
    //   );
    // }

    // Determine base URL for product links
    const baseUrl = store.customDomain
      ? `https://${store.customDomain}`
      : store.subdomain
        ? `https://${store.subdomain}.${process.env.NEXT_PUBLIC_APP_DOMAIN || 'localhost:3000'}`
        : `${getAppUrl()}/store/${store.slug}`;

    // Generate feed
    const feed = await generateStoreFeed({
      storeId,
      baseUrl,
      currency: 'USD', // TODO: Get from store settings
      includeOutOfStock,
    });

    // Return appropriate format
    if (format === 'xml') {
      return new NextResponse(feed.xml, {
        status: 200,
        headers: {
          'Content-Type': 'application/xml; charset=utf-8',
          'Content-Disposition': `inline; filename="${store.slug}-catalog.xml"`,
          'Cache-Control': 'public, max-age=3600', // Cache for 1 hour
          'X-Product-Count': feed.productCount.toString(),
        },
      });
    }

    // Default to CSV
    return new NextResponse(feed.csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `inline; filename="${store.slug}-catalog.csv"`,
        'Cache-Control': 'public, max-age=3600', // Cache for 1 hour
        'X-Product-Count': feed.productCount.toString(),
      },
    });
  } catch (error) {
    console.error('Feed generation error:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Feed generation failed',
      },
      { status: 500 }
    );
  }
}

