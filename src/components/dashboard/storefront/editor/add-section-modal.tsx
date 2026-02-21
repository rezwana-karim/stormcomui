'use client';

/**
 * Add Section Modal
 *
 * Command-style modal for adding new sections to the storefront.
 * Features:
 * - Searchable section list with keyboard navigation
 * - Shows only sections not currently in sectionOrder
 * - Adds section to the end of the order
 * - ARIA announcements for screen readers
 */

import { useState, useEffect } from 'react';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Sparkles,
  Shield,
  LayoutGrid,
  Megaphone,
  Mail,
  Star,
  TrendingUp,
  Image as ImageIcon,
  Plus,
  Clock,
  Flame,
  MessageSquare,
  BarChart3,
  Gift,
  Truck,
} from 'lucide-react';
import type { SectionId } from '@/lib/storefront/types';

// Section metadata with searchable keywords
const AVAILABLE_SECTIONS: Record<
  SectionId,
  {
    label: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    keywords: string[];
  }
> = {
  hero: {
    label: 'Hero Section',
    description: 'Full-width banner with title, subtitle, and call-to-action buttons',
    icon: Sparkles,
    keywords: ['banner', 'header', 'hero', 'cta', 'headline'],
  },
  trustBadges: {
    label: 'Trust Badges',
    description: 'Display trust signals like free shipping, secure payment, quality guarantee',
    icon: Shield,
    keywords: ['trust', 'badges', 'security', 'guarantee', 'shipping'],
  },
  categories: {
    label: 'Product Categories',
    description: 'Showcase product categories with images and links',
    icon: LayoutGrid,
    keywords: ['categories', 'collections', 'browse', 'shop'],
  },
  featuredProducts: {
    label: 'Featured Products',
    description: 'Grid of hand-picked featured products',
    icon: Star,
    keywords: ['products', 'featured', 'showcase', 'bestsellers'],
  },
  testimonials: {
    label: 'Testimonials',
    description: 'Customer reviews and testimonials in carousel or grid',
    icon: TrendingUp,
    keywords: ['reviews', 'testimonials', 'customers', 'feedback', 'social proof'],
  },
  brands: {
    label: 'Brands & Partners',
    description: 'Showcase brand logos in a carousel',
    icon: ImageIcon,
    keywords: ['brands', 'partners', 'logos', 'companies'],
  },
  newsletter: {
    label: 'Newsletter Signup',
    description: 'Email subscription form for marketing campaigns',
    icon: Mail,
    keywords: ['newsletter', 'email', 'subscribe', 'signup', 'marketing'],
  },
  discountBanners: {
    label: 'Discount Banners',
    description: 'Promotional banners for sales and special offers',
    icon: Megaphone,
    keywords: ['discount', 'promo', 'banner', 'sale', 'offer', 'announcement'],
  },
  content: {
    label: 'Custom Content',
    description: 'Flexible section with customizable blocks (text, images, videos, CTAs)',
    icon: LayoutGrid,
    keywords: ['content', 'custom', 'blocks', 'flexible', 'rich', 'builder'],
  },
  newArrivals: {
    label: 'New Arrivals',
    description: 'Showcase recently added products with fresh-in badges',
    icon: Clock,
    keywords: ['new', 'arrivals', 'recent', 'latest', 'fresh'],
  },
  bestSellers: {
    label: 'Best Sellers',
    description: 'Display top-selling products ranked by order volume',
    icon: Flame,
    keywords: ['best', 'sellers', 'popular', 'trending', 'top'],
  },
  // ── New block-based sections ──────────────────────────────────────
  features: {
    label: 'Features',
    description: 'Highlight store or product selling points with icons',
    icon: Sparkles,
    keywords: ['features', 'benefits', 'selling points', 'icons', 'highlights'],
  },
  reviews: {
    label: 'Customer Reviews',
    description: 'Product or store reviews with star ratings and breakdowns',
    icon: MessageSquare,
    keywords: ['reviews', 'ratings', 'feedback', 'stars', 'testimonials', 'social proof'],
  },
  stats: {
    label: 'Stats',
    description: 'Showcase key business or product metrics with big numbers',
    icon: BarChart3,
    keywords: ['stats', 'metrics', 'numbers', 'milestones', 'data'],
  },
  ctaSection: {
    label: 'Call to Action',
    description: 'Compelling CTA banner to drive purchases or sign-ups',
    icon: Megaphone,
    keywords: ['cta', 'call to action', 'banner', 'conversion', 'button'],
  },
  promoSection: {
    label: 'Promo Section',
    description: 'Promotional full-width section with headline and CTAs',
    icon: Gift,
    keywords: ['promo', 'promotion', 'discount', 'sale', 'offer', 'deal'],
  },
  incentives: {
    label: 'Incentives',
    description: 'Free shipping, easy returns, and secure payment trust strip',
    icon: Truck,
    keywords: ['incentives', 'shipping', 'returns', 'secure', 'trust', 'benefits'],
  },
};

interface AddSectionModalProps {
  /** Whether the modal is open */
  open: boolean;
  /** Callback when modal should close */
  onOpenChange: (open: boolean) => void;
  /** List of currently active section IDs */
  currentSections: SectionId[];
  /** Callback when a section is selected to add */
  onAddSection: (sectionId: SectionId) => void;
}

export function AddSectionModal({
  open,
  onOpenChange,
  currentSections,
  onAddSection,
}: AddSectionModalProps) {
  const [announcement, setAnnouncement] = useState('');

  // Get sections that are not yet added
  const availableSections = (Object.keys(AVAILABLE_SECTIONS) as SectionId[])
    .filter((id) => !currentSections.includes(id))
    .map((id) => ({ id, ...AVAILABLE_SECTIONS[id] }));

  const handleSelect = (sectionId: SectionId) => {
    const section = AVAILABLE_SECTIONS[sectionId];
    onAddSection(sectionId);
    onOpenChange(false);
    
    // Announce to screen readers
    setAnnouncement(`Added ${section.label} to storefront`);
  };

  // Clear announcement after it's been read
  useEffect(() => {
    if (announcement) {
      const timer = setTimeout(() => setAnnouncement(''), 1000);
      return () => clearTimeout(timer);
    }
  }, [announcement]);

  return (
    <>
      {/* ARIA live region for announcements */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {announcement}
      </div>

      <CommandDialog
        open={open}
        onOpenChange={onOpenChange}
        title="Add Section"
        description="Search and select a section to add to your storefront"
      >
        <CommandInput
          placeholder="Search sections..."
          className="h-11"
        />
        <CommandList>
          <CommandEmpty>
            {availableSections.length === 0
              ? 'All sections have been added to your storefront'
              : 'No sections found'}
          </CommandEmpty>
          <CommandGroup heading={`Available Sections (${availableSections.length})`}>
            {availableSections.map((section) => {
              const Icon = section.icon;
              return (
                <CommandItem
                  key={section.id}
                  value={`${section.label} ${section.description} ${section.keywords.join(' ')}`}
                  onSelect={() => handleSelect(section.id)}
                  className="gap-3 py-3"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10">
                    <Icon className="h-4 w-4 text-primary" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{section.label}</span>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-1">
                      {section.description}
                    </p>
                  </div>
                  <Plus className="h-4 w-4 text-muted-foreground" />
                </CommandItem>
              );
            })}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
