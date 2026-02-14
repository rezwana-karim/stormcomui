'use client';

/**
 * Color Scheme Selector
 *
 * Displays predefined color palettes for quick theme customization.
 * Allows users to preview and apply complete color schemes with one click.
 */

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  COLOR_SCHEMES,
  COLOR_CATEGORIES,
  applyColorScheme,
  type ColorScheme,
} from '@/lib/storefront/color-schemes';
import type { ThemeColors } from '@/lib/storefront/types';

interface ColorSchemeSelectorProps {
  currentColors: ThemeColors;
  onColorChange: (colors: Partial<ThemeColors>) => void;
}

/**
 * Color swatch preview component
 */
function ColorSwatch({ colors }: { colors: ColorScheme['colors'] }) {
  return (
    <div className="grid grid-cols-3 gap-1 w-full">
      <div
        className="h-8 rounded-sm border"
        style={{ backgroundColor: colors.primary }}
        title="Primary"
      />
      <div
        className="h-8 rounded-sm border"
        style={{ backgroundColor: colors.secondary }}
        title="Secondary"
      />
      <div
        className="h-8 rounded-sm border"
        style={{ backgroundColor: colors.accent }}
        title="Accent"
      />
      <div
        className="h-8 rounded-sm border col-span-2"
        style={{ backgroundColor: colors.background }}
        title="Background"
      />
      <div
        className="h-8 rounded-sm border"
        style={{ backgroundColor: colors.muted }}
        title="Muted"
      />
    </div>
  );
}

/**
 * Color scheme card component
 */
function ColorSchemeCard({
  scheme,
  isSelected,
  onSelect,
}: {
  scheme: ColorScheme;
  isSelected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      onClick={onSelect}
      className={cn(
        'relative flex flex-col gap-3 p-4 rounded-lg border-2 transition-all hover:shadow-md',
        isSelected
          ? 'border-primary bg-primary/5'
          : 'border-border hover:border-primary/50',
      )}
      aria-label={`Apply ${scheme.name} color scheme`}
      aria-pressed={isSelected}
    >
      {isSelected && (
        <div className="absolute top-2 right-2 bg-primary text-primary-foreground rounded-full p-1">
          <Check className="h-3 w-3" />
        </div>
      )}
      <ColorSwatch colors={scheme.colors} />
      <div className="text-left">
        <div className="font-medium text-sm">{scheme.name}</div>
      </div>
    </button>
  );
}

export function ColorSchemeSelector({
  currentColors,
  onColorChange,
}: ColorSchemeSelectorProps) {
  const [selectedCategory, setSelectedCategory] = useState(
    COLOR_CATEGORIES[0].id,
  );

  // Check if current colors match any scheme
  const currentSchemeId = COLOR_SCHEMES.find((scheme) => {
    return (
      scheme.colors.primary === currentColors.primary &&
      scheme.colors.secondary === currentColors.secondary &&
      scheme.colors.accent === currentColors.accent
    );
  })?.id;

  const handleApplyScheme = (scheme: ColorScheme) => {
    const updatedColors = applyColorScheme(scheme, currentColors);
    onColorChange(updatedColors);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Color Schemes</CardTitle>
        <CardDescription>
          Choose from predefined color palettes or customize individual colors below
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Tabs
          value={selectedCategory}
          onValueChange={setSelectedCategory}
          className="w-full"
        >
          <TabsList className="grid w-full grid-cols-3">
            {COLOR_CATEGORIES.map((category) => (
              <TabsTrigger key={category.id} value={category.id}>
                {category.name}
              </TabsTrigger>
            ))}
          </TabsList>

          {COLOR_CATEGORIES.map((category) => (
            <TabsContent key={category.id} value={category.id} className="mt-4">
              <div className="grid grid-cols-2 gap-3">
                {COLOR_SCHEMES.filter((scheme) =>
                  category.schemes.includes(scheme.id),
                ).map((scheme) => (
                  <ColorSchemeCard
                    key={scheme.id}
                    scheme={scheme}
                    isSelected={currentSchemeId === scheme.id}
                    onSelect={() => handleApplyScheme(scheme)}
                  />
                ))}
              </div>
            </TabsContent>
          ))}
        </Tabs>

        <div className="pt-4 border-t">
          <Label className="text-xs text-muted-foreground">
            All color schemes meet WCAG AA accessibility standards
          </Label>
        </div>
      </CardContent>
    </Card>
  );
}
