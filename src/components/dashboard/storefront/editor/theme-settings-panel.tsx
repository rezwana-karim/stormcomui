'use client';

/**
 * Theme Settings Panel
 *
 * Enhanced global theme controls for the visual editor sidebar.
 * Combines:
 * - Color scheme Quick-switch (light/dark/ocean/custom)
 * - Per-color advanced picker (react-colorful)
 * - Typography controls (font family, size, heading scale)
 * - Layout & border-radius
 * - Custom CSS
 *
 * Replaces the flat ThemeSelector when inside the visual editor context,
 * using the zustand store for undo-ready state management.
 */

import { useAppearanceEditor } from './appearance-editor-context';
import { ColorPicker } from './color-picker';
import { ColorSchemeSelector } from './color-scheme-selector';
import { TypographyPresetSelector } from './typography-preset-selector';
import { InlineCustomCSSEditor } from './custom-css-editor';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { Button } from '@/components/ui/button';
import {
  Palette,
  Type,
  Layout,
  Code2,
  ChevronDown,
} from 'lucide-react';
import { getThemeTemplate } from '@/lib/storefront/theme-templates';
import type {
  ThemeSettings,
  ThemeColors,
  FontFamily,
  LayoutVariant,
} from '@/lib/storefront/types';

// ---------------------------------------------------------------------------
// Section wrapper for collapsible groups
// ---------------------------------------------------------------------------

