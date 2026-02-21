import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { ProductGrid } from "./components/product-grid";
import { HeroSection } from "@/components/storefront/hero-section";
import { TrustBadges } from "@/components/storefront/trust-badges";
import { DiscountBanners } from "@/components/storefront/discount-banner";
import { NewsletterSection } from "@/components/storefront/newsletter-section";
import { TestimonialsSection } from "@/components/storefront/testimonials-section";
import { BrandsCarousel } from "@/components/storefront/brands-carousel";
import { ContentSectionRenderer } from "@/components/storefront/content-section";
import { EnhancedCategoriesSection } from "@/components/storefront/enhanced-categories-section";
import { ProductCarousel } from "@/components/storefront/product-carousel";
import { parseStorefrontConfig } from "@/lib/storefront/defaults";
import { resolveStorefrontStore } from "@/lib/storefront/server/resolve-storefront-store";
import { getStoreUrlPrefix, buildStoreUrl } from "@/lib/store-url";
import { prisma } from "@/lib/prisma";
import type { SectionId, StorefrontConfig } from "@/lib/storefront/types";
import { ArrowRight, Sparkles, TrendingUp } from "lucide-react";

// ── Shared product select shape ────────────────────────────────────────

const PRODUCT_SELECT = {
  id: true,
  name: true,
  slug: true,
  price: true,
  compareAtPrice: true,
  shortDescription: true,
  thumbnailUrl: true,
  images: true,
  isFeatured: true,
  discountType: true,
  discountValue: true,
  discountStartDate: true,
  discountEndDate: true,
  category: { select: { name: true, slug: true } },
} as const;

// ── Data fetching ──────────────────────────────────────────────────────

async function fetchHomeData(storeId: string, config: StorefrontConfig) {
  const activeProductWhere = {
    storeId,
    status: "ACTIVE" as const,
    deletedAt: null,
  };

  const [featuredProducts, newArrivals, bestSellers, categories] =
    await Promise.all([
      prisma.product.findMany({
        where: { ...activeProductWhere, isFeatured: true },
        take: config.featuredProducts.productsCount,
        orderBy: { createdAt: "desc" },
        select: PRODUCT_SELECT,
      }),
      prisma.product.findMany({
        where: activeProductWhere,
        take: config.newArrivals?.productsCount ?? 8,
        orderBy: { createdAt: "desc" },
        select: PRODUCT_SELECT,
      }),
      prisma.product.findMany({
        where: activeProductWhere,
        take: config.bestSellers?.productsCount ?? 8,
        orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
        select: PRODUCT_SELECT,
      }),
      prisma.category.findMany({
        where: {
          storeId,
          isPublished: true,
          deletedAt: null,
          parentId: null,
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
              products: { where: { status: "ACTIVE", deletedAt: null } },
            },
          },
        },
      }),
    ]);

  return { featuredProducts, newArrivals, bestSellers, categories };
}

// ── Inline section renderers (categories & featured products) ──────────

type HomeData = Awaited<ReturnType<typeof fetchHomeData>>;

