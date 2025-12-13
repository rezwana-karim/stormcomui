/**
 * Trust Badges Component
 * 
 * Configurable trust indicators for storefronts.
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
}

/**
 * Single trust badge item
 */
function BadgeItem({ badge }: BadgeItemProps) {
  const IconComponent = iconMap[badge.icon] || Shield;

  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <IconComponent className="h-8 w-8 text-primary" />
      <h3 className="font-semibold">{badge.title}</h3>
      <p className="text-sm text-muted-foreground">{badge.description}</p>
    </div>
  );
}

/**
 * Trust badges section component
 */
export function TrustBadges({ config, className }: TrustBadgesProps) {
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
    return 'grid-cols-1 sm:grid-cols-2 md:grid-cols-4';
  };

  return (
    <section className={cn("border-y bg-muted/30", className)}>
      <div className="container mx-auto px-4 py-8">
        <div className={cn("grid gap-6 text-center", getGridCols(enabledBadges.length))}>
          {enabledBadges.map((badge) => (
            <BadgeItem key={badge.id} badge={badge} />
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
