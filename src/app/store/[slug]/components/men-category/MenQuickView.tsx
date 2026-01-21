"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PriceDisplay } from "../price-display";

interface Product {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice?: number | null;
  shortDescription?: string | null;
  description?: string | null;
  thumbnailUrl?: string | null;
  images: string;
  category?: {
    name: string;
    slug: string;
  } | null;
  isFeatured?: boolean;
}

interface MenQuickViewProps {
  product: Product | null;
  storeSlug: string;
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Quick View Modal Component
 * Features: image gallery, product details, size/color selectors, add to cart
 */
export function MenQuickView({ product, storeSlug, isOpen, onClose }: MenQuickViewProps) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);

  const images = product
    ? (() => {
        try {
          const parsed = JSON.parse(product.images);
          return Array.isArray(parsed) ? parsed : [];
        } catch {
          return [];
        }
      })()
    : [];

  const imageUrl = product?.thumbnailUrl || images[0] || null;
  const allImages = imageUrl ? [imageUrl, ...images.slice(1)] : images;

  // Reset state when modal closes
  useEffect(() => {
    if (!isOpen) {
      // Use timeout to reset state after modal animation completes
      const timer = setTimeout(() => {
        setCurrentImageIndex(0);
        setSelectedSize(null);
        setSelectedColor(null);
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const handlePrevImage = () => {
    setCurrentImageIndex((prev) => (prev > 0 ? prev - 1 : allImages.length - 1));
  };

  const handleNextImage = () => {
    setCurrentImageIndex((prev) => (prev < allImages.length - 1 ? prev + 1 : 0));
  };

  if (!product) return null;

  const isOnSale = product.compareAtPrice && product.compareAtPrice > product.price;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-0">
        <div className="grid md:grid-cols-2 gap-0">
          {/* Image Gallery */}
          <div className="relative bg-muted">
            {allImages.length > 0 ? (
              <>
                <div className="relative aspect-square">
                  <Image
                    src={allImages[currentImageIndex]}
                    alt={product.name}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                  
                  {/* Badges */}
                  <div className="absolute top-4 left-4 flex flex-col gap-2 z-10">
                    {isOnSale && (
                      <Badge variant="destructive" className="shadow-md">
                        Sale
                      </Badge>
                    )}
                    {product.isFeatured && (
                      <Badge className="bg-blue-600 hover:bg-blue-700 shadow-md">
                        Featured
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Image Navigation */}
                {allImages.length > 1 && (
                  <>
                    <Button
                      variant="secondary"
                      size="icon"
                      className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full shadow-lg"
                      onClick={handlePrevImage}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="secondary"
                      size="icon"
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full shadow-lg"
                      onClick={handleNextImage}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>

                    {/* Image Dots */}
                    <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2">
                      {allImages.map((_, index) => (
                        <button
                          key={index}
                          onClick={() => setCurrentImageIndex(index)}
                          className={cn(
                            "w-2 h-2 rounded-full transition-all",
                            index === currentImageIndex
                              ? "bg-white w-6"
                              : "bg-white/50 hover:bg-white/75"
                          )}
                          aria-label={`View image ${index + 1}`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </>
            ) : (
              <div className="aspect-square flex items-center justify-center">
                <span className="text-8xl opacity-30">👔</span>
              </div>
            )}
          </div>

          {/* Product Details */}
          <div className="p-6 space-y-6">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold pr-8">
                {product.name}
              </DialogTitle>
              {product.category && (
                <p className="text-sm text-muted-foreground uppercase tracking-wide">
                  {product.category.name}
                </p>
              )}
            </DialogHeader>

            {/* Price */}
            <PriceDisplay
              price={product.price}
              compareAtPrice={product.compareAtPrice}
              size="lg"
            />

            {/* Description */}
            {(product.shortDescription || product.description) && (
              <div className="prose prose-sm max-w-none">
                <p className="text-muted-foreground">
                  {product.shortDescription || product.description}
                </p>
              </div>
            )}

            {/* Size Selector (Mock) */}
            <div className="space-y-3">
              <label className="text-sm font-medium">Size</label>
              <div className="flex flex-wrap gap-2">
                {["XS", "S", "M", "L", "XL", "XXL"].map((size) => (
                  <button
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    className={cn(
                      "px-4 py-2 text-sm font-medium rounded-md border-2 transition-all",
                      selectedSize === size
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border hover:border-primary"
                    )}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* Color Selector (Mock) */}
            <div className="space-y-3">
              <label className="text-sm font-medium">Color</label>
              <div className="flex flex-wrap gap-3">
                {[
                  { name: "Black", hex: "#000000" },
                  { name: "Navy", hex: "#001f3f" },
                  { name: "Gray", hex: "#808080" },
                ].map((color) => (
                  <button
                    key={color.name}
                    onClick={() => setSelectedColor(color.name)}
                    className={cn(
                      "relative w-10 h-10 rounded-full border-2 transition-all",
                      selectedColor === color.name
                        ? "border-primary ring-2 ring-primary ring-offset-2"
                        : "border-gray-300 hover:border-primary"
                    )}
                    style={{ backgroundColor: color.hex }}
                    aria-label={color.name}
                    title={color.name}
                  />
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-3 pt-4">
              <Button size="lg" className="w-full" disabled>
                Add to Cart
              </Button>
              <Link href={`/store/${storeSlug}/products/${product.slug}`} className="block">
                <Button variant="outline" size="lg" className="w-full">
                  View Full Details
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
