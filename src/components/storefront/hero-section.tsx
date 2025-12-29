"use client";

/**
 * Enhanced Hero Section Component
 * 
 * Dynamic hero section for storefronts with customizable styles,
 * backgrounds, smooth animations, and call-to-action buttons.
 * 
 * Features:
 * - Multiple layouts: default, split-left, split-right
 * - Background types: gradient, image, video, minimal
 * - Parallax scrolling effect
 * - Animated typing text effect
 */

import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { HeroSection as HeroSectionConfig } from "@/lib/storefront/types";
import { GRID_PATTERN_SVG } from "@/lib/storefront/defaults";
import { ShoppingBag, ArrowRight, Sparkles, Play } from "lucide-react";
import { useEffect, useState, useRef } from "react";
import { useTranslations } from "next-intl";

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
 * Extract video embed URL from YouTube/Vimeo
 */
function getVideoEmbedUrl(url: string): string | null {
  // YouTube
  const youtubeMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([^&?\s]+)/);
  if (youtubeMatch) {
    return `https://www.youtube.com/embed/${youtubeMatch[1]}?autoplay=1&mute=1&loop=1&controls=0&showinfo=0&playlist=${youtubeMatch[1]}`;
  }
  
  // Vimeo
  const vimeoMatch = url.match(/(?:vimeo\.com\/)(\d+)/);
  if (vimeoMatch) {
    return `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1&muted=1&loop=1&background=1`;
  }
  
  return null;
}

/**
 * Typing Animation Hook
 */
function useTypingEffect(texts: string[], enabled: boolean, typingSpeed = 100, deleteSpeed = 50, pauseDuration = 2000) {
  const [displayText, setDisplayText] = useState(() => {
    // Initialize with first text if not enabled
    if (!enabled || texts.length === 0) return texts[0] || "";
    return "";
  });
  const [textIndex, setTextIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!enabled || texts.length === 0) {
      return;
    }

    const currentText = texts[textIndex];
    
    const timeout = setTimeout(() => {
      if (!isDeleting) {
        if (displayText.length < currentText.length) {
          setDisplayText(currentText.slice(0, displayText.length + 1));
        } else {
          // Pause before deleting
          setTimeout(() => setIsDeleting(true), pauseDuration);
        }
      } else {
        if (displayText.length > 0) {
          setDisplayText(currentText.slice(0, displayText.length - 1));
        } else {
          setIsDeleting(false);
          setTextIndex((prev) => (prev + 1) % texts.length);
        }
      }
    }, isDeleting ? deleteSpeed : typingSpeed);

    return () => clearTimeout(timeout);
  }, [displayText, textIndex, isDeleting, texts, enabled, typingSpeed, deleteSpeed, pauseDuration]);

  return enabled ? displayText : (texts[0] || "");
}

/**
 * Enhanced Dynamic Hero Section Component with Animations
 */
