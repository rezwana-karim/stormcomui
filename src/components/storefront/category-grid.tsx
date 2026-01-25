"use client";

/**
 * Category Grid Component
 * 
 * A 3-column responsive category showcase with image cards,
 * gradient overlays, and elegant hover effects.
 * 
 * Inspired by the Dapper Divine Design template's category section.
 * 
 * Features:
 * - 3/4 aspect ratio cards with responsive layout
 * - Gradient overlay from bottom (charcoal to transparent)
 * - Hover effects: image scale, arrow animation
 * - Serif typography option for elegant templates
 * - Customizable via storefront config
 */

import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { ArrowRight } from "lucide-react";

interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  image?: string | null;
  productCount?: number;
}

interface CategoryGridProps {
  categories: Category[];
  storeSlug: string;
  title?: string;
  subtitle?: string;
  aspectRatio?: "3/4" | "16/9" | "1/1" | "4/3";
  showDescription?: boolean;
  showProductCount?: boolean;
  useSerifFont?: boolean;
  maxCategories?: number;
  className?: string;
}

/**
 * Get aspect ratio class
 */
function getAspectRatioClass(aspectRatio: CategoryGridProps["aspectRatio"]): string {
  const ratios: Record<NonNullable<CategoryGridProps["aspectRatio"]>, string> = {
    "3/4": "aspect-[3/4]",
    "16/9": "aspect-video",
    "1/1": "aspect-square",
    "4/3": "aspect-[4/3]",
  };
  return ratios[aspectRatio || "3/4"];
}

/**
 * Category Card Component
 */
function CategoryCard({
  category,
  storeSlug,
  aspectRatio,
  showDescription,
  showProductCount,
  useSerifFont,
  index,
}: {
  category: Category;
  storeSlug: string;
  aspectRatio: CategoryGridProps["aspectRatio"];
  showDescription: boolean;
  showProductCount: boolean;
  useSerifFont: boolean;
  index: number;
}) {
  const aspectClass = getAspectRatioClass(aspectRatio);

  return (
    <Link
      href={`/store/${storeSlug}/categories/${category.slug}`}
      className={cn(
        "group relative overflow-hidden bg-card rounded-lg",
        aspectClass,
        "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-500"
      )}
      style={{
        animationDelay: `${index * 100}ms`,
      }}
    >
      {/* Background Image */}
      {category.image ? (
        <Image
          src={category.image}
          alt={category.name}
          fill
          className="object-cover transition-transform duration-700 group-hover:scale-105"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          unoptimized
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-muted via-muted/80 to-muted flex items-center justify-center">
          <span className="text-6xl opacity-30">📦</span>
        </div>
      )}

      {/* Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

      {/* Content */}
      <div className="absolute bottom-0 left-0 right-0 p-5 md:p-6 lg:p-8">
        {/* Category Name */}
        <h3
          className={cn(
            "text-xl md:text-2xl lg:text-3xl text-white mb-2",
            useSerifFont ? "font-serif font-medium" : "font-bold"
          )}
        >
          {category.name}
        </h3>

        {/* Description */}
        {showDescription && category.description && (
          <p className="text-white/70 text-sm mb-3 line-clamp-2">
            {category.description}
          </p>
        )}

        {/* Product Count */}
        {showProductCount && category.productCount !== undefined && (
          <p className="text-white/60 text-xs mb-3">
            {category.productCount} {category.productCount === 1 ? "product" : "products"}
          </p>
        )}

        {/* Explore Link */}
        <span className="inline-flex items-center gap-2 text-sm font-medium text-white tracking-wide uppercase group-hover:gap-4 transition-all duration-300">
          Explore <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
        </span>
      </div>
    </Link>
  );
}

/**
 * Category Grid Component
 * 
 * Displays categories in a responsive grid with image cards.
 */
export function CategoryGrid({
  categories,
  storeSlug,
  title,
  subtitle,
  aspectRatio = "3/4",
  showDescription = true,
  showProductCount = false,
  useSerifFont = false,
  maxCategories = 6,
  className,
}: CategoryGridProps) {
  const displayCategories = categories.slice(0, maxCategories);

  if (displayCategories.length === 0) {
    return null;
  }

  return (
    <section className={cn("py-16 md:py-24 lg:py-32", className)}>
      <div className="container mx-auto px-4">
        {/* Section Header */}
        {(title || subtitle) && (
          <div className="text-center mb-12 md:mb-16">
            {title && (
              <h2
                className={cn(
                  "text-3xl md:text-4xl lg:text-5xl mb-4",
                  useSerifFont ? "font-serif font-medium" : "font-bold"
                )}
              >
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="text-muted-foreground max-w-lg mx-auto text-base md:text-lg">
                {subtitle}
              </p>
            )}
          </div>
        )}

        {/* Category Grid */}
        <div
          className={cn(
            "grid gap-4 md:gap-6 lg:gap-8",
            displayCategories.length === 1 && "grid-cols-1",
            displayCategories.length === 2 && "grid-cols-1 md:grid-cols-2",
            displayCategories.length >= 3 && "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
          )}
        >
          {displayCategories.map((category, index) => (
            <CategoryCard
              key={category.id}
              category={category}
              storeSlug={storeSlug}
              aspectRatio={aspectRatio}
              showDescription={showDescription}
              showProductCount={showProductCount}
              useSerifFont={useSerifFont}
              index={index}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * Category Grid Skeleton for loading states
 */
export function CategoryGridSkeleton({
  count = 3,
  aspectRatio = "3/4",
}: {
  count?: number;
  aspectRatio?: CategoryGridProps["aspectRatio"];
}) {
  const aspectClass = getAspectRatioClass(aspectRatio);

  return (
    <section className="py-16 md:py-24 lg:py-32">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12 md:mb-16">
          <div className="h-10 w-64 bg-muted rounded-lg mx-auto mb-4 animate-pulse" />
          <div className="h-6 w-96 bg-muted rounded-lg mx-auto animate-pulse" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 lg:gap-8">
          {Array.from({ length: count }).map((_, i) => (
            <div
              key={i}
              className={cn("bg-muted rounded-lg animate-pulse", aspectClass)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export default CategoryGrid;
