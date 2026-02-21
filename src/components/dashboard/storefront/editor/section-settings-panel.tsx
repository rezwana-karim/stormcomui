'use client';

/**
 * Section Settings Panel
 *
 * Wrapper that renders section-specific settings when a section is selected
 * in the sidebar. Provides:
 * - Section header with icon, title, and enabled toggle
 * - Dynamic editor rendering based on sectionId
 * - Consistent layout with back navigation
 *
 * Used inside EditorSidebar drill-down view.
 */

import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useAppearanceEditor } from './appearance-editor-context';
import type { SectionId, StorefrontConfig } from '@/lib/storefront/types';

// Section editors
import { HeroEditor } from '@/components/dashboard/storefront/hero-editor';
import { TrustBadgesEditor } from '@/components/dashboard/storefront/trust-badges-editor';
import { DiscountBannersEditor } from '@/components/dashboard/storefront/discount-banners-editor';
import { SectionsEditor } from '@/components/dashboard/storefront/sections-editor';
import { NewsletterEditor } from '@/components/dashboard/storefront/newsletter-editor';
import { TestimonialsEditor } from '@/components/dashboard/storefront/testimonials-editor';
import { SocialProofEditor } from '@/components/dashboard/storefront/social-proof-editor';
import { ContentEditor } from './content-editor';
import {
  getDefaultNewsletterSection,
  getDefaultTestimonialsSection,
  getDefaultBrandsSection,
  getDefaultContentSection,
} from '@/lib/storefront/defaults';

// ---------------------------------------------------------------------------
// Helper: check if a section supports the `enabled` toggle
// ---------------------------------------------------------------------------

function getSectionEnabled(
  config: StorefrontConfig,
  sectionId: SectionId,
): boolean | undefined {
  const section = (config as unknown as Record<string, unknown>)[sectionId];
  if (Array.isArray(section)) return undefined; // arrays like discountBanners
  if (section && typeof section === 'object' && 'enabled' in section) {
    return section.enabled as boolean;
  }
  return true;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

interface SectionSettingsPanelProps {
  sectionId: SectionId;
}

export function SectionSettingsPanel({ sectionId }: SectionSettingsPanelProps) {
  const { config, updateConfig, storeSlug, storeId } = useAppearanceEditor();

  const enabled = getSectionEnabled(config, sectionId);

  const handleToggle = (value: boolean) => {
    const section = (config as unknown as Record<string, unknown>)[sectionId];
    if (Array.isArray(section)) return;
    if (section && typeof section === 'object') {
      updateConfig({
        [sectionId]: { ...section, enabled: value },
      } as Partial<StorefrontConfig>);
    }
  };

  // ─── Render section-specific editor ─────────────────────────────────
  const renderEditor = () => {
    switch (sectionId) {
      case 'hero':
        return (
          <HeroEditor
            hero={config.hero}
            storeSlug={storeSlug}
            onHeroChange={(hero) => updateConfig({ hero })}
          />
        );
      case 'trustBadges':
        return (
          <TrustBadgesEditor
            trustBadges={config.trustBadges}
            onTrustBadgesChange={(trustBadges) => updateConfig({ trustBadges })}
          />
        );
      case 'categories':
      case 'featuredProducts':
        return (
          <SectionsEditor
            featuredProducts={config.featuredProducts}
            categories={config.categories}
            onFeaturedProductsChange={(featuredProducts) =>
              updateConfig({ featuredProducts })
            }
            onCategoriesChange={(categories) => updateConfig({ categories })}
          />
        );
      case 'discountBanners':
        return (
          <DiscountBannersEditor
            banners={config.discountBanners}
            onBannersChange={(discountBanners) =>
              updateConfig({ discountBanners })
            }
          />
        );
      case 'testimonials':
        return (
          <TestimonialsEditor
            testimonials={
              config.testimonials || getDefaultTestimonialsSection()
            }
            onTestimonialsChange={(testimonials) =>
              updateConfig({ testimonials })
            }
          />
        );
      case 'brands':
        return (
          <SocialProofEditor
            brands={config.brands || getDefaultBrandsSection()}
            onBrandsChange={(brands) => updateConfig({ brands })}
          />
        );
      case 'newsletter':
        return (
          <NewsletterEditor
            newsletter={config.newsletter || getDefaultNewsletterSection()}
            onNewsletterChange={(newsletter) => updateConfig({ newsletter })}
          />
        );
      case 'content':
        return (
          <ContentEditor
            content={config.content || getDefaultContentSection()}
            storeId={storeId}
            onChange={(content) => updateConfig({ content: { ...config.content, ...content } as typeof config.content })}
          />
        );
      default:
        return (
          <p className="text-sm text-muted-foreground py-4">
            No settings available for this section.
          </p>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Enabled toggle (only for sections that support it) */}
      {enabled !== undefined && (
        <>
          <div className="flex items-center justify-between">
            <Label htmlFor={`section-enabled-${sectionId}`} className="text-sm">
              Section Visibility
            </Label>
            <Switch
              id={`section-enabled-${sectionId}`}
              checked={enabled}
              onCheckedChange={handleToggle}
              aria-label={`Toggle ${sectionId} visibility`}
            />
          </div>
          <Separator />
        </>
      )}

      {/* Section editor */}
      {renderEditor()}
    </div>
  );
}
