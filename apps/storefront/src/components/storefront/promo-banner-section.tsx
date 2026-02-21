"use client";

import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ArrowRight, Percent, Gift, Truck, Clock } from "lucide-react";

// ─── Types ─────────────────────────────────────────────────────────────────────

export type BannerVariant = "hero-split" | "full-width" | "side-by-side" | "countdown" | "minimal-strip";

export interface PromoBannerData {
  /** Variant layout */
  variant: BannerVariant;
  /** Headline text */
  title: string;
  /** Subtitle / description */
  subtitle?: string;
  /** CTA button text */
  ctaText?: string;
  /** CTA link */
  ctaLink?: string;
  /** Background image URL */
  backgroundImage?: string;
  /** Background color (CSS value) */
  backgroundColor?: string;
  /** Text color override */
  textColor?: string;
  /** Badge text (e.g. "FLASH SALE", "NEW") */
  badge?: string;
  /** Icon hint */
  icon?: "percent" | "gift" | "truck" | "clock";
}

interface PromoBannerSectionProps {
  banners: PromoBannerData[];
  className?: string;
}

// ─── Icon mapping ──────────────────────────────────────────────────────────────

const iconMap = {
  percent: Percent,
  gift: Gift,
  truck: Truck,
  clock: Clock,
} as const;

// ─── Variant Renders ───────────────────────────────────────────────────────────

function HeroSplitBanner({ banner }: { banner: PromoBannerData }) {
  return (
    <div
      className="relative flex flex-col md:flex-row items-center rounded-2xl overflow-hidden min-h-64"
      style={{ backgroundColor: banner.backgroundColor ?? "hsl(var(--primary))" }}
    >
      {/* Text side */}
      <div className="flex-1 p-8 md:p-12 z-10" style={{ color: banner.textColor ?? "hsl(var(--primary-foreground))" }}>
        {banner.badge && (
          <span className="inline-block text-xs font-bold uppercase tracking-widest bg-white/20 rounded-full px-3 py-1 mb-4">
            {banner.badge}
          </span>
        )}
        <h2 className="text-3xl md:text-4xl font-bold mb-3">{banner.title}</h2>
        {banner.subtitle && <p className="text-lg opacity-90 mb-6 max-w-md">{banner.subtitle}</p>}
        {banner.ctaText && banner.ctaLink && (
          <Button asChild size="lg" variant="secondary" className="gap-2">
            <Link href={banner.ctaLink}>
              {banner.ctaText}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        )}
      </div>

      {/* Image side */}
      {banner.backgroundImage && (
        <div className="relative flex-1 w-full md:w-auto h-48 md:h-full md:min-h-64">
          <Image
            src={banner.backgroundImage}
            alt=""
            fill
            className="object-cover"
            unoptimized
            sizes="(max-width: 768px) 100vw, 50vw"
          />
        </div>
      )}
    </div>
  );
}

function FullWidthBanner({ banner }: { banner: PromoBannerData }) {
  return (
    <div className="relative rounded-2xl overflow-hidden min-h-48 flex items-center justify-center text-center">
      {banner.backgroundImage && (
        <>
          <Image src={banner.backgroundImage} alt="" fill className="object-cover" unoptimized sizes="100vw" />
          <div className="absolute inset-0 bg-black/50" />
        </>
      )}
      {!banner.backgroundImage && (
        <div
          className="absolute inset-0"
          style={{ backgroundColor: banner.backgroundColor ?? "hsl(var(--primary))" }}
        />
      )}
      <div className="relative z-10 p-8 md:p-12 max-w-2xl" style={{ color: banner.textColor ?? "#ffffff" }}>
        {banner.badge && (
          <span className="inline-block text-xs font-bold uppercase tracking-widest bg-white/20 rounded-full px-3 py-1 mb-4">
            {banner.badge}
          </span>
        )}
        <h2 className="text-3xl md:text-5xl font-bold mb-3">{banner.title}</h2>
        {banner.subtitle && <p className="text-lg opacity-90 mb-6">{banner.subtitle}</p>}
        {banner.ctaText && banner.ctaLink && (
          <Button asChild size="lg" variant="secondary" className="gap-2">
            <Link href={banner.ctaLink}>
              {banner.ctaText}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}

function SideBySideBanner({ banner }: { banner: PromoBannerData }) {
  const IconComponent = banner.icon ? iconMap[banner.icon] : null;
  return (
    <div
      className="flex items-center gap-6 rounded-xl p-6 md:p-8"
      style={{
        backgroundColor: banner.backgroundColor ?? "hsl(var(--muted))",
        color: banner.textColor,
      }}
    >
      {IconComponent && (
        <div className="hidden sm:flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary/10">
          <IconComponent className="h-8 w-8 text-primary" />
        </div>
      )}
      <div className="flex-1 min-w-0">
        {banner.badge && (
          <span className="text-xs font-bold uppercase tracking-widest text-primary mb-1 block">{banner.badge}</span>
        )}
        <h3 className="text-xl font-bold mb-1">{banner.title}</h3>
        {banner.subtitle && <p className="text-sm text-muted-foreground">{banner.subtitle}</p>}
      </div>
      {banner.ctaText && banner.ctaLink && (
        <Button asChild variant="outline" className="shrink-0 gap-1">
          <Link href={banner.ctaLink}>
            {banner.ctaText}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      )}
    </div>
  );
}

function MinimalStripBanner({ banner }: { banner: PromoBannerData }) {
  const IconComponent = banner.icon ? iconMap[banner.icon] : null;
  return (
    <div
      className="flex items-center justify-center gap-3 py-3 px-4 text-sm font-medium rounded-lg"
      style={{
        backgroundColor: banner.backgroundColor ?? "hsl(var(--accent))",
        color: banner.textColor,
      }}
    >
      {IconComponent && <IconComponent className="h-4 w-4 shrink-0" />}
      <span>{banner.title}</span>
      {banner.ctaText && banner.ctaLink && (
        <Link href={banner.ctaLink} className="underline font-bold hover:opacity-80 shrink-0">
          {banner.ctaText}
        </Link>
      )}
    </div>
  );
}

// ─── Main export ───────────────────────────────────────────────────────────────

const variantComponents: Record<BannerVariant, React.ComponentType<{ banner: PromoBannerData }>> = {
  "hero-split": HeroSplitBanner,
  "full-width": FullWidthBanner,
  "side-by-side": SideBySideBanner,
  countdown: SideBySideBanner, // fallback to side-by-side for now
  "minimal-strip": MinimalStripBanner,
};

/**
 * Promotional banner section with multiple layout variants.
 * Renders one or more promotional banners in a vertical stack.
 */
export function PromoBannerSection({ banners, className }: PromoBannerSectionProps) {
  if (!banners || banners.length === 0) return null;

  return (
    <div className={cn("space-y-4", className)}>
      {banners.map((banner, i) => {
        const Comp = variantComponents[banner.variant] ?? FullWidthBanner;
        return <Comp key={`promo-${i}`} banner={banner} />;
      })}
    </div>
  );
}
