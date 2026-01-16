import { NextRequest, NextResponse } from "next/server";
import { apiHandler } from "@/lib/api-middleware";
import prisma from "@/lib/prisma";

/**
 * Store lookup API for middleware subdomain routing
 * 
 * GET /api/stores/lookup?subdomain=vendor1&domain=vendor1.localhost
 * 
 * Returns minimal store data for routing decisions
 * Public endpoint - used by storefront for payment method detection
 */
export const GET = apiHandler({ skipAuth: true }, async (request: NextRequest) => {
  const { searchParams } = new URL(request.url);
  const subdomain = searchParams.get("subdomain");
  const domain = searchParams.get("domain");
  const slug = searchParams.get("slug");

  if (!subdomain && !domain && !slug) {
    return NextResponse.json(
      { error: "subdomain, domain, or slug required" },
      { status: 400 }
    );
  }

  // Build query conditions
  const conditions = [];
    
  if (subdomain) {
    conditions.push({ subdomain: subdomain });
  }
  
  if (domain) {
    conditions.push({ customDomain: domain });
  }

  if (slug) {
    conditions.push({ slug: slug });
  }

  // Query for store
  const store = await prisma.store.findFirst({
    where: {
      OR: conditions,
      deletedAt: null,
    },
    select: {
      id: true,
      slug: true,
      name: true,
      subdomain: true,
      customDomain: true,
      organizationId: true,
      bkashEnabled: true,
      bkashSandboxMode: true,
    },
  });

  if (!store) {
    return NextResponse.json({ error: "Store not found" }, { status: 404 });
  }

  return NextResponse.json({
    id: store.id,
    slug: store.slug,
    name: store.name,
    bkashEnabled: store.bkashEnabled,
    bkashSandboxMode: store.bkashSandboxMode,
  });
});
