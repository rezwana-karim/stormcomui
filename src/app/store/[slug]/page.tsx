import { headers } from "next/headers";
import prisma from "@/lib/prisma";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ProductGrid } from "./components/product-grid";
import { HeroSection } from "@/components/storefront/hero-section";
import { TrustBadges } from "@/components/storefront/trust-badges";
import { DiscountBanners } from "@/components/storefront/discount-banner";
import { parseStorefrontConfig } from "@/lib/storefront/defaults";
import { ArrowRight } from "lucide-react";

interface StoreHomePageProps {
  params: Promise<{ slug: string }>;
}

/**
 * Modern store homepage with hero, categories, and featured products
 * Responsive design with gradient backgrounds and trust badges
 * Now supports dynamic storefront configuration
 */
export default async function StoreHomePage({ params }: StoreHomePageProps) {
  const { slug } = await params;
  
  // Get store ID from headers (set by middleware) or lookup by slug
  const headersList = await headers();
  const storeId = headersList.get("x-store-id");

  // Get store and featured products
  const store = await prisma.store.findFirst({
    where: storeId 
      ? { id: storeId, deletedAt: null }
      : { slug, deletedAt: null },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      storefrontConfig: true,
    },
  });

  if (!store) {
    notFound();
  }

  // Parse storefront configuration
  const config = parseStorefrontConfig(store.storefrontConfig, store.name);

  // Fetch featured products
  const featuredProducts = await prisma.product.findMany({
    where: {
      storeId: store.id,
      isFeatured: true,
      status: "ACTIVE",
      deletedAt: null,
    },
    take: config.featuredProducts.productsCount,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      slug: true,
      price: true,
      compareAtPrice: true,
      thumbnailUrl: true,
      images: true,
      isFeatured: true,
      category: {
        select: {
          name: true,
          slug: true,
        },
      },
    },
  });

  // Fetch categories for navigation
  const categories = await prisma.category.findMany({
    where: {
      storeId: store.id,
      isPublished: true,
      deletedAt: null,
      parentId: null, // Top-level categories only
    },
    take: config.categories.maxCategories,
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      image: true,
      description: true,
      _count: {
        select: {
          products: {
            where: {
              status: "ACTIVE",
              deletedAt: null,
            },
          },
        },
      },
    },
  });

  return (
    <div className="min-h-screen">
      {/* Top Discount Banners */}
      <DiscountBanners 
        banners={config.discountBanners} 
        storeSlug={store.slug}
        position="top"
      />

      {/* Dynamic Hero Section */}
      <HeroSection
        config={config.hero}
        storeName={store.name}
        storeSlug={store.slug}
      />

      {/* Trust Badges */}
      <TrustBadges config={config.trustBadges} />

      {/* Categories Section */}
      {config.categories.enabled && categories.length > 0 && (
        <section className="container mx-auto px-4 py-16">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-3xl font-bold mb-2">{config.categories.title}</h2>
              {config.categories.subtitle && (
                <p className="text-muted-foreground">
                  {config.categories.subtitle}
                </p>
              )}
            </div>
            {config.categories.showViewAll && (
              <Button asChild variant="outline">
                <Link href={`/store/${store.slug}/categories`}>
                  View All
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            )}
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 sm:gap-6">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/store/${store.slug}/categories/${category.slug}`}
                className="group relative rounded-xl overflow-hidden border-2 border-transparent hover:border-primary transition-all duration-300 hover:shadow-xl"
              >
                {category.image ? (
                  <div className="aspect-square bg-muted relative">
                    <Image
                      src={category.image}
                      alt={category.name}
                      fill
                      className="object-cover group-hover:scale-110 transition-transform duration-500"
                      unoptimized
                      sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, 25vw"
                    />
                  </div>
                ) : (
                  <div className="aspect-square bg-gradient-to-br from-muted to-muted/50 flex items-center justify-center">
                    <span className="text-5xl opacity-30">📦</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-4">
                  <h3 className="text-white font-bold text-lg mb-1">
                    {category.name}
                  </h3>
                  <p className="text-white/80 text-sm">
                    {category._count.products} {category._count.products === 1 ? 'product' : 'products'}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Products Section */}
      {config.featuredProducts.enabled && (
        <section className="container mx-auto px-4 py-16 bg-muted/30">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-3xl font-bold mb-2">{config.featuredProducts.title}</h2>
              {config.featuredProducts.subtitle && (
                <p className="text-muted-foreground">
                  {config.featuredProducts.subtitle}
                </p>
              )}
            </div>
            {config.featuredProducts.showViewAll && (
              <Button asChild variant="outline">
                <Link href={`/store/${store.slug}/products`}>
                  View All
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            )}
          </div>

          {featuredProducts.length === 0 ? (
            <div className="text-center py-16 bg-card rounded-lg border-2 border-dashed">
              <div className="text-6xl mb-4">🛍️</div>
              <h3 className="text-xl font-semibold mb-2">No Featured Products Yet</h3>
              <p className="text-muted-foreground mb-6">
                Check back soon for amazing deals!
              </p>
              <Button asChild>
                <Link href={`/store/${store.slug}/products`}>
                  Browse All Products
                </Link>
              </Button>
            </div>
          ) : (
            <ProductGrid
              products={featuredProducts}
              storeSlug={store.slug}
              columns={config.featuredProducts.columns}
            />
          )}
        </section>
      )}

      {/* Bottom Discount Banners */}
      <DiscountBanners 
        banners={config.discountBanners} 
        storeSlug={store.slug}
        position="bottom"
      />
    </div>
  );
}