function SettingsGroup({
  title,
  icon,
  children,
  defaultOpen = true,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <Collapsible defaultOpen={defaultOpen}>
      <CollapsibleTrigger asChild>
        <Button
          variant="ghost"
          className="w-full justify-between px-2 py-1.5 h-auto text-sm font-medium"
        >
          <span className="flex items-center gap-2">
            {icon}
            {title}
          </span>
          <ChevronDown className="h-4 w-4 transition-transform in-data-[state=open]:rotate-180" />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="space-y-4 px-2 pt-3 pb-1">{children}</div>
      </CollapsibleContent>
    </Collapsible>
  );
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const FONT_OPTIONS: { value: FontFamily; label: string }[] = [
  { value: 'inter', label: 'Inter' },
  { value: 'geist', label: 'Geist' },
  { value: 'roboto', label: 'Roboto' },
  { value: 'poppins', label: 'Poppins' },
  { value: 'playfair', label: 'Playfair Display' },
  { value: 'montserrat', label: 'Montserrat' },
  { value: 'cormorant', label: 'Cormorant Garamond' },
];

const LAYOUT_OPTIONS: { value: LayoutVariant; label: string }[] = [
  { value: 'full-width', label: 'Full Width' },
  { value: 'boxed', label: 'Boxed' },
  { value: 'centered', label: 'Centered' },
];

const BORDER_RADIUS_OPTIONS = [
  { value: 'none', label: 'None' },
  { value: 'sm', label: 'Small' },
  { value: 'md', label: 'Medium' },
  { value: 'lg', label: 'Large' },
  { value: 'xl', label: 'Extra Large' },
] as const;

const COLOR_LABELS: { key: keyof ThemeColors; label: string; description: string }[] = [
  { key: 'primary', label: 'Primary', description: 'Main brand color for buttons and links' },
  { key: 'secondary', label: 'Secondary', description: 'Supporting accent color' },
  { key: 'accent', label: 'Accent', description: 'Highlight color for special elements' },
  { key: 'background', label: 'Background', description: 'Page background' },
  { key: 'foreground', label: 'Text', description: 'Main text color' },
  { key: 'muted', label: 'Muted', description: 'Subtle surfaces (cards, sections)' },
];

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function ThemeSettingsPanel() {
  const { config, updateConfig } = useAppearanceEditor();

  // Defensive fallback: use modern theme defaults if config.theme is undefined
  // (can happen briefly before store hydration completes)
  const defaultTheme = getThemeTemplate('modern').theme;
  const theme = config.theme ?? defaultTheme;

  // ─── Helpers ──────────────────────────────────────────────────────────
  const updateTheme = (updates: Partial<ThemeSettings>) => {
    updateConfig({ theme: { ...theme, ...updates } });
  };

  const updateColor = (key: keyof ThemeColors, value: string) => {
    updateTheme({
      colors: { ...theme.colors, [key]: value },
    });
  };

  // Apply a preset color scheme
  const applyScheme = (colors: ThemeColors) => {
    updateTheme({ colors: { ...theme.colors, ...colors } });
  };

  // ─── Render ───────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      {/* ── Color Schemes ──────────────────────────────────────────────── */}
      <SettingsGroup
        title="Color Schemes"
        icon={<Palette className="h-4 w-4" />}
      >
        <ColorSchemeSelector
          currentColors={theme.colors}
          onSelect={applyScheme}
        />

        <Separator className="my-2" />

        {/* Per-color pickers */}
        <div className="space-y-3">
          {COLOR_LABELS.map(({ key, label, description }) => (
            <div key={key} className="space-y-1">
              <Label className="text-xs text-muted-foreground">
                {label}
                <span className="sr-only"> — {description}</span>
              </Label>
              <ColorPicker
                value={theme.colors[key]}
                onChange={(v) => updateColor(key, v)}
              />
            </div>
          ))}
        </div>
      </SettingsGroup>

      {/* ── Typography ─────────────────────────────────────────────────── */}
      <SettingsGroup
        title="Typography"
        icon={<Type className="h-4 w-4" />}
      >
        {/* Preset quick-switch */}
        <TypographyPresetSelector
          currentTypography={theme.typography}
          onSelect={(settings) => updateTheme({ typography: { ...theme.typography, ...settings } })}
        />

        <Separator className="my-2" />

        {/* Body font */}
        <div className="space-y-1.5">
          <Label className="text-xs">Body Font</Label>
          <Select
            value={theme.typography.fontFamily}
            onValueChange={(v) =>
              updateTheme({
                typography: {
                  ...theme.typography,
                  fontFamily: v as FontFamily,
                },
              })
            }
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FONT_OPTIONS.map((f) => (
                <SelectItem key={f.value} value={f.value}>
                  {f.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Heading font */}
        <div className="space-y-1.5">
          <Label className="text-xs">Heading Font</Label>
          <Select
            value={theme.typography.headingFontFamily ?? theme.typography.fontFamily}
            onValueChange={(v) =>
              updateTheme({
                typography: {
                  ...theme.typography,
                  headingFontFamily: v as FontFamily,
                },
              })
            }
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FONT_OPTIONS.map((f) => (
                <SelectItem key={f.value} value={f.value}>
                  {f.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Base font size */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs">Base Size</Label>
            <Badge variant="outline" className="text-[10px] px-1.5 py-0">
              {theme.typography.baseFontSize}px
            </Badge>
          </div>
          <Slider
            min={12}
            max={20}
            step={1}
            value={[theme.typography.baseFontSize]}
            onValueChange={([v]) =>
              updateTheme({
                typography: { ...theme.typography, baseFontSize: v },
              })
            }
            aria-label="Base font size"
            aria-valuetext={`${theme.typography.baseFontSize} pixels`}
          />
        </div>

        {/* Heading scale */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs">Heading Scale</Label>
            <Badge variant="outline" className="text-[10px] px-1.5 py-0">
              {theme.typography.headingScale.toFixed(3)}
            </Badge>
          </div>
          <Slider
            min={1}
            max={1.5}
            step={0.025}
            value={[theme.typography.headingScale]}
            onValueChange={([v]) =>
              updateTheme({
                typography: { ...theme.typography, headingScale: v },
              })
            }
            aria-label="Heading scale"
            aria-valuetext={`${theme.typography.headingScale.toFixed(3)} ratio`}
          />
        </div>
      </SettingsGroup>

      {/* ── Layout ─────────────────────────────────────────────────────── */}
      <SettingsGroup
        title="Layout"
        icon={<Layout className="h-4 w-4" />}
        defaultOpen={false}
      >
        {/* Layout variant */}
        <div className="space-y-1.5">
          <Label className="text-xs">Page Layout</Label>
          <Select
            value={theme.layout}
            onValueChange={(v) =>
              updateTheme({ layout: v as LayoutVariant })
            }
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LAYOUT_OPTIONS.map((l) => (
                <SelectItem key={l.value} value={l.value}>
                  {l.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Border radius */}
        <div className="space-y-1.5">
          <Label className="text-xs">Border Radius</Label>
          <Select
            value={theme.borderRadius}
            onValueChange={(v) =>
              updateTheme({ borderRadius: v as ThemeSettings['borderRadius'] })
            }
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {BORDER_RADIUS_OPTIONS.map((r) => (
                <SelectItem key={r.value} value={r.value}>
                  {r.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </SettingsGroup>

      {/* ── Custom CSS ─────────────────────────────────────────────────── */}
      <SettingsGroup
        title="Custom CSS"
        icon={<Code2 className="h-4 w-4" />}
        defaultOpen={false}
      >
        <InlineCustomCSSEditor
          value={theme.customCSS ?? ''}
          onChange={(value) => updateTheme({ customCSS: value })}
        />
      </SettingsGroup>
    </div>
  );
}