function CategoriesSection({
  config,
  categories,
  prefix,
}: {
  config: StorefrontConfig["categories"];
  categories: HomeData["categories"];
  prefix: string;
}) {
  if (!config.enabled || categories.length === 0) return null;

  return (
    <section
      data-section-id="categories"
      className="container mx-auto px-4 py-16 lg:py-24"
    >
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-10 lg:mb-12 gap-4">
        <div className="space-y-2">
          <h2 className="text-3xl lg:text-4xl font-bold tracking-tight">
            {config.title}
          </h2>
          {config.subtitle && (
            <p className="text-muted-foreground text-lg">{config.subtitle}</p>
          )}
        </div>
        {config.showViewAll && (
          <Button
            asChild
            variant="outline"
            size="lg"
            className="group hover:border-primary transition-all"
          >
            <Link href={buildStoreUrl(prefix, "/categories")}>
              View All Categories
              <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 lg:gap-6">
        {categories.map((category) => (
          <Link
            key={category.id}
            href={buildStoreUrl(prefix, `/categories/${category.slug}`)}
            className="group relative rounded-2xl overflow-hidden border-2 border-transparent hover:border-primary/30 transition-all duration-500 hover:shadow-2xl shadow-sm"
          >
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
                  <span className="text-5xl lg:text-6xl opacity-40" role="img" aria-label="Package">📦</span>
                </div>
              )}
              <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/40 to-transparent group-hover:from-black/90 transition-all duration-300" />
              <div className="absolute inset-0 bg-linear-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
            </div>

            <div className="absolute bottom-0 left-0 right-0 p-4 lg:p-5 space-y-1">
              <h3 className="text-white font-bold text-base lg:text-lg leading-tight group-hover:translate-y-0 translate-y-1 transition-transform duration-300">
                {category.name}
              </h3>
              <p className="text-white/80 text-xs lg:text-sm font-medium">
                {category._count.products}{" "}
                {category._count.products === 1 ? "Item" : "Items"}
              </p>
            </div>

            {category._count.products > 0 && (
              <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-sm text-foreground px-3 py-1.5 rounded-full text-xs font-bold shadow-lg">
                {category._count.products}
              </div>
            )}
          </Link>
        ))}
      </div>
    </section>
  );
}

function FeaturedProductsSection({
  config,
  products,
  storeSlug,
  prefix,
}: {
  config: StorefrontConfig["featuredProducts"];
  products: HomeData["featuredProducts"];
  storeSlug: string;
  prefix: string;
}) {
  if (!config.enabled) return null;

  return (
    <section
      data-section-id="featuredProducts"
      className="container mx-auto px-4 py-16 bg-muted/30"
    >
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-3xl font-bold mb-2">{config.title}</h2>
          {config.subtitle && (
            <p className="text-muted-foreground">{config.subtitle}</p>
          )}
        </div>
        {config.showViewAll && (
          <Button asChild variant="outline">
            <Link href={buildStoreUrl(prefix, "/products")}>
              View All
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        )}
      </div>

      {products.length === 0 ? (
        <div className="text-center py-16 bg-card rounded-lg border-2 border-dashed">
          <div className="text-6xl mb-4" role="img" aria-label="Shopping bag">🛍️</div>
          <h3 className="text-xl font-semibold mb-2">No Featured Products Yet</h3>
          <p className="text-muted-foreground mb-6">
            Check back soon for amazing deals!
          </p>
          <Button asChild>
            <Link href={buildStoreUrl(prefix, "/products")}>
              Browse All Products
            </Link>
          </Button>
        </div>
      ) : (
        <ProductGrid
          products={products}
          storeSlug={storeSlug}
          columns={config.columns}
          cardStyle={config.cardStyle}
        />
      )}
    </section>
  );
}

// ── Section order renderer ─────────────────────────────────────────────

