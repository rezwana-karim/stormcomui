"use client";

import * as React from "react";
import Image from "next/image";

import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from "@/components/ui/carousel";

/**
 * Product image type
 */
export interface ProductImage {
  id: string;
  url: string;
  alt: string;
  width?: number;
  height?: number;
}

/**
 * ProductGallery component props
 */
interface ProductGalleryProps {
  /** Array of product images */
  images: ProductImage[];
  /** Product name for alt text fallback */
  productName?: string;
  /** Additional CSS classes */
  className?: string;
  /** Show thumbnail navigation */
  showThumbnails?: boolean;
  /** Aspect ratio for images */
  aspectRatio?: "square" | "portrait" | "landscape";
  /** Enable zoom on hover */
  enableZoom?: boolean;
}

/**
 * ProductGallery - E-commerce product image carousel
 * 
 * Features:
 * - Responsive image carousel with smooth transitions
 * - Thumbnail navigation (optional)
 * - Keyboard navigation support
 * - Touch/swipe support on mobile
 * - Image zoom on hover (optional)
 * - Accessible with proper ARIA labels
 * 
 * @example
 * <ProductGallery
 *   images={[
 *     { id: "1", url: "/product-1.jpg", alt: "Product front view" },
 *     { id: "2", url: "/product-2.jpg", alt: "Product side view" },
 *   ]}
 *   productName="Nike Air Max"
 *   showThumbnails
 * />
 */
export function ProductGallery({
  images,
  productName = "Product",
  className,
  showThumbnails = true,
  aspectRatio = "square",
  enableZoom = true,
}: ProductGalleryProps) {
  const [api, setApi] = React.useState<CarouselApi>();
  const [current, setCurrent] = React.useState(0);
  const [isZoomed, setIsZoomed] = React.useState(false);
  const [zoomPosition, setZoomPosition] = React.useState({ x: 50, y: 50 });

  // Track current slide
  React.useEffect(() => {
    if (!api) return;

    setCurrent(api.selectedScrollSnap());

    api.on("select", () => {
      setCurrent(api.selectedScrollSnap());
    });
  }, [api]);

  // Handle thumbnail click
  const handleThumbnailClick = React.useCallback(
    (index: number) => {
      api?.scrollTo(index);
    },
    [api]
  );

  // Handle zoom
  const handleMouseMove = React.useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!enableZoom) return;

      const rect = e.currentTarget.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      setZoomPosition({ x, y });
    },
    [enableZoom]
  );

  // Aspect ratio classes
  const aspectRatioClass = {
    square: "aspect-square",
    portrait: "aspect-[3/4]",
    landscape: "aspect-video",
  }[aspectRatio];

  // Handle empty state
  if (!images || images.length === 0) {
    return (
      <Card className={cn("overflow-hidden", className)}>
        <CardContent
          className={cn(
            "flex items-center justify-center bg-muted p-6",
            aspectRatioClass
          )}
        >
          <span className="text-muted-foreground">No images available</span>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={cn("space-y-4", className)}>
      {/* Main Carousel */}
      <Carousel
        setApi={setApi}
        className="w-full"
        opts={{
          loop: images.length > 1,
        }}
      >
        <CarouselContent>
          {images.map((image, index) => (
            <CarouselItem key={image.id}>
              <Card className="overflow-hidden border-0 shadow-none">
                <CardContent className="p-0">
                  <div
                    className={cn(
                      "relative overflow-hidden bg-muted",
                      aspectRatioClass,
                      enableZoom && "cursor-zoom-in"
                    )}
                    onMouseEnter={() => enableZoom && setIsZoomed(true)}
                    onMouseLeave={() => enableZoom && setIsZoomed(false)}
                    onMouseMove={handleMouseMove}
                  >
                    <Image
                      src={image.url}
                      alt={image.alt || `${productName} - Image ${index + 1}`}
                      fill
                      className={cn(
                        "object-cover transition-transform duration-300",
                        isZoomed && current === index && "scale-150"
                      )}
                      style={
                        isZoomed && current === index
                          ? {
                              transformOrigin: `${zoomPosition.x}% ${zoomPosition.y}%`,
                            }
                          : undefined
                      }
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      priority={index === 0}
                    />
                  </div>
                </CardContent>
              </Card>
            </CarouselItem>
          ))}
        </CarouselContent>

        {/* Navigation arrows - only show if multiple images */}
        {images.length > 1 && (
          <>
            <CarouselPrevious className="left-2" />
            <CarouselNext className="right-2" />
          </>
        )}
      </Carousel>

      {/* Thumbnails */}
      {showThumbnails && images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-2">
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => handleThumbnailClick(index)}
              className={cn(
                "relative h-16 w-16 shrink-0 overflow-hidden rounded-md border-2 transition-colors",
                current === index
                  ? "border-primary"
                  : "border-transparent hover:border-muted-foreground/50"
              )}
              aria-label={`View ${image.alt || `image ${index + 1}`}`}
              aria-current={current === index}
            >
              <Image
                src={image.url}
                alt={image.alt || `${productName} thumbnail ${index + 1}`}
                fill
                className="object-cover"
                sizes="64px"
              />
            </button>
          ))}
        </div>
      )}

      {/* Slide indicators */}
      {images.length > 1 && (
        <div className="flex justify-center gap-1.5">
          {images.map((_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => handleThumbnailClick(index)}
              className={cn(
                "h-1.5 w-1.5 rounded-full transition-colors",
                current === index ? "bg-primary" : "bg-muted-foreground/30"
              )}
              aria-label={`Go to slide ${index + 1}`}
              aria-current={current === index}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default ProductGallery;
