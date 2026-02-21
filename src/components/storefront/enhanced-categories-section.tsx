"use client";

import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
} from "@/components/ui/carousel";
import { cn } from "@/lib/utils";
import type { CategoriesSection } from "@/lib/storefront/types";
import { useStoreUrl } from "@/components/storefront/store-url-provider";

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  image?: string | null;
  _count: { products: number };
}

interface CategoriesSectionProps {
  config: CategoriesSection;
  categories: CategoryItem[];
  className?: string;
}

// ─── Category Card (shared) ────────────────────────────────────────────────────

function CategoryCard({ category }: { category: CategoryItem }) {
  const { storeUrl } = useStoreUrl();
  return (
    <Link
      href={storeUrl(`/categories/${category.slug}`)}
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
  );
}

// ─── Main export ───────────────────────────────────────────────────────────────

/**
 * Categories section with:
 * - `grid` mode (default): responsive CSS grid
 * - `carousel` mode: horizontal swipeable Embla carousel
 */
export function EnhancedCategoriesSection({ config, categories, className }: CategoriesSectionProps) {
  const { storeUrl } = useStoreUrl();
  if (!config.enabled || categories.length === 0) return null;

  const displayed = categories.slice(0, config.maxCategories);
  const isCarousel = config.displayStyle === "carousel";

  return (
    <section data-section-id="categories" className={cn("container mx-auto px-4 py-16 lg:py-24", className)}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-10 lg:mb-12 gap-4">
        <div className="space-y-2">
          <h2 className="text-3xl lg:text-4xl font-bold tracking-tight">{config.title}</h2>
          {config.subtitle && <p className="text-muted-foreground text-lg">{config.subtitle}</p>}
        </div>
        {config.showViewAll && (
          <Button asChild variant="outline" size="lg" className="group hover:border-primary transition-all">
            <Link href={storeUrl("/categories")}>
              View All Categories
              <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </Button>
        )}
      </div>

      {/* Content */}
      {isCarousel ? (
        <Carousel
          opts={{ align: "start", loop: displayed.length > 4 }}
          className="w-full"
        >
          <CarouselContent className="-ml-4">
            {displayed.map((cat) => (
              <CarouselItem
                key={cat.id}
                className="pl-4 basis-full sm:basis-1/2 md:basis-1/3 lg:basis-1/4"
              >
                <CategoryCard category={cat} />
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious className="hidden md:flex -left-4 lg:-left-5" />
          <CarouselNext className="hidden md:flex -right-4 lg:-right-5" />
        </Carousel>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 lg:gap-6">
          {displayed.map((cat) => (
            <CategoryCard key={cat.id} category={cat} />
          ))}
        </div>
      )}
    </section>
  );
}
