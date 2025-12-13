"use client";

/**
 * Discount Banner Component
 * 
 * Customizable promotional banner for storefronts.
 * Can be positioned at top or bottom, and optionally dismissible.
 */

import { useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { DiscountBanner as DiscountBannerConfig } from "@/lib/storefront/types";

interface DiscountBannerProps {
  banner: DiscountBannerConfig;
  storeSlug: string;
}

/**
 * Check if banner is expired
 */
function isBannerExpired(expiresAt?: string): boolean {
  if (!expiresAt) return false;
  return new Date(expiresAt) < new Date();
}

/**
 * Check if banner was previously dismissed (client-side only)
 */
function wasBannerDismissed(bannerId: string, storeSlug: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const dismissedBanners = localStorage.getItem(`dismissed_banners_${storeSlug}`);
    if (dismissedBanners) {
      const parsed = JSON.parse(dismissedBanners) as string[];
      return parsed.includes(bannerId);
    }
  } catch {
    // Ignore localStorage errors
  }
  return false;
}

/**
 * Single discount banner component
 */
export function DiscountBanner({ banner, storeSlug }: DiscountBannerProps) {
  const [isDismissed, setIsDismissed] = useState(() => 
    wasBannerDismissed(banner.id, storeSlug)
  );

  // Don't render if disabled, dismissed, or expired
  if (!banner.enabled || isDismissed || isBannerExpired(banner.expiresAt)) {
    return null;
  }

  const handleDismiss = () => {
    setIsDismissed(true);
    // Store dismissed state in localStorage
    try {
      const dismissedBanners = localStorage.getItem(`dismissed_banners_${storeSlug}`);
      const parsed = dismissedBanners ? (JSON.parse(dismissedBanners) as string[]) : [];
      parsed.push(banner.id);
      localStorage.setItem(`dismissed_banners_${storeSlug}`, JSON.stringify(parsed));
    } catch {
      // Ignore localStorage errors
    }
  };

  const content = (
    <span className="text-sm font-medium">{banner.text}</span>
  );

  return (
    <div
      className={cn(
        "relative flex items-center justify-center py-2.5 px-4",
        banner.position === 'top' ? 'top-0' : 'bottom-0'
      )}
      style={{
        backgroundColor: banner.backgroundColor,
        color: banner.textColor,
      }}
    >
      {banner.link ? (
        <Link 
          href={banner.link.startsWith('/') ? `/store/${storeSlug}${banner.link}` : banner.link}
          className="hover:underline"
        >
          {content}
        </Link>
      ) : (
        content
      )}

      {banner.dismissible && (
        <Button
          variant="ghost"
          size="icon"
          className="absolute right-2 h-6 w-6 hover:bg-white/20"
          onClick={handleDismiss}
          style={{ color: banner.textColor }}
        >
          <X className="h-4 w-4" />
          <span className="sr-only">Dismiss banner</span>
        </Button>
      )}
    </div>
  );
}

interface DiscountBannersProps {
  banners: DiscountBannerConfig[];
  storeSlug: string;
  position: 'top' | 'bottom';
}

/**
 * Render all discount banners for a specific position
 */
export function DiscountBanners({ banners, storeSlug, position }: DiscountBannersProps) {
  const filteredBanners = banners.filter(
    (banner) => banner.enabled && banner.position === position
  );

  if (filteredBanners.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col">
      {filteredBanners.map((banner) => (
        <DiscountBanner key={banner.id} banner={banner} storeSlug={storeSlug} />
      ))}
    </div>
  );
}
