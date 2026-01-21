"use client";

import Image from "next/image";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ArrowRight } from "lucide-react";

interface MenCategoryHeroProps {
  title?: string;
  subtitle?: string;
  imageUrl?: string;
  onShopNowClick?: () => void;
  className?: string;
}

/**
 * Men's Category Hero Banner Component
 * Full-width responsive hero with overlay gradient and CTA
 */
export function MenCategoryHero({
  title = "Men's Collection",
  subtitle = "Discover timeless style and modern sophistication",
  imageUrl = "/men-category/men-hero.jpg",
  onShopNowClick,
  className,
}: MenCategoryHeroProps) {
  const handleShopNow = () => {
    if (onShopNowClick) {
      onShopNowClick();
    } else {
      // Scroll to products section
      const productsSection = document.getElementById("products-section");
      if (productsSection) {
        productsSection.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };

  return (
    <section
      className={cn(
        "relative w-full h-[400px] md:h-[500px] lg:h-[600px] overflow-hidden rounded-lg",
        className
      )}
    >
      {/* Background Image */}
      <Image
        src={imageUrl}
        alt={title}
        fill
        priority
        className="object-cover"
        sizes="100vw"
        unoptimized
      />

      {/* Overlay Gradient for Text Readability */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/50 to-transparent" />

      {/* Content */}
      <div className="relative h-full flex items-center">
        <div className="container mx-auto px-4 md:px-6 lg:px-8">
          <div className="max-w-2xl animate-in fade-in slide-in-from-left-8 duration-700">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-4 leading-tight">
              {title}
            </h1>
            <p className="text-lg md:text-xl text-white/90 mb-8 max-w-xl">
              {subtitle}
            </p>
            <div className="flex flex-wrap gap-4">
              <Button
                size="lg"
                onClick={handleShopNow}
                className="bg-white text-black hover:bg-white/90 font-semibold group"
              >
                Shop Now
                <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="border-white text-white hover:bg-white/10"
                onClick={() => {
                  const filtersSection = document.getElementById("filters-section");
                  if (filtersSection) {
                    filtersSection.scrollIntoView({ behavior: "smooth" });
                  }
                }}
              >
                View Collections
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Fade Effect */}
      <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-background to-transparent" />
    </section>
  );
}