export function HeroSection({ config, storeName, storeSlug }: HeroSectionProps) {
  const [mounted, setMounted] = useState(false);
  const [parallaxOffset, setParallaxOffset] = useState(0);
  const heroRef = useRef<HTMLElement>(null);
  const t = useTranslations("store");
  
  // Typing effect for dynamic text
  const typingTexts = config.typingTexts?.length ? config.typingTexts : [config.title || "Discover Amazing Products"];
  const typedText = useTypingEffect(typingTexts, config.enableTypingEffect ?? false);
  
  // Mount effect for animations - defer the mount update to avoid synchronous setState in effect bodies
  useEffect(() => {
    const id = setTimeout(() => setMounted(true), 0);
    return () => clearTimeout(id);
  }, []);

  // Parallax scroll effect
  useEffect(() => {
    if (!config.enableParallax || !mounted) return;

    const handleScroll = () => {
      if (heroRef.current) {
        const scrolled = window.scrollY;
        const rate = scrolled * 0.3;
        setParallaxOffset(Math.min(rate, 150));
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [config.enableParallax, mounted]);

  if (!config.enabled) {
    return null;
  }

  const minHeightClass = getMinHeightClass(config.minHeight);
  const alignmentClasses = getAlignmentClasses(config.alignment);
  const layout = config.layout || 'default';
  const isSplitLayout = layout === 'split-left' || layout === 'split-right';
  
  // Determine background style based on hero style
  const isImageStyle = config.style === 'image' && config.backgroundImage;
  const isVideoStyle = config.style === 'video' && config.videoUrl;
  const gradientClasses = !isImageStyle && !isVideoStyle ? getGradientClasses(config.backgroundGradient) : '';
  
  const videoEmbedUrl = isVideoStyle ? getVideoEmbedUrl(config.videoUrl!) : null;

  // Title to display (typed or static)
  // Check if the title matches default patterns that should be translated
  const getTranslatedTitle = (): string => {
    const rawTitle = config.title || "Welcome to {storeName}";
    
    // Check for "Welcome to {storeName}" pattern (exact match or containing storeName)
    if (rawTitle === "Welcome to {storeName}" || rawTitle === `Welcome to ${storeName}`) {
      return t("welcomeTo", { storeName });
    }
    
    // Check for "Discover Amazing Products" default
    if (rawTitle === "Discover Amazing Products") {
      return t("discoverProducts");
    }
    
    // Return original title if it's custom content
    return rawTitle;
  };
  
  const displayTitle = config.enableTypingEffect ? typedText : getTranslatedTitle();

  // Split hero layout
  if (isSplitLayout) {
    return (
      <section 
        ref={heroRef}
        className={cn(
          "relative overflow-hidden",
          minHeightClass,
          gradientClasses
        )}
      >
        {/* Grid Pattern */}
        <div 
          className="absolute inset-0 opacity-40" 
          style={{ backgroundImage: `url('${GRID_PATTERN_SVG}')` }}
        />
        
        <div className="container mx-auto px-4 relative">
          <div className={cn(
            "grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center",
            minHeightClass
          )}>
            {/* Content Side */}
            <div className={cn(
              "py-12 lg:py-20 space-y-6 lg:space-y-8",
              layout === 'split-right' && "lg:order-2"
            )}>
              {/* Welcome Badge */}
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
                    {t("welcomeTo", { storeName })}
                  </Badge>
                </div>
              )}
              
              {/* Title */}
              <h1 
                className={cn(
                  "text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-tight transition-all duration-700 delay-150",
                  "bg-clip-text text-transparent bg-linear-to-r from-foreground via-foreground/90 to-foreground/70",
                  mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
                )}
              >
                {displayTitle}
                {config.enableTypingEffect && (
                  <span className="animate-pulse">|</span>
                )}
              </h1>
              
              {/* Subtitle */}
              {config.subtitle && (
                <p 
                  className={cn(
                    "text-lg sm:text-xl lg:text-2xl max-w-xl transition-all duration-700 delay-300 text-muted-foreground",
                    mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
                  )}
                >
                  {config.subtitle}
                </p>
              )}
              
              {/* CTA Buttons */}
              {(config.primaryCTA || config.secondaryCTA) && (
                <div 
                  className={cn(
                    "flex flex-col sm:flex-row gap-4 pt-2 transition-all duration-700 delay-[450ms]",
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
                      variant="outline" 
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
            </div>
            
            {/* Image Side */}
            <div className={cn(
              "relative aspect-square lg:aspect-4/3 rounded-2xl overflow-hidden shadow-2xl",
              layout === 'split-right' && "lg:order-1",
              "transition-all duration-700 delay-300",
              mounted ? "opacity-100 scale-100" : "opacity-0 scale-95"
            )}>
              {config.splitImage ? (
                <Image
                  src={config.splitImage}
                  alt=""
                  fill
                  className="object-cover"
                  priority
                  unoptimized
                />
              ) : config.backgroundImage ? (
                <Image
                  src={config.backgroundImage}
                  alt=""
                  fill
                  className="object-cover"
                  priority
                  unoptimized
                />
              ) : (
                <div className="w-full h-full bg-linear-to-br from-primary/20 to-secondary/20 flex items-center justify-center">
                  <ShoppingBag className="w-24 h-24 text-primary/30" />
                </div>
              )}
            </div>
          </div>
        </div>
        
        <style jsx>{`
          @keyframes float {
            0%, 100% { transform: translateY(0) translateX(0); }
            50% { transform: translateY(-20px) translateX(20px); }
          }
        `}</style>
      </section>
    );
  }

  // Default/Video layout
  return (
    <section 
      ref={heroRef}
      className={cn(
        "relative overflow-hidden",
        minHeightClass,
        !isImageStyle && !isVideoStyle && gradientClasses
      )}
    >
      {/* Video Background */}
      {isVideoStyle && videoEmbedUrl && (
        <>
          <div className="absolute inset-0 overflow-hidden">
            <iframe
              src={videoEmbedUrl}
              className="absolute top-1/2 left-1/2 w-[200%] h-[200%] -translate-x-1/2 -translate-y-1/2"
              style={{ 
                transform: config.enableParallax 
                  ? `translate(-50%, calc(-50% + ${parallaxOffset}px))` 
                  : "translate(-50%, -50%)"
              }}
              allow="autoplay; fullscreen"
              title="Hero video background"
            />
          </div>
          {/* Video Overlay */}
          <div 
            className="absolute inset-0 bg-black"
            style={{ opacity: (config.overlayOpacity || 40) / 100 }}
          />
        </>
      )}

      {/* Background Image with Ken Burns Effect */}
      {isImageStyle && (
        <>
          <div 
            className="absolute inset-0"
            style={{ 
              transform: config.enableParallax 
                ? `translateY(${parallaxOffset}px)` 
                : undefined 
            }}
          >
            <Image
              src={config.backgroundImage!}
              alt=""
              fill
              className={cn(
                "object-cover",
                !config.enableParallax && "animate-[ken-burns_20s_ease-in-out_infinite]"
              )}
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
      {!isImageStyle && !isVideoStyle && (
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
                {t("welcomeTo", { storeName })}
              </Badge>
            </div>
          )}
          
          {/* Title with Fade-in Animation */}
          <h1 
            className={cn(
              "text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold tracking-tight leading-tight transition-all duration-700 delay-150",
              (isImageStyle || isVideoStyle) ? "text-white drop-shadow-2xl" : "bg-clip-text text-transparent bg-linear-to-r from-foreground via-foreground/90 to-foreground/70",
              mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
            )}
          >
            {displayTitle}
            {config.enableTypingEffect && (
              <span className="animate-pulse">|</span>
            )}
          </h1>
          
          {/* Subtitle with Fade-in Animation */}
          {config.subtitle && (
            <p 
              className={cn(
                "text-lg sm:text-xl lg:text-2xl max-w-2xl transition-all duration-700 delay-300",
                (isImageStyle || isVideoStyle) ? "text-white/90 drop-shadow-lg" : "text-muted-foreground",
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
                  variant={(isImageStyle || isVideoStyle) ? "secondary" : "outline"} 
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
          
          {/* Video Play Indicator (for video style) */}
          {isVideoStyle && (
            <div 
              className={cn(
                "flex items-center gap-2 pt-4 text-white/80 transition-all duration-700 delay-[600ms]",
                mounted ? "opacity-100" : "opacity-0"
              )}
            >
              <div className="relative">
                <div className="absolute inset-0 bg-white/20 rounded-full animate-ping" />
                <Play className="h-4 w-4 relative" />
              </div>
              <span className="text-sm font-medium">Video Background</span>
            </div>
          )}
          
          {/* Trust Indicators (Optional) */}
          {config.style !== 'minimal' && !isVideoStyle && (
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

      {/* Add custom keyframes */}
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
