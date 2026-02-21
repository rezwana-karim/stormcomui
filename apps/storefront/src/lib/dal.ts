/**
 * Storefront Data Access Layer (DAL)
 *
 * All database queries for storefront pages must go through this module.
 * Every function receives a `TenantIdentity` (or `storeId`) and
 * automatically scopes queries with `storeId + deletedAt: null`.
 *
 * Benefits:
 * - Single place to audit tenant isolation.
 * - Easy to add caching, rate limiting, or RLS in the future.
 * - Server-only: must not be imported from client components.
 *
 * @see docs/architecture/TENANT_RISK_REGISTER.md
 */

import "server-only";
import { prisma } from "@/lib/prisma";
import type { TenantIdentity } from "@/lib/tenant-context";

// ---------------------------------------------------------------------------
// Tenant-scoped where clause builder
// ---------------------------------------------------------------------------

function scoped(tenant: TenantIdentity, extra?: Record<string, unknown>) {
  return { storeId: tenant.storeId, deletedAt: null, ...extra };
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export async function getStoreBySlug(slug: string) {
  return prisma.store.findFirst({
    where: { slug, deletedAt: null },
    select: {
      id: true,
      name: true,
      slug: true,
      logo: true,
      description: true,
      email: true,
      phone: true,
      address: true,
      city: true,
      state: true,
      postalCode: true,
      website: true,
      currency: true,
      storefrontConfig: true,
      organizationId: true,
    },
  });
}

export async function getStoreMetadata(slug: string) {
  return prisma.store.findFirst({
    where: { slug, deletedAt: null },
    select: { id: true, name: true, description: true },
  });
}

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------

export interface ProductListOptions {
  categorySlug?: string;
  brandSlug?: string;
  search?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
  isFeatured?: boolean;
}

export async function getProducts(
  tenant: TenantIdentity,
  options: ProductListOptions = {}
) {
  const {
    categorySlug,
    brandSlug,
    search,
    sort = "newest",
    page = 1,
    pageSize = 12,
    isFeatured,
  } = options;

  // Build dynamic where clause
  const where: Record<string, unknown> = scoped(tenant, {
    status: "ACTIVE",
  });

  if (isFeatured !== undefined) where.isFeatured = isFeatured;
  if (search) where.name = { contains: search, mode: "insensitive" };

  // Resolve category/brand slugs to IDs
  if (categorySlug) {
    const cat = await prisma.category.findFirst({
      where: scoped(tenant, { slug: categorySlug }),
      select: { id: true },
    });
    if (cat) where.categoryId = cat.id;
  }

  if (brandSlug) {
    const brand = await prisma.brand.findFirst({
      where: scoped(tenant, { slug: brandSlug }),
      select: { id: true },
    });
    if (brand) where.brandId = brand.id;
  }

  // Sort mapping
  const orderBy = (() => {
    switch (sort) {
      case "price-asc":
        return { price: "asc" as const };
      case "price-desc":
        return { price: "desc" as const };
      case "name-asc":
        return { name: "asc" as const };
      case "name-desc":
        return { name: "desc" as const };
      case "oldest":
        return { createdAt: "asc" as const };
      case "newest":
      default:
        return { createdAt: "desc" as const };
    }
  })();

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy,
      take: pageSize,
      skip: (page - 1) * pageSize,
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        price: true,
        compareAtPrice: true,
        images: true,
        status: true,
        isFeatured: true,
        inventoryQty: true,
        inventoryStatus: true,
        sku: true,
        categoryId: true,
        brandId: true,
        variants: true,
        createdAt: true,
        category: { select: { id: true, name: true, slug: true } },
        brand: { select: { id: true, name: true, slug: true } },
      },
    }),
    prisma.product.count({ where }),
  ]);

  return { products, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
}

export async function getProductBySlug(
  tenant: TenantIdentity,
  productSlug: string
) {
  return prisma.product.findFirst({
    where: scoped(tenant, { slug: productSlug, status: "ACTIVE" }),
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      price: true,
      compareAtPrice: true,
      images: true,
      status: true,
      isFeatured: true,
      inventoryQty: true,
      inventoryStatus: true,
      sku: true,
      weight: true,
      categoryId: true,
      brandId: true,
      variants: true,
      createdAt: true,
      category: { select: { id: true, name: true, slug: true } },
      brand: { select: { id: true, name: true, slug: true } },
    },
  });
}

