"use client";

/**
 * Enhanced Hero Section Component
 * 
 * Dynamic hero section for storefronts with customizable styles,
 * backgrounds, smooth animations, and call-to-action buttons.
 */

import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { HeroSection as HeroSectionConfig } from "@/lib/storefront/types";
import { GRID_PATTERN_SVG } from "@/lib/storefront/defaults";
import { ShoppingBag, ArrowRight, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

interface HeroSectionProps {
  config: HeroSectionConfig;
  storeName: string;
  storeSlug: string;
}

/**
 * Get the min-height class based on configuration
 */
function getMinHeightClass(minHeight: HeroSectionConfig['minHeight']): string {
  const heights: Record<HeroSectionConfig['minHeight'], string> = {
    sm: 'min-h-[300px]',
    md: 'min-h-[400px]',
    lg: 'min-h-[500px]',
    xl: 'min-h-[600px]',
  };
  return heights[minHeight] || heights.lg;
}

/**
 * Get alignment classes
 */
function getAlignmentClasses(alignment: HeroSectionConfig['alignment']): string {
  const alignments: Record<HeroSectionConfig['alignment'], string> = {
    left: 'items-start text-left',
    center: 'items-center text-center',
    right: 'items-end text-right',
  };
  return alignments[alignment] || alignments.center;
}

/**
 * Get gradient classes based on config with enhanced modern gradients
 */
function getGradientClasses(gradient?: string): string {
  if (!gradient) {
    return 'bg-linear-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900';
  }
  // Support Tailwind gradient class names
  if (gradient.startsWith('from-')) {
    return `bg-linear-to-br ${gradient}`;
  }
  // Fallback to default
  return 'bg-linear-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900';
}

/**
 * Resolve CTA link to full store path
 */
function resolveCTALink(link: string, storeSlug: string): string {
  // If link starts with /, prepend store path
  if (link.startsWith('/')) {
    return `/store/${storeSlug}${link}`;
  }
  // If already a full URL or has store path, return as-is
  return link;
}

/**
 * Enhanced Dynamic Hero Section Component with Animations
 */
export function HeroSection({ config, storeName, storeSlug }: HeroSectionProps) {
  const [mounted, setMounted] = useState(false);
  
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!config.enabled) {
    return null;
  }

  const minHeightClass = getMinHeightClass(config.minHeight);
  const alignmentClasses = getAlignmentClasses(config.alignment);
  
  // Determine background style based on hero style
  const isImageStyle = config.style === 'image' && config.backgroundImage;
  const gradientClasses = !isImageStyle ? getGradientClasses(config.backgroundGradient) : '';

  return (
    <section 
      className={cn(
        "relative overflow-hidden",
        minHeightClass,
        !isImageStyle && gradientClasses
      )}
    >
      {/* Background Image with Ken Burns Effect */}
      {isImageStyle && (
        <>
          <div className="absolute inset-0">
            <Image
              src={config.backgroundImage!}
              alt=""
              fill
              className="object-cover animate-[ken-burns_20s_ease-in-out_infinite]"
              priority
              unoptimized
            />
          </div>
          {/* Enhanced Overlay with Gradient */}
          <div 
            className="absolute inset-0 bg-linear-to-t from-black via-black/60 to-transparent"
            style={{ opacity: (config.overlayOpacity || 40) / 100 }}
          />
        </>
      )}

      {/* Animated Grid Pattern Overlay */}
      {!isImageStyle && (
        <>
          <div 
            className="absolute inset-0 opacity-40" 
            style={{ backgroundImage: `url('${GRID_PATTERN_SVG}')` }}
          />
          {/* Floating Gradient Orbs */}
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-[float_15s_ease-in-out_infinite]" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-secondary/10 rounded-full blur-3xl animate-[float_20s_ease-in-out_infinite_reverse]" />
        </>
      )}

      {/* Content with Staggered Animations */}
      <div className={cn(
        "relative container mx-auto px-4 py-20 sm:py-28 lg:py-32 flex flex-col justify-center",
        minHeightClass,
        alignmentClasses
      )}>
        <div className={cn(
          "max-w-3xl space-y-6 lg:space-y-8",
          config.alignment === 'center' && 'mx-auto'
        )}>
          {/* Welcome Badge with Slide-in Animation */}
          {config.style !== 'minimal' && (
            <div 
              className={cn(
                "transition-all duration-700",
                mounted ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-4"
              )}
            >
              <Badge 
                variant="secondary" 
                className="text-sm font-semibold shadow-lg backdrop-blur-sm"
              >
                <Sparkles className="w-3 h-3 mr-1.5" />
                Welcome to {storeName}
              </Badge>
            </div>
          )}
          
          {/* Title with Fade-in Animation */}
          <h1 
            className={cn(
              "text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold tracking-tight leading-tight transition-all duration-700 delay-150",
              isImageStyle ? "text-white drop-shadow-2xl" : "bg-clip-text text-transparent bg-linear-to-r from-foreground via-foreground/90 to-foreground/70",
              mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
            )}
          >
            {config.title || `Discover Amazing Products`}
          </h1>
          
          {/* Subtitle with Fade-in Animation */}
          {config.subtitle && (
            <p 
              className={cn(
                "text-lg sm:text-xl lg:text-2xl max-w-2xl transition-all duration-700 delay-300",
                isImageStyle ? "text-white/90 drop-shadow-lg" : "text-muted-foreground",
                config.alignment === 'center' && 'mx-auto',
                mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
              )}
            >
              {config.subtitle}
            </p>
          )}
          
          {/* CTA Buttons with Slide-up Animation */}
          {(config.primaryCTA || config.secondaryCTA) && (
            <div 
              className={cn(
                "flex flex-col sm:flex-row gap-4 pt-2 transition-all duration-700 delay-[450ms]",
                config.alignment === 'center' && 'justify-center',
                config.alignment === 'right' && 'justify-end',
                mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
              )}
            >
              {config.primaryCTA && (
                <Button 
                  asChild 
                  size="lg" 
                  className="text-base font-semibold shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105 group"
                >
                  <Link href={resolveCTALink(config.primaryCTA.link, storeSlug)}>
                    <ShoppingBag className="mr-2 h-5 w-5 transition-transform group-hover:rotate-12" />
                    {config.primaryCTA.text}
                  </Link>
                </Button>
              )}
              {config.secondaryCTA && (
                <Button 
                  asChild 
                  size="lg" 
                  variant={isImageStyle ? "secondary" : "outline"} 
                  className="text-base font-semibold transition-all duration-300 hover:scale-105 group"
                >
                  <Link href={resolveCTALink(config.secondaryCTA.link, storeSlug)}>
                    {config.secondaryCTA.text}
                    <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
                  </Link>
                </Button>
              )}
            </div>
          )}
          
          {/* Trust Indicators (Optional) */}
          {config.style !== 'minimal' && (
            <div 
              className={cn(
                "flex flex-wrap items-center gap-6 pt-6 text-sm transition-all duration-700 delay-[600ms]",
                isImageStyle ? "text-white/80" : "text-muted-foreground",
                mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
              )}
            >
              <div className="flex items-center gap-2">
                <div className="flex -space-x-2">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="w-8 h-8 rounded-full bg-primary/20 border-2 border-background flex items-center justify-center text-xs font-bold">
                      {String.fromCharCode(64 + i)}
                    </div>
                  ))}
                </div>
                <span className="font-medium">1,000+ Happy Customers</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add custom keyframes to globals.css if not already present */}
      <style jsx>{`
        @keyframes ken-burns {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.1); }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0) translateX(0); }
          50% { transform: translateY(-20px) translateX(20px); }
        }
      `}</style>
    </section>
  );
}
