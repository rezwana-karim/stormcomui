/**
 * Hero Section Component
 * 
 * Dynamic hero section for storefronts with customizable styles,
 * backgrounds, and call-to-action buttons.
 */

import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { HeroSection as HeroSectionConfig } from "@/lib/storefront/types";
import { ShoppingBag, ArrowRight } from "lucide-react";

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
 * Get gradient classes based on config
 */
function getGradientClasses(gradient?: string): string {
  if (!gradient) {
    return 'bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900';
  }
  // Support Tailwind gradient class names
  if (gradient.startsWith('from-')) {
    return `bg-gradient-to-br ${gradient}`;
  }
  // Fallback to default
  return 'bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900';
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
 * Dynamic hero section component
 */
export function HeroSection({ config, storeName, storeSlug }: HeroSectionProps) {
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
      {/* Background Image */}
      {isImageStyle && (
        <>
          <Image
            src={config.backgroundImage!}
            alt=""
            fill
            className="object-cover"
            priority
            unoptimized
          />
          {/* Overlay */}
          <div 
            className="absolute inset-0 bg-black"
            style={{ opacity: (config.overlayOpacity || 40) / 100 }}
          />
        </>
      )}

      {/* Grid pattern overlay for gradient style */}
      {!isImageStyle && (
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTTAgMTBMMTAgMEwwIDBMMCAxMCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJyZ2JhKDE1LDIzLDQyLDAuMDQpIiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjZ3JpZCkiLz48L3N2Zz4=')] opacity-50" />
      )}

      {/* Content */}
      <div className={cn(
        "relative container mx-auto px-4 py-20 sm:py-28 lg:py-32 flex flex-col justify-center",
        minHeightClass,
        alignmentClasses
      )}>
        <div className={cn(
          "max-w-3xl space-y-8",
          config.alignment === 'center' && 'mx-auto'
        )}>
          {/* Welcome Badge */}
          {config.style !== 'minimal' && (
            <Badge variant="secondary" className="text-sm">
              Welcome to {storeName}
            </Badge>
          )}
          
          {/* Title */}
          <h1 className={cn(
            "text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight",
            isImageStyle && "text-white"
          )}>
            {config.title || `Discover Amazing Products`}
          </h1>
          
          {/* Subtitle */}
          {config.subtitle && (
            <p className={cn(
              "text-lg sm:text-xl max-w-2xl",
              isImageStyle ? "text-white/90" : "text-muted-foreground",
              config.alignment === 'center' && 'mx-auto'
            )}>
              {config.subtitle}
            </p>
          )}
          
          {/* CTA Buttons */}
          {(config.primaryCTA || config.secondaryCTA) && (
            <div className={cn(
              "flex flex-col sm:flex-row gap-4",
              config.alignment === 'center' && 'justify-center',
              config.alignment === 'right' && 'justify-end'
            )}>
              {config.primaryCTA && (
                <Button asChild size="lg" className="text-base">
                  <Link href={resolveCTALink(config.primaryCTA.link, storeSlug)}>
                    <ShoppingBag className="mr-2 h-5 w-5" />
                    {config.primaryCTA.text}
                  </Link>
                </Button>
              )}
              {config.secondaryCTA && (
                <Button 
                  asChild 
                  size="lg" 
                  variant={isImageStyle ? "secondary" : "outline"} 
                  className="text-base"
                >
                  <Link href={resolveCTALink(config.secondaryCTA.link, storeSlug)}>
                    {config.secondaryCTA.text}
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Link>
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
