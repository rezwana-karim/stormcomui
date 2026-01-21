"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { MenProductCard } from "./MenProductCard";

interface Product {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice?: number | null;
  thumbnailUrl?: string | null;
  images: string;
  category?: {
    name: string;
    slug: string;
  } | null;
  isFeatured?: boolean;
}

interface MenFeaturedProductsProps {
  products: Product[];
  storeSlug: string;
  title?: string;
  onQuickView?: (productId: string) => void;
  className?: string;
}

/**
 * Featured Products Carousel Component
 * Features: horizontal scrollable cards, navigation arrows, touch-friendly
 */
export function MenFeaturedProducts({
  products,
  storeSlug,
  title = "Featured Products",
  onQuickView,
  className,
}: MenFeaturedProductsProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: "left" | "right") => {
    if (scrollContainerRef.current) {
      const scrollAmount = 400;
      const newScrollLeft =
        scrollContainerRef.current.scrollLeft +
        (direction === "left" ? -scrollAmount : scrollAmount);
      
      scrollContainerRef.current.scrollTo({
        left: newScrollLeft,
        behavior: "smooth",
      });
    }
  };

  if (products.length === 0) {
    return null;
  }

  return (
    <section className={cn("space-y-6", className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl md:text-3xl font-bold">{title}</h2>
        
        {/* Navigation Arrows - Desktop */}
        <div className="hidden md:flex gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => scroll("left")}
            aria-label="Scroll left"
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => scroll("right")}
            aria-label="Scroll right"
          >
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Scrollable Container */}
      <div className="relative">
        <div
          ref={scrollContainerRef}
          className="flex gap-6 overflow-x-auto scrollbar-hide scroll-smooth pb-4 -mx-4 px-4 md:mx-0 md:px-0"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {products.map((product) => (
            <div
              key={product.id}
              className="flex-none w-[280px] sm:w-[300px]"
            >
              <MenProductCard
                product={product}
                storeSlug={storeSlug}
                onQuickView={onQuickView}
              />
            </div>
          ))}
        </div>

        {/* Gradient Overlays for Visual Cue */}
        <div className="hidden md:block absolute left-0 top-0 bottom-4 w-12 bg-gradient-to-r from-background to-transparent pointer-events-none" />
        <div className="hidden md:block absolute right-0 top-0 bottom-4 w-12 bg-gradient-to-l from-background to-transparent pointer-events-none" />
      </div>

      {/* Mobile Navigation Hint */}
      <p className="md:hidden text-center text-sm text-muted-foreground">
        Swipe to see more →
      </p>

      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </section>
  );
}
