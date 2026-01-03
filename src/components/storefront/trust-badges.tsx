"use client";

/**
 * Enhanced Trust Badges Component
 * 
 * Configurable trust indicators for storefronts with animations.
 * Displays icons with titles and descriptions in a responsive grid.
 */

import { 
  Truck, 
  Shield, 
  Star, 
  Clock, 
  Heart, 
  Check,
  RefreshCw,
  Award,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { TrustBadge, TrustBadgesSection, TrustBadgeIcon } from "@/lib/storefront/types";
import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";

interface TrustBadgesProps {
  config: TrustBadgesSection;
  className?: string;
}

/**
 * Icon map - static mapping of icon names to components
 */
const iconMap: Record<TrustBadgeIcon, LucideIcon> = {
  truck: Truck,
  shield: Shield,
  star: Star,
  clock: Clock,
  heart: Heart,
  check: Check,
  refresh: RefreshCw,
  award: Award,
};

interface BadgeItemProps {
  badge: TrustBadge;
  t: ReturnType<typeof useTranslations>;
}

/**
 * Translation mapping for default trust badge texts
 * Maps default English text to translation keys
 */
const defaultTitleTranslations: Record<string, string> = {
  "Free Shipping": "freeShipping",
  "Secure Payment": "securePayment",
  "Quality Guarantee": "qualityGuarantee",
};

const defaultDescriptionTranslations: Record<string, string> = {
  "On orders over $50": "onOrdersOver",
  "100% secure transactions": "secureTransactions",
  "Verified products only": "verifiedProducts",
};

/**
 * Enhanced trust badge item with hover effects and translation support
 */
function BadgeItem({ badge, index, t }: BadgeItemProps & { index: number }) {
  const [mounted, setMounted] = useState(false);
  const IconComponent = iconMap[badge.icon] || Shield;

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), index * 100);
    return () => clearTimeout(timer);
  }, [index]);

  // Get translated title (use translation if matches default, otherwise use original)
  const getTranslatedTitle = (): string => {
    const translationKey = defaultTitleTranslations[badge.title];
    if (translationKey) {
      return t(translationKey);
    }
    return badge.title;
  };

  // Get translated description (use translation if matches default, otherwise use original)
  const getTranslatedDescription = (): string => {
    const translationKey = defaultDescriptionTranslations[badge.description];
    if (translationKey) {
      // Handle special case for "On orders over $50" which needs amount parameter
      if (translationKey === "onOrdersOver") {
        return t(translationKey, { amount: "$50" });
      }
      return t(translationKey);
    }
    return badge.description;
  };

  return (
    <div 
      className={cn(
        "flex flex-col items-center gap-3 text-center p-6 rounded-2xl transition-all duration-500 hover:bg-muted/50 group",
        mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
      )}
    >
      <div className="relative">
        {/* Icon Background Glow */}
        <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full group-hover:bg-primary/30 transition-all duration-300" />
        {/* Icon Container */}
        <div className="relative bg-primary/10 p-4 rounded-2xl group-hover:scale-110 group-hover:rotate-6 transition-all duration-300">
          <IconComponent 
            className="h-8 w-8 text-primary" 
            strokeWidth={2}
          />
        </div>
      </div>
      <div className="space-y-1">
        <h3 className="font-bold text-base group-hover:text-primary transition-colors">
          {getTranslatedTitle()}
        </h3>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {getTranslatedDescription()}
        </p>
      </div>
    </div>
  );
}

/**
 * Enhanced trust badges section with animations
 */
export function TrustBadges({ config, className }: TrustBadgesProps) {
  const t = useTranslations("store");

  if (!config.enabled) {
    return null;
  }

  const enabledBadges = config.badges.filter((badge) => badge.enabled);

  if (enabledBadges.length === 0) {
    return null;
  }

  // Determine grid columns based on number of badges
  const getGridCols = (count: number): string => {
    if (count <= 2) return 'grid-cols-1 sm:grid-cols-2';
    if (count === 3) return 'grid-cols-1 sm:grid-cols-3';
    return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';
  };

  return (
    <section className={cn("border-y border-border/50 bg-muted/30 backdrop-blur-sm", className)}>
      <div className="container mx-auto px-4 py-12 lg:py-16">
        <div className={cn("grid gap-4 lg:gap-6", getGridCols(enabledBadges.length))}>
          {enabledBadges.map((badge, index) => (
            <BadgeItem key={badge.id} badge={badge} index={index} t={t} />
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * Export icon options for use in editors
 */
export const trustBadgeIconOptions: { value: TrustBadgeIcon; label: string }[] = [
  { value: 'truck', label: 'Delivery Truck' },
  { value: 'shield', label: 'Shield (Security)' },
  { value: 'star', label: 'Star (Quality)' },
  { value: 'clock', label: 'Clock (Time)' },
  { value: 'heart', label: 'Heart (Care)' },
  { value: 'check', label: 'Checkmark' },
  { value: 'refresh', label: 'Refresh (Returns)' },
  { value: 'award', label: 'Award (Excellence)' },
];
