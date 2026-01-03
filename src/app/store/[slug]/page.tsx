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
import { NewsletterSection } from "@/components/storefront/newsletter-section";
import { TestimonialsSection } from "@/components/storefront/testimonials-section";
import { BrandsCarousel } from "@/components/storefront/brands-carousel";
import { parseStorefrontConfig } from "@/lib/storefront/defaults";
import { ArrowRight, Sparkles, TrendingUp } from "lucide-react";
import { getTranslations } from "next-intl/server";

// Translation mappings for config-provided titles
const titleTranslations: Record<string, string> = {
  "Shop by Category": "shopByCategory",
  "Featured Products": "featuredProducts",
};

const subtitleTranslations: Record<string, string> = {
  "Explore our curated collections": "exploreCollections",
  "Hand-picked favorites just for you": "handPickedFavorites",
};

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

  // Get translations for store page
  const t = await getTranslations("store");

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

  // Fetch new arrivals (latest products)
  const newArrivals = await prisma.product.findMany({
    where: {
      storeId: store.id,
      status: "ACTIVE",
      deletedAt: null,
    },
    take: 8,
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

  // Fetch best sellers (products ordered by sales/views - using featured as proxy)
  const bestSellers = await prisma.product.findMany({
    where: {
      storeId: store.id,
      status: "ACTIVE",
      deletedAt: null,
    },
    take: 8,
    orderBy: [
      { isFeatured: "desc" },
      { createdAt: "desc" },
    ],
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

      {/* Categories Section - Enhanced */}
      {config.categories.enabled && categories.length > 0 && (
        <section className="container mx-auto px-4 py-16 lg:py-24">
          {/* Section Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-10 lg:mb-12 gap-4">
            <div className="space-y-2">
              <h2 className="text-3xl lg:text-4xl font-bold tracking-tight">
                {titleTranslations[config.categories.title] 
                  ? t(titleTranslations[config.categories.title]) 
                  : config.categories.title}
              </h2>
              {config.categories.subtitle && (
                <p className="text-muted-foreground text-lg">
                  {subtitleTranslations[config.categories.subtitle]
                    ? t(subtitleTranslations[config.categories.subtitle])
                    : config.categories.subtitle}
                </p>
              )}
            </div>
            {config.categories.showViewAll && (
              <Button 
                asChild 
                variant="outline" 
                size="lg"
                className="group hover:border-primary transition-all"
              >
                <Link href={`/store/${store.slug}/categories`}>
                  {t("viewAllCategories")}
                  <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </Button>
            )}
          </div>
          
          {/* Categories Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 lg:gap-6">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/store/${store.slug}/categories/${category.slug}`}
                className="group relative rounded-2xl overflow-hidden border-2 border-transparent hover:border-primary/30 transition-all duration-500 hover:shadow-2xl shadow-sm"
              >
                {/* Image Container */}
                <div className="aspect-square bg-muted relative overflow-hidden">
                  {category.image ? (
                    <Image
                      src={category.image}
                      alt={category.name}
                      fill
                      className="object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
                      unoptimized
                      sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, 25vw"
                    />
                  ) : (
                    <div className="w-full h-full bg-linear-to-br from-primary/10 via-secondary/10 to-accent/10 flex items-center justify-center">
                      <span className="text-5xl lg:text-6xl opacity-40">📦</span>
                    </div>
                  )}
                  
                  {/* Gradient Overlay */}
                  <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/40 to-transparent group-hover:from-black/90 transition-all duration-300" />
                  
                  {/* Hover Shine Effect */}
                  <div className="absolute inset-0 bg-linear-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                </div>
                
                {/* Category Info */}
                <div className="absolute bottom-0 left-0 right-0 p-4 lg:p-5 space-y-1">
                  <h3 className="text-white font-bold text-base lg:text-lg leading-tight group-hover:translate-y-0 translate-y-1 transition-transform duration-300">
                    {category.name}
                  </h3>
                  <p className="text-white/80 text-xs lg:text-sm font-medium">
                    {category._count.products === 1 
                      ? t("item", { count: category._count.products })
                      : t("items", { count: category._count.products })}
                  </p>
                </div>
                
                {/* Product Count Badge */}
                {category._count.products > 0 && (
                  <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-sm text-foreground px-3 py-1.5 rounded-full text-xs font-bold shadow-lg">
                    {category._count.products}
                  </div>
                )}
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
              <h2 className="text-3xl font-bold mb-2">
                {titleTranslations[config.featuredProducts.title]
                  ? t(titleTranslations[config.featuredProducts.title])
                  : config.featuredProducts.title}
              </h2>
              {config.featuredProducts.subtitle && (
                <p className="text-muted-foreground">
                  {subtitleTranslations[config.featuredProducts.subtitle]
                    ? t(subtitleTranslations[config.featuredProducts.subtitle])
                    : config.featuredProducts.subtitle}
                </p>
              )}
            </div>
            {config.featuredProducts.showViewAll && (
              <Button asChild variant="outline">
                <Link href={`/store/${store.slug}/products`}>
                  {t("viewAll")}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            )}
          </div>

          {featuredProducts.length === 0 ? (
            <div className="text-center py-16 bg-card rounded-lg border-2 border-dashed">
              <div className="text-6xl mb-4">🛍️</div>
              <h3 className="text-xl font-semibold mb-2">{t("noFeaturedProducts")}</h3>
              <p className="text-muted-foreground mb-6">
                {t("checkBackSoon")}
              </p>
              <Button asChild>
                <Link href={`/store/${store.slug}/products`}>
                  {t("browseAllProducts")}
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

      {/* New Arrivals Section */}
      {newArrivals.length > 0 && (
        <section className="container mx-auto px-4 py-16 lg:py-24">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-10 lg:mb-12 gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-6 w-6 text-primary" />
                <h2 className="text-3xl lg:text-4xl font-bold tracking-tight">
                  {t("newArrivals")}
                </h2>
              </div>
              <p className="text-muted-foreground text-lg">
                {t("freshAdditions")}
              </p>
            </div>
            <Button 
              asChild 
              variant="outline" 
              size="lg"
              className="group hover:border-primary transition-all"
            >
              <Link href={`/store/${store.slug}/products?sort=newest`}>
                {t("viewAllNew")}
                <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </Button>
          </div>
          <ProductGrid
            products={newArrivals}
            storeSlug={store.slug}
            columns={config.featuredProducts.columns}
          />
        </section>
      )}

      {/* Best Sellers Section */}
      {bestSellers.length > 0 && (
        <section className="container mx-auto px-4 py-16 lg:py-24 bg-muted/30">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-10 lg:mb-12 gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-6 w-6 text-primary" />
                <h2 className="text-3xl lg:text-4xl font-bold tracking-tight">
                  {t("bestSellers")}
                </h2>
              </div>
              <p className="text-muted-foreground text-lg">
                {t("mostPopular")}
              </p>
            </div>
            <Button 
              asChild 
              variant="outline" 
              size="lg"
              className="group hover:border-primary transition-all"
            >
              <Link href={`/store/${store.slug}/products?sort=popular`}>
                {t("viewAllPopular")}
                <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </Button>
          </div>
          <ProductGrid
            products={bestSellers}
            storeSlug={store.slug}
            columns={config.featuredProducts.columns}
          />
        </section>
      )}

      {/* Testimonials Section */}
      {config.testimonials && (
        <TestimonialsSection config={config.testimonials} />
      )}

      {/* Brands/Partners Section */}
      {config.brands && (
        <BrandsCarousel config={config.brands} />
      )}

      {/* Newsletter Section */}
      {config.newsletter && (
        <NewsletterSection config={config.newsletter} storeSlug={store.slug} />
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