function renderSection(
  sectionId: SectionId,
  config: StorefrontConfig,
  data: HomeData,
  store: { name: string; slug: string },
  prefix: string,
): React.ReactNode {
  switch (sectionId) {
    case "hero":
      return (
        <HeroSection
          key="hero"
          config={config.hero}
          storeName={store.name}
          storeSlug={store.slug}
        />
      );

    case "trustBadges":
      return <TrustBadges key="trustBadges" config={config.trustBadges} />;

    case "categories":
      return (
        <EnhancedCategoriesSection
          key="categories"
          config={config.categories}
          categories={data.categories}
        />
      );

    case "featuredProducts":
      return (
        <FeaturedProductsSection
          key="featuredProducts"
          config={config.featuredProducts}
          products={data.featuredProducts}
          storeSlug={store.slug}
          prefix={prefix}
        />
      );

    case "newArrivals":
      if (!config.newArrivals?.enabled || data.newArrivals.length === 0) return null;
      return (
        <section key="newArrivals" data-section-id="newArrivals" className="container mx-auto px-4 py-16 lg:py-24">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-10 lg:mb-12 gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-6 w-6 text-primary" aria-hidden="true" />
                <h2 className="text-3xl lg:text-4xl font-bold tracking-tight">
                  {config.newArrivals.title}
                </h2>
              </div>
              {config.newArrivals.subtitle && (
                <p className="text-muted-foreground text-lg">{config.newArrivals.subtitle}</p>
              )}
            </div>
            {config.newArrivals.showViewAll && (
              <Button asChild variant="outline" size="lg" className="group hover:border-primary transition-all">
                <Link href={buildStoreUrl(prefix, "/products?sort=newest")}>
                  View All New
                  <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </Button>
            )}
          </div>
          <ProductGrid
            products={data.newArrivals}
            storeSlug={store.slug}
            columns={config.newArrivals.columns ?? config.featuredProducts.columns}
          />
        </section>
      );

    case "bestSellers":
      if (!config.bestSellers?.enabled || data.bestSellers.length === 0) return null;
      return (
        <section key="bestSellers" data-section-id="bestSellers" className="container mx-auto px-4 py-16 lg:py-24 bg-muted/30">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-10 lg:mb-12 gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-6 w-6 text-primary" aria-hidden="true" />
                <h2 className="text-3xl lg:text-4xl font-bold tracking-tight">
                  {config.bestSellers.title}
                </h2>
              </div>
              {config.bestSellers.subtitle && (
                <p className="text-muted-foreground text-lg">{config.bestSellers.subtitle}</p>
              )}
            </div>
            {config.bestSellers.showViewAll && (
              <Button asChild variant="outline" size="lg" className="group hover:border-primary transition-all">
                <Link href={buildStoreUrl(prefix, "/products?sort=popular")}>
                  View All Popular
                  <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </Button>
            )}
          </div>
          <ProductGrid
            products={data.bestSellers}
            storeSlug={store.slug}
            columns={config.bestSellers.columns ?? config.featuredProducts.columns}
          />
        </section>
      );

    case "testimonials":
      return config.testimonials ? (
        <TestimonialsSection key="testimonials" config={config.testimonials} />
      ) : null;

    case "brands":
      return config.brands ? (
        <BrandsCarousel key="brands" config={config.brands} />
      ) : null;

    case "newsletter":
      return config.newsletter ? (
        <NewsletterSection
          key="newsletter"
          config={config.newsletter}
          storeSlug={store.slug}
        />
      ) : null;

    case "discountBanners":
      return (
        <DiscountBanners
          key="discountBanners"
          banners={config.discountBanners}
          position="bottom"
        />
      );

    case "content":
      return config.content ? (
        <ContentSectionRenderer key="content" config={config.content} />
      ) : null;

    default:
      return null;
  }
}

// ── Page component ─────────────────────────────────────────────────────

interface StoreHomePageProps {
  params: Promise<{ slug: string }>;
}

/**
 * Storefront homepage — renders sections in the order
 * defined by config.sectionOrder for true WYSIWYG parity
 * with the visual editor.
 */
export default async function StoreHomePage({ params }: StoreHomePageProps) {
  const { slug } = await params;

  const store = await resolveStorefrontStore(slug, {
    id: true,
    name: true,
    slug: true,
    description: true,
    storefrontConfig: true,
  });

  const config = parseStorefrontConfig(store.storefrontConfig, store.name);
  const prefix = await getStoreUrlPrefix(store.slug);
  const data = await fetchHomeData(store.id, config);

  return (
    <div className="min-h-screen">
      {/* Top discount banner — always rendered first, outside sectionOrder */}
      <DiscountBanners banners={config.discountBanners} position="top" />

      {/* Ordered sections from config.sectionOrder */}
      {config.sectionOrder.map((sectionId) =>
        renderSection(
          sectionId,
          config,
          data,
          { name: store.name, slug: store.slug },
          prefix,
        ),
      )}
    </div>
  );
}
