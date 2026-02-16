'use client';

/**
 * Color Scheme Selector
 *
 * Visual grid of WCAG AA compliant color scheme presets.
 * Each tile shows a preview of the scheme's 4 key colors;
 * the active scheme receives a ring + check indicator.
 */

import { useCallback } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { COLOR_SCHEMES } from '@/lib/storefront/color-schemes';
import type { ThemeColors } from '@/lib/storefront/types';

interface ColorSchemeSelectorProps {
  currentColors: ThemeColors;
  onSelect: (colors: ThemeColors) => void;
}

function colorsMatch(a: ThemeColors, b: ThemeColors): boolean {
  return (
    a.primary === b.primary &&
    a.secondary === b.secondary &&
    a.accent === b.accent &&
    a.background === b.background &&
    a.foreground === b.foreground &&
    a.muted === b.muted
  );
}

export function ColorSchemeSelector({
  currentColors,
  onSelect,
}: ColorSchemeSelectorProps) {
  const handleSelect = useCallback(
    (colors: ThemeColors) => {
      onSelect(colors);
    },
    [onSelect],
  );

  return (
    <div role="radiogroup" aria-label="Color schemes" className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        {COLOR_SCHEMES.map((scheme) => {
          const isActive = colorsMatch(currentColors, scheme.colors);
          return (
            <button
              key={scheme.id}
              type="button"
              role="radio"
              aria-checked={isActive}
              aria-label={`${scheme.name} color scheme`}
              onClick={() => handleSelect(scheme.colors)}
              className={cn(
                'relative flex flex-col items-start p-2.5 rounded-lg border text-left transition-all',
                'hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isActive
                  ? 'border-primary ring-2 ring-primary/30 bg-primary/5'
                  : 'border-border',
              )}
            >
              {/* Color dots */}
              <div className="flex gap-1 mb-1.5">
                {[
                  scheme.colors.primary,
                  scheme.colors.secondary,
                  scheme.colors.accent,
                  scheme.colors.background,
                ].map((color, i) => (
                  <span
                    key={i}
                    className="h-4 w-4 rounded-full border border-border/60"
                    style={{ backgroundColor: color }}
                    aria-hidden="true"
                  />
                ))}
              </div>

              <span className="text-xs font-medium leading-none">
                {scheme.name}
              </span>

              {isActive && (
                <span
                  className="absolute top-1.5 right-1.5 flex items-center justify-center h-4 w-4 rounded-full bg-primary text-primary-foreground"
                  aria-hidden="true"
                >
                  <Check className="h-3 w-3" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
