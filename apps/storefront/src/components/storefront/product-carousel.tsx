"use client";

import { useCallback, useEffect, useState } from "react";
import { ProductCard } from "@/app/store/[slug]/components/product-card";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
  type CarouselApi,
} from "@/components/ui/carousel";
import { cn } from "@/lib/utils";
import type { ProductCardStyle } from "@/lib/storefront/types";
import type { DiscountType } from "@prisma/client";

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface CarouselProduct {
  id?: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice?: number | null;
  description?: string | null;
  shortDescription?: string | null;
  thumbnailUrl?: string | null;
  images: string;
  discountType?: DiscountType | null;
  discountValue?: number | null;
  discountStartDate?: Date | null;
  discountEndDate?: Date | null;
  category?: { name: string; slug: string } | null;
  brand?: { name: string } | null;
  isFeatured?: boolean;
  variants?: { id: string; name: string; price: number; compareAtPrice?: number | null; stockQuantity: number }[];
}

interface ProductCarouselProps {
  products: CarouselProduct[];
  storeSlug: string;
  /** Visual style for the product cards */
  cardStyle?: ProductCardStyle;
  /** Number of products visible at once on desktop (2-6) */
  slidesPerView?: number;
  /** Auto-play interval in ms (0 = disabled) */
  autoPlayMs?: number;
  /** Show dot indicators */
  showDots?: boolean;
  /** Additional class name for the wrapper */
  className?: string;
}

// ─── Component ─────────────────────────────────────────────────────────────────

/**
 * Product carousel/slider section.
 * Uses shadcn/ui Carousel (Embla under the hood).
 * Responsive: 1 → 2 → 3 → slidesPerView items.
 */
export function ProductCarousel({
  products,
  storeSlug,
  cardStyle = "standard",
  slidesPerView = 4,
  autoPlayMs = 0,
  showDots = true,
  className,
}: ProductCarouselProps) {
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);
  const [count, setCount] = useState(0);

  // Track slide position for dot indicators
  useEffect(() => {
    if (!api) return;
    setCount(api.scrollSnapList().length);
    setCurrent(api.selectedScrollSnap());
    api.on("select", () => setCurrent(api.selectedScrollSnap()));
  }, [api]);

  // Auto-play
  useEffect(() => {
    if (!api || !autoPlayMs || autoPlayMs <= 0) return;
    const timer = setInterval(() => {
      if (api.canScrollNext()) {
        api.scrollNext();
      } else {
        api.scrollTo(0);
      }
    }, autoPlayMs);
    return () => clearInterval(timer);
  }, [api, autoPlayMs]);

  const scrollTo = useCallback(
    (index: number) => api?.scrollTo(index),
    [api]
  );

  if (products.length === 0) return null;

  // Basis classes for responsive slides per view
  const basisCls = {
    2: "basis-full sm:basis-1/2",
    3: "basis-full sm:basis-1/2 lg:basis-1/3",
    4: "basis-full sm:basis-1/2 md:basis-1/3 lg:basis-1/4",
    5: "basis-full sm:basis-1/2 md:basis-1/3 lg:basis-1/5",
    6: "basis-full sm:basis-1/2 md:basis-1/3 lg:basis-1/4 xl:basis-1/6",
  }[Math.min(Math.max(slidesPerView, 2), 6) as 2 | 3 | 4 | 5 | 6];

  return (
    <div className={cn("relative", className)}>
      <Carousel
        setApi={setApi}
        opts={{
          align: "start",
          loop: products.length > slidesPerView,
        }}
        className="w-full"
      >
        <CarouselContent className="-ml-4">
          {products.map((product) => (
            <CarouselItem key={product.slug} className={cn("pl-4", basisCls)}>
              <ProductCard
                product={product}
                storeSlug={storeSlug}
                cardStyle={cardStyle}
              />
            </CarouselItem>
          ))}
        </CarouselContent>

        {/* Prev / Next buttons — hidden on mobile, shown on md+ */}
        <CarouselPrevious className="hidden md:flex -left-4 lg:-left-5" />
        <CarouselNext className="hidden md:flex -right-4 lg:-right-5" />
      </Carousel>

      {/* Dot indicators */}
      {showDots && count > 1 && (
        <div className="flex items-center justify-center gap-1.5 mt-4" role="tablist" aria-label="Carousel navigation">
          {Array.from({ length: count }).map((_, i) => (
            <button
              key={i}
              onClick={() => scrollTo(i)}
              role="tab"
              aria-selected={i === current}
              aria-label={`Go to slide ${i + 1}`}
              className={cn(
                "h-2 rounded-full transition-all duration-300",
                i === current ? "w-6 bg-primary" : "w-2 bg-muted-foreground/30 hover:bg-muted-foreground/50"
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}
