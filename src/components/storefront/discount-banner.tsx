"use client";

/**
 * Discount Banner Component
 * 
 * Customizable promotional banner for storefronts.
 * Can be positioned at top or bottom, and optionally dismissible.
 * 
 * Note: This component uses client-side state for localStorage and Date checks
 * to avoid hydration mismatches.
 */

import { useState, useEffect } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStoreUrl } from "@/components/storefront/store-url-provider";
import { cn } from "@/lib/utils";
import type { DiscountBanner as DiscountBannerConfig } from "@/lib/storefront/types";

interface DiscountBannerProps {
  banner: DiscountBannerConfig;
  storeSlug: string;
}

/**
 * Check if banner is expired (client-side only to avoid hydration mismatch)
 */
function isBannerExpired(expiresAt?: string): boolean {
  if (!expiresAt) return false;
  return new Date(expiresAt) < new Date();
}

/**
 * Check if banner was previously dismissed (client-side only)
 */
function wasBannerDismissed(bannerId: string, storeSlug: string): boolean {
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
export function DiscountBanner({ banner, storeSlug: _storeSlug }: DiscountBannerProps) {
  const { storeUrl, slug: storeSlug } = useStoreUrl();
  // Track mounted state for client-side checks
  const [isMounted, setIsMounted] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  // Set mounted state on client after hydration
  // This pattern is intentional to avoid hydration mismatch with localStorage/Date checks
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsMounted(true);
  }, []);

  // Check dismissal status only when mounted (client-side only)
  const shouldHide = isMounted && (
    isDismissed || 
    wasBannerDismissed(banner.id, storeSlug) || 
    isBannerExpired(banner.expiresAt)
  );

  // Don't render if disabled or hidden (dismissed/expired checked client-side)
  if (!banner.enabled || shouldHide) {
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
          href={banner.link.startsWith('/') ? storeUrl(banner.link) : banner.link}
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
    <div data-section-id="discountBanners" className="flex flex-col">
      {filteredBanners.map((banner) => (
        <DiscountBanner key={banner.id} banner={banner} storeSlug={storeSlug} />
      ))}
    </div>
  );
}