export async function getRelatedProducts(
  tenant: TenantIdentity,
  productId: string,
  categoryId: string | null,
  limit = 4
) {
  return prisma.product.findMany({
    where: scoped(tenant, {
      status: "ACTIVE",
      id: { not: productId },
      ...(categoryId ? { categoryId } : {}),
    }),
    take: limit,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      slug: true,
      price: true,
      compareAtPrice: true,
      images: true,
      inventoryQty: true,
      inventoryStatus: true,
      variants: true,
      category: { select: { id: true, name: true, slug: true } },
    },
  });
}

export async function getFeaturedProducts(
  tenant: TenantIdentity,
  limit = 8
) {
  return prisma.product.findMany({
    where: scoped(tenant, { status: "ACTIVE", isFeatured: true }),
    take: limit,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      slug: true,
      price: true,
      compareAtPrice: true,
      images: true,
      inventoryQty: true,
      inventoryStatus: true,
      isFeatured: true,
      variants: true,
      category: { select: { id: true, name: true, slug: true } },
    },
  });
}

export async function getNewArrivals(
  tenant: TenantIdentity,
  limit = 8
) {
  return prisma.product.findMany({
    where: scoped(tenant, { status: "ACTIVE" }),
    take: limit,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      slug: true,
      price: true,
      compareAtPrice: true,
      images: true,
      inventoryQty: true,
      inventoryStatus: true,
      variants: true,
      category: { select: { id: true, name: true, slug: true } },
    },
  });
}

export async function getBestSellers(
  tenant: TenantIdentity,
  limit = 8
) {
  return prisma.product.findMany({
    where: scoped(tenant, { status: "ACTIVE" }),
    take: limit,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      slug: true,
      price: true,
      compareAtPrice: true,
      images: true,
      inventoryQty: true,
      inventoryStatus: true,
      variants: true,
      category: { select: { id: true, name: true, slug: true } },
    },
  });
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

export async function getCategories(
  tenant: TenantIdentity,
  options?: { topLevelOnly?: boolean }
) {
  const where = scoped(tenant, {
    isPublished: true,
    ...(options?.topLevelOnly ? { parentId: null } : {}),
  });

  return prisma.category.findMany({
    where,
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      image: true,
      parentId: true,
      _count: { select: { products: true } },
    },
  });
}

export async function getCategoryBySlug(
  tenant: TenantIdentity,
  categorySlug: string
) {
  return prisma.category.findFirst({
    where: scoped(tenant, { slug: categorySlug, isPublished: true }),
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      image: true,
      parentId: true,
    },
  });
}

export async function getCategoryWithProducts(
  tenant: TenantIdentity,
  categorySlug: string,
  limit?: number
) {
  const category = await prisma.category.findFirst({
    where: scoped(tenant, { slug: categorySlug, isPublished: true }),
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      image: true,
    },
  });

  if (!category) return null;

  const products = await prisma.product.findMany({
    where: scoped(tenant, { categoryId: category.id, status: "ACTIVE" }),
    ...(limit ? { take: limit } : {}),
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      slug: true,
      price: true,
      compareAtPrice: true,
      images: true,
      inventoryQty: true,
      inventoryStatus: true,
      variants: true,
    },
  });

  return { category, products };
}

// ---------------------------------------------------------------------------
// Brands
// ---------------------------------------------------------------------------

export async function getBrands(tenant: TenantIdentity) {
  return prisma.brand.findMany({
    where: scoped(tenant, { isPublished: true }),
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      logo: true,
    },
  });
}

// ---------------------------------------------------------------------------
// Discounts / Coupons (public-safe)
// ---------------------------------------------------------------------------

export async function getActiveDiscountCodes(tenant: TenantIdentity) {
  const now = new Date();
  return prisma.discountCode.findMany({
    where: {
      ...scoped(tenant),
      isActive: true,
      startsAt: { lte: now },
      OR: [{ expiresAt: null }, { expiresAt: { gte: now } }],
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      code: true,
      type: true,
      value: true,
      minOrderAmount: true,
      startsAt: true,
      expiresAt: true,
    },
  });
}

// ---------------------------------------------------------------------------
// Storefront Config
// ---------------------------------------------------------------------------

export async function getStorefrontConfig(slug: string) {
  return prisma.store.findFirst({
    where: { slug, deletedAt: null },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      storefrontConfig: true,
    },
  });
}
