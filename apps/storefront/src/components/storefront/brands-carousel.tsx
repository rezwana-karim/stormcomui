"use client";

/**
 * Brands Carousel Component
 * 
 * Display partner/brand logos in an animated carousel.
 * Supports grayscale effect and auto-scrolling.
 */

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { BrandsSection as BrandsConfig, BrandLogo } from "@/lib/storefront/types";

interface BrandsCarouselProps {
  config: BrandsConfig;
}

function BrandItem({ brand, grayscale }: { brand: BrandLogo; grayscale?: boolean }) {
  const content = (
    <div
      className={cn(
        "flex items-center justify-center p-6 lg:p-8 h-20 lg:h-24 transition-all duration-300",
        grayscale && "grayscale hover:grayscale-0 opacity-60 hover:opacity-100"
      )}
    >
      <Image
        src={brand.logoUrl}
        alt={brand.name}
        width={120}
        height={60}
        className="object-contain max-h-12 lg:max-h-16 w-auto"
        unoptimized
      />
    </div>
  );

  if (brand.websiteUrl) {
    return (
      <Link
        href={brand.websiteUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="block hover:scale-105 transition-transform"
        aria-label={`Visit ${brand.name} website`}
      >
        {content}
      </Link>
    );
  }

  return content;
}

export function BrandsCarousel({ config }: BrandsCarouselProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isPaused, setIsPaused] = useState(false);

  const brands = config.brands || [];

  // Auto-scroll animation
  useEffect(() => {
    if (!config.autoplay || brands.length <= 4 || isPaused) {
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    let animationId: number;
    let scrollPosition = 0;
    const scrollSpeed = 0.5;

    const animate = () => {
      scrollPosition += scrollSpeed;
      
      // Reset scroll when we've scrolled half the content (for seamless loop)
      const maxScroll = container.scrollWidth / 2;
      if (scrollPosition >= maxScroll) {
        scrollPosition = 0;
      }
      
      container.scrollLeft = scrollPosition;
      animationId = requestAnimationFrame(animate);
    };

    animationId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [config.autoplay, brands.length, isPaused]);

  if (!config.enabled || brands.length === 0) {
    return null;
  }

  // For seamless scrolling, duplicate the brands
  const displayBrands = config.autoplay && brands.length > 4 
    ? [...brands, ...brands] 
    : brands;

  return (
    <section data-section-id="brands" className="py-12 lg:py-16 border-y bg-background">
      <div className="container mx-auto px-4">
        {/* Header */}
        {(config.title || config.subtitle) && (
          <div className="text-center mb-8 space-y-2">
            {config.title && (
              <h2 className="text-xl lg:text-2xl font-semibold text-muted-foreground">
                {config.title}
              </h2>
            )}
            {config.subtitle && (
              <p className="text-sm text-muted-foreground">
                {config.subtitle}
              </p>
            )}
          </div>
        )}

        {/* Brands Grid/Carousel */}
        {config.autoplay && brands.length > 4 ? (
          // Animated carousel for many brands
          <div 
            className="relative overflow-hidden"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
          >
            <div
              ref={containerRef}
              className="flex items-center gap-8 lg:gap-12 overflow-x-hidden"
              style={{ scrollBehavior: "auto" }}
            >
              {displayBrands.map((brand, index) => (
                <div key={`${brand.id}-${index}`} className="flex-shrink-0">
                  <BrandItem brand={brand} grayscale={config.grayscale} />
                </div>
              ))}
            </div>
            {/* Gradient fade edges */}
            <div className="absolute left-0 top-0 bottom-0 w-16 bg-gradient-to-r from-background to-transparent pointer-events-none" />
            <div className="absolute right-0 top-0 bottom-0 w-16 bg-gradient-to-l from-background to-transparent pointer-events-none" />
          </div>
        ) : (
          // Static grid for few brands
          <div className="flex flex-wrap items-center justify-center gap-8 lg:gap-12">
            {brands.map((brand) => (
              <BrandItem key={brand.id} brand={brand} grayscale={config.grayscale} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
