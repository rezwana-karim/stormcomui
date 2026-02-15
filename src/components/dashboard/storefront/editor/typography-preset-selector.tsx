'use client';

/**
 * Typography Preset Selector
 *
 * Displays 6 curated typography presets as a vertical list.
 * Each item shows the preset name in its heading font with
 * a sample sentence in its body font, plus the scale ratio.
 */

import { useCallback } from 'react';
import { Check, Type } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  TYPOGRAPHY_PRESETS,
  type TypographyPreset,
} from '@/lib/storefront/typography-presets';
import type { TypographySettings } from '@/lib/storefront/types';

interface TypographyPresetSelectorProps {
  currentTypography: TypographySettings;
  onSelect: (typography: TypographySettings) => void;
}

function presetMatchesCurrent(
  preset: TypographyPreset,
  current: TypographySettings,
): boolean {
  return (
    preset.fontFamily === current.fontFamily &&
    preset.headingFontFamily ===
      (current.headingFontFamily ?? current.fontFamily) &&
    preset.baseFontSize === current.baseFontSize &&
    preset.headingScale === current.headingScale
  );
}

export function TypographyPresetSelector({
  currentTypography,
  onSelect,
}: TypographyPresetSelectorProps) {
  const handleSelect = useCallback(
    (preset: TypographyPreset) => {
      onSelect({
        fontFamily: preset.fontFamily,
        headingFontFamily: preset.headingFontFamily,
        baseFontSize: preset.baseFontSize,
        headingScale: preset.headingScale,
      });
    },
    [onSelect],
  );

  return (
    <div
      role="radiogroup"
      aria-label="Typography presets"
      className="space-y-1.5"
    >
      {TYPOGRAPHY_PRESETS.map((preset) => {
        const isActive = presetMatchesCurrent(preset, currentTypography);
        return (
          <button
            key={preset.id}
            type="button"
            role="radio"
            aria-checked={isActive}
            aria-label={`${preset.name}: ${preset.description}`}
            onClick={() => handleSelect(preset)}
            className={cn(
              'relative flex items-start gap-2.5 w-full p-2.5 rounded-lg border text-left transition-all',
              'hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              isActive
                ? 'border-primary ring-2 ring-primary/30 bg-primary/5'
                : 'border-border',
            )}
          >
            <span
              className="mt-0.5 flex items-center justify-center h-7 w-7 rounded bg-muted shrink-0"
              aria-hidden="true"
            >
              <Type className="h-4 w-4 text-muted-foreground" />
            </span>

            <span className="flex flex-col min-w-0">
              <span className="text-sm font-semibold leading-tight">
                {preset.name}
              </span>
              <span className="text-xs text-muted-foreground leading-snug mt-0.5">
                {preset.description}
              </span>
              <span className="text-[10px] text-muted-foreground/70 mt-1">
                Scale {preset.headingScale}× · {preset.baseFontSize}px base
              </span>
            </span>

            {isActive && (
              <span
                className="absolute top-2 right-2 flex items-center justify-center h-4 w-4 rounded-full bg-primary text-primary-foreground"
                aria-hidden="true"
              >
                <Check className="h-3 w-3" />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
