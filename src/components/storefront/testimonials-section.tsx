"use client";

/**
 * Testimonials Section Component
 * 
 * Customer testimonials display with carousel or grid layout.
 * Features star ratings, avatars, and smooth animations.
 */

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { TestimonialsSection as TestimonialsConfig, Testimonial } from "@/lib/storefront/types";
import { Star, ChevronLeft, ChevronRight, Quote } from "lucide-react";

interface TestimonialsSectionProps {
  config: TestimonialsConfig;
}

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={cn(
            "h-4 w-4",
            star <= rating 
              ? "fill-amber-400 text-amber-400" 
              : "fill-muted text-muted"
          )}
        />
      ))}
    </div>
  );
}

function TestimonialCard({ testimonial, className }: { testimonial: Testimonial; className?: string }) {
  return (
    <Card className={cn("h-full", className)}>
      <CardContent className="p-6 h-full flex flex-col">
        {/* Quote Icon */}
        <div className="mb-4">
          <Quote className="h-8 w-8 text-primary/20" />
        </div>

        {/* Content */}
        <p className="text-muted-foreground leading-relaxed flex-1 mb-6">
          &ldquo;{testimonial.content}&rdquo;
        </p>

        {/* Rating */}
        <div className="mb-4">
          <StarRating rating={testimonial.rating} />
        </div>

        {/* Author */}
        <div className="flex items-center gap-3">
          {testimonial.avatar ? (
            <div className="relative h-12 w-12 rounded-full overflow-hidden bg-muted">
              <Image
                src={testimonial.avatar}
                alt={testimonial.name}
                fill
                className="object-cover"
                unoptimized
              />
            </div>
          ) : (
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="text-lg font-semibold text-primary">
                {testimonial.name.charAt(0).toUpperCase()}
              </span>
            </div>
          )}
          <div>
            <p className="font-semibold">{testimonial.name}</p>
            {(testimonial.role || testimonial.company) && (
              <p className="text-sm text-muted-foreground">
                {testimonial.role}
                {testimonial.role && testimonial.company && " at "}
                {testimonial.company}
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function TestimonialsSection({ config }: TestimonialsSectionProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(config.autoplay ?? true);

  const testimonials = config.testimonials || [];

  const nextSlide = useCallback(() => {
    if (testimonials.length === 0) return;
    setCurrentIndex((prev) => (prev + 1) % testimonials.length);
  }, [testimonials.length]);

  const prevSlide = useCallback(() => {
    if (testimonials.length === 0) return;
    setCurrentIndex((prev) => (prev - 1 + testimonials.length) % testimonials.length);
  }, [testimonials.length]);

  // Autoplay functionality
  useEffect(() => {
    if (!isAutoPlaying || config.displayStyle !== "carousel" || testimonials.length <= 1) {
      return;
    }

    const interval = setInterval(nextSlide, 5000);
    return () => clearInterval(interval);
  }, [isAutoPlaying, config.displayStyle, testimonials.length, nextSlide]);

  if (!config.enabled || testimonials.length === 0) {
    return null;
  }

  return (
    <section data-section-id="testimonials" className="py-16 lg:py-24 bg-muted/30">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-12 space-y-2">
          <h2 className="text-3xl lg:text-4xl font-bold tracking-tight">
            {config.title}
          </h2>
          {config.subtitle && (
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              {config.subtitle}
            </p>
          )}
        </div>

        {/* Carousel Layout */}
        {config.displayStyle === "carousel" ? (
          <div className="relative max-w-4xl mx-auto">
            {/* Navigation Buttons */}
            {testimonials.length > 1 && (
              <>
                <Button
                  variant="outline"
                  size="icon"
                  className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 lg:-translate-x-12 z-10 rounded-full shadow-lg"
                  onClick={() => {
                    setIsAutoPlaying(false);
                    prevSlide();
                  }}
                  aria-label="Previous testimonial"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 lg:translate-x-12 z-10 rounded-full shadow-lg"
                  onClick={() => {
                    setIsAutoPlaying(false);
                    nextSlide();
                  }}
                  aria-label="Next testimonial"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </>
            )}

            {/* Carousel Content */}
            <div className="overflow-hidden">
              <div
                className="flex transition-transform duration-500 ease-out"
                style={{ transform: `translateX(-${currentIndex * 100}%)` }}
              >
                {testimonials.map((testimonial) => (
                  <div key={testimonial.id} className="w-full flex-shrink-0 px-4">
                    <TestimonialCard testimonial={testimonial} />
                  </div>
                ))}
              </div>
            </div>

            {/* Dots Indicator */}
            {testimonials.length > 1 && (
              <div className="flex justify-center gap-2 mt-6">
                {testimonials.map((_, index) => (
                  <button
                    key={index}
                    className={cn(
                      "w-2 h-2 rounded-full transition-all",
                      index === currentIndex 
                        ? "bg-primary w-6" 
                        : "bg-primary/30 hover:bg-primary/50"
                    )}
                    onClick={() => {
                      setIsAutoPlaying(false);
                      setCurrentIndex(index);
                    }}
                    aria-label={`Go to testimonial ${index + 1}`}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Grid Layout */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {testimonials.map((testimonial) => (
              <TestimonialCard key={testimonial.id} testimonial={testimonial} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
