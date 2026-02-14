'use client';

/**
 * Typography Preset Selector
 *
 * Displays predefined typography presets with font pairings for quick selection.
 * Provides visual previews of heading and body text combinations.
 */

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  TYPOGRAPHY_PRESETS,
  applyTypographyPreset,
  calculateHeadingSizes,
  type TypographyPreset,
} from '@/lib/storefront/typography-presets';
import type { TypographySettings } from '@/lib/storefront/types';

interface TypographyPresetSelectorProps {
  currentSettings: TypographySettings;
  onSettingsChange: (settings: Partial<TypographySettings>) => void;
}

/**
 * Typography preset card component with preview
 */
function TypographyPresetCard({
  preset,
  isSelected,
  onSelect,
}: {
  preset: TypographyPreset;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const headingFont = preset.settings.headingFontFamily ?? preset.settings.fontFamily;
  const bodyFont = preset.settings.fontFamily;

  return (
    <button
      onClick={onSelect}
      className={cn(
        'relative flex flex-col gap-3 p-4 rounded-lg border-2 transition-all hover:shadow-md text-left',
        isSelected
          ? 'border-primary bg-primary/5'
          : 'border-border hover:border-primary/50',
      )}
      aria-label={`Apply ${preset.name} typography preset`}
      aria-pressed={isSelected}
    >
      {isSelected && (
        <div className="absolute top-2 right-2 bg-primary text-primary-foreground rounded-full p-1">
          <Check className="h-3 w-3" />
        </div>
      )}
      
      {/* Preview */}
      <div className="space-y-2 py-2">
        <div 
          className="text-2xl font-bold"
          style={{ fontFamily: getFontFamilyName(headingFont) }}
        >
          {preset.preview.heading}
        </div>
        <div 
          className="text-sm text-muted-foreground"
          style={{ fontFamily: getFontFamilyName(bodyFont) }}
        >
          {preset.preview.body}
        </div>
      </div>

      {/* Info */}
      <div className="space-y-1">
        <div className="font-medium text-sm">{preset.name}</div>
        <div className="text-xs text-muted-foreground">{preset.description}</div>
      </div>
    </button>
  );
}

/**
 * Map font family IDs to CSS font family names
 */
function getFontFamilyName(fontId: string): string {
  const fontMap: Record<string, string> = {
    inter: 'Inter, sans-serif',
    roboto: 'Roboto, sans-serif',
    poppins: 'Poppins, sans-serif',
    playfair: '"Playfair Display", serif',
    montserrat: 'Montserrat, sans-serif',
    geist: 'Geist, sans-serif',
  };
  return fontMap[fontId] ?? 'Inter, sans-serif';
}

export function TypographyPresetSelector({
  currentSettings,
  onSettingsChange,
}: TypographyPresetSelectorProps) {
  // Check if current settings match any preset
  const currentPresetId = TYPOGRAPHY_PRESETS.find((preset) => {
    return (
      preset.settings.fontFamily === currentSettings.fontFamily &&
      preset.settings.headingFontFamily === currentSettings.headingFontFamily &&
      preset.settings.headingScale === currentSettings.headingScale
    );
  })?.id;

  const handleApplyPreset = (preset: TypographyPreset) => {
    const updatedSettings = applyTypographyPreset(preset, currentSettings);
    onSettingsChange(updatedSettings);
  };

  const headingSizes = calculateHeadingSizes(
    currentSettings.baseFontSize,
    currentSettings.headingScale,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Typography Presets</CardTitle>
        <CardDescription>
          Choose from predefined font pairings or customize settings below
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Preset Grid */}
        <div className="grid grid-cols-2 gap-3">
          {TYPOGRAPHY_PRESETS.map((preset) => (
            <TypographyPresetCard
              key={preset.id}
              preset={preset}
              isSelected={currentPresetId === preset.id}
              onSelect={() => handleApplyPreset(preset)}
            />
          ))}
        </div>

        {/* Custom Settings */}
        <div className="pt-4 border-t space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="base-font-size">
                Base Font Size: {currentSettings.baseFontSize}px
              </Label>
            </div>
            <Slider
              id="base-font-size"
              min={14}
              max={18}
              step={1}
              value={[currentSettings.baseFontSize]}
              onValueChange={([value]) =>
                onSettingsChange({ baseFontSize: value })
              }
              aria-label="Base font size"
            />
            <p className="text-xs text-muted-foreground">
              Default text size (14-18px recommended)
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="heading-scale">
                Heading Scale: {currentSettings.headingScale.toFixed(3)}
              </Label>
            </div>
            <Slider
              id="heading-scale"
              min={1.125}
              max={1.5}
              step={0.025}
              value={[currentSettings.headingScale]}
              onValueChange={([value]) =>
                onSettingsChange({ headingScale: value })
              }
              aria-label="Heading scale multiplier"
            />
            <p className="text-xs text-muted-foreground">
              Controls heading size relationships (1.125-1.5 recommended)
            </p>
          </div>

          {/* Heading Size Preview */}
          <div className="p-3 bg-muted/30 rounded-lg space-y-1">
            <Label className="text-xs text-muted-foreground">
              Heading Sizes Preview
            </Label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>H1: {headingSizes.h1}px</div>
              <div>H2: {headingSizes.h2}px</div>
              <div>H3: {headingSizes.h3}px</div>
              <div>H4: {headingSizes.h4}px</div>
              <div>H5: {headingSizes.h5}px</div>
              <div>H6: {headingSizes.h6}px</div>
            </div>
          </div>
        </div>

        <div className="pt-2">
          <Label className="text-xs text-muted-foreground">
            Typography settings follow modular scale principles for visual hierarchy
          </Label>
        </div>
      </CardContent>
    </Card>
  );
}
