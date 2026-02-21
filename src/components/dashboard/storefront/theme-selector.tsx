"use client";

/**
 * Theme Selector Component
 * 
 * Allows selecting theme templates and customizing colors.
 */

import { getAllThemeTemplates, getThemeTemplate, getV2Templates, getLegacyTemplates } from "@/lib/storefront/theme-templates";
import { FONT_FAMILIES, LAYOUT_META, RADIUS_OPTIONS } from "@/lib/storefront/theme-catalog";
import type { ThemeSettings, ThemeTemplateId, FontFamily, LayoutVariant } from "@/lib/storefront/types";
import { isValidHexColor } from "@/lib/storefront/defaults";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Info, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface ThemeSelectorProps {
  theme: ThemeSettings;
  onThemeChange: (theme: ThemeSettings) => void;
}

export function ThemeSelector({ theme, onThemeChange }: ThemeSelectorProps) {
  const v2Templates = getV2Templates();
  const legacyTemplates = getLegacyTemplates();

  const handleTemplateSelect = (templateId: ThemeTemplateId) => {
    const template = getThemeTemplate(templateId);
    onThemeChange({
      ...template.theme,
      customCSS: theme.customCSS, // Preserve custom CSS
    });
  };

  const handleColorChange = (key: keyof ThemeSettings["colors"], value: string) => {
    if (!isValidHexColor(value)) return;
    
    onThemeChange({
      ...theme,
      colors: {
        ...theme.colors,
        [key]: value,
      },
    });
  };

  const TemplateCard = ({ template }: { template: ReturnType<typeof getAllThemeTemplates>[number] }) => (
    <div className="relative">
      <RadioGroupItem
        value={template.id}
        id={template.id}
        className="sr-only"
      />
      <Label
        htmlFor={template.id}
        className={cn(
          "relative flex flex-col items-center gap-3 rounded-lg border-2 p-4 cursor-pointer transition-all hover:border-primary/50 hover:shadow-md",
          theme.templateId === template.id
            ? "border-primary bg-primary/5 shadow-sm"
            : "border-muted hover:bg-muted/50"
        )}
      >
        {theme.templateId === template.id && (
          <div className="absolute -top-2 -right-2 bg-primary text-primary-foreground rounded-full p-1">
            <CheckCircle2 className="h-4 w-4" />
          </div>
        )}
        
        <div className="w-full h-20 rounded-md overflow-hidden relative">
          <div className="absolute inset-0 flex">
            <div
              className="flex-1 transition-all"
              style={{ backgroundColor: template.theme.colors.primary }}
            />
            <div
              className="flex-1 transition-all"
              style={{ backgroundColor: template.theme.colors.secondary }}
            />
            <div
              className="flex-1 transition-all"
              style={{ backgroundColor: template.theme.colors.accent }}
            />
          </div>
          <div className="absolute inset-0 flex items-end justify-center p-2 bg-linear-to-t from-black/20 to-transparent">
            <div className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <div 
                  key={i} 
                  className="w-1.5 h-1.5 rounded-full bg-white/60"
                />
              ))}
            </div>
          </div>
        </div>
        
        <div className="text-center w-full">
          <p className="font-medium text-sm">{template.name}</p>
          <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
            {template.description}
          </p>
        </div>
      </Label>
    </div>
  );

  return (
    <TooltipProvider>
      <div className="space-y-8">
        {/* Theme Templates - Enhanced with better visuals */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label className="text-base font-semibold">Theme Template</Label>
            <Tooltip>
              <TooltipTrigger asChild>
                <button 
                  type="button"
                  className="text-muted-foreground hover:text-foreground"
                  aria-label="Theme template information"
                >
                  <Info className="h-4 w-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent>
                <p className="max-w-xs text-sm">
                  Choose a pre-designed theme template. You can customize colors, 
                  fonts, and layout after selecting a template.
                </p>
              </TooltipContent>
            </Tooltip>
          </div>
          <RadioGroup
            value={theme.templateId}
            onValueChange={(value) => handleTemplateSelect(value as ThemeTemplateId)}
            className="space-y-6"
          >
            {/* Modern v2 themes */}
            <fieldset className="space-y-3">
              <legend className="text-sm font-semibold text-primary flex items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                  New
                </span>
                Modern Themes
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {v2Templates.map((template) => (
                  <TemplateCard key={template.id} template={template} />
                ))}
              </div>
            </fieldset>

            {/* Classic / Legacy themes */}
            <fieldset className="space-y-3">
              <legend className="text-sm font-semibold text-muted-foreground">
                Classic Themes
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {legacyTemplates.map((template) => (
                  <TemplateCard key={template.id} template={template} />
                ))}
              </div>
            </fieldset>
          </RadioGroup>
        </div>

        {/* Color Customization - Enhanced with tooltips */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label className="text-base font-semibold">Custom Colors</Label>
            <Tooltip>
              <TooltipTrigger asChild>
                <button 
                  type="button"
                  className="text-muted-foreground hover:text-foreground"
                  aria-label="Custom colors information"
                >
                  <Info className="h-4 w-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent>
                <p className="max-w-xs text-sm">
                  Customize colors for your storefront. Changes are applied in real-time 
                  after saving. Use hex color codes (e.g., #FF5733).
                </p>
              </TooltipContent>
            </Tooltip>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { key: "primary", label: "Primary", description: "Main brand color for buttons and links" },
              { key: "secondary", label: "Secondary", description: "Supporting color for accents" },
              { key: "accent", label: "Accent", description: "Highlight color for special elements" },
              { key: "background", label: "Background", description: "Main background color" },
              { key: "foreground", label: "Foreground", description: "Main text color" },
              { key: "muted", label: "Muted", description: "Subtle background for cards and sections" },
            ].map(({ key, label, description }) => (
              <div key={key} className="space-y-2">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Label htmlFor={`color-${key}`} className="text-sm flex items-center gap-1 cursor-help">
                      {label}
                      <Info className="h-3 w-3 text-muted-foreground" />
                    </Label>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-sm">{description}</p>
                  </TooltipContent>
                </Tooltip>
                <div className="flex gap-2">
                  <div className="relative">
                    <Input
                      type="color"
                      id={`color-${key}`}
                      value={theme.colors[key as keyof ThemeSettings["colors"]]}
                      onChange={(e) =>
                        handleColorChange(
                          key as keyof ThemeSettings["colors"],
                          e.target.value
                        )
                      }
                      className="w-14 h-10 p-1 cursor-pointer rounded-md border-2"
                    />
                  </div>
                  <Input
                    type="text"
                    value={theme.colors[key as keyof ThemeSettings["colors"]]}
                    onChange={(e) =>
                      handleColorChange(
                        key as keyof ThemeSettings["colors"],
                        e.target.value
                      )
                    }
                    className="flex-1 font-mono text-sm"
                    placeholder="#000000"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Typography & Layout */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label className="text-base font-semibold">Typography & Layout</Label>
            <Tooltip>
              <TooltipTrigger asChild>
                <button 
                  type="button"
                  className="text-muted-foreground hover:text-foreground"
                  aria-label="Typography and layout information"
                >
                  <Info className="h-4 w-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent>
                <p className="max-w-xs text-sm">
                  Customize fonts and layout style to match your brand identity.
                </p>
              </TooltipContent>
            </Tooltip>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Label htmlFor="fontFamily" className="flex items-center gap-1 cursor-help">
                    Body Font
                    <Info className="h-3 w-3 text-muted-foreground" />
                  </Label>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-sm">Primary font used for body text</p>
                </TooltipContent>
              </Tooltip>
              <Select
                value={theme.typography.fontFamily}
                onValueChange={(value) =>
                  onThemeChange({
                    ...theme,
                    typography: { ...theme.typography, fontFamily: value as FontFamily },
                  })
                }
              >
                <SelectTrigger id="fontFamily">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FONT_FAMILIES.map(([value, meta]) => (
                    <SelectItem key={value} value={value}>
                      {meta.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Label htmlFor="headingFontFamily" className="flex items-center gap-1 cursor-help">
                    Heading Font
                    <Info className="h-3 w-3 text-muted-foreground" />
                  </Label>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-sm">Font used for headings (h1–h6). Falls back to body font when not set.</p>
                </TooltipContent>
              </Tooltip>
              <Select
                value={theme.typography.headingFontFamily ?? theme.typography.fontFamily}
                onValueChange={(value) =>
                  onThemeChange({
                    ...theme,
                    typography: { ...theme.typography, headingFontFamily: value as FontFamily },
                  })
                }
              >
                <SelectTrigger id="headingFontFamily">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FONT_FAMILIES.map(([value, meta]) => (
                    <SelectItem key={value} value={value}>
                      {meta.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Label htmlFor="layout" className="flex items-center gap-1 cursor-help">
                    Layout Style
                    <Info className="h-3 w-3 text-muted-foreground" />
                  </Label>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-sm">Control the width and alignment of your content</p>
                </TooltipContent>
              </Tooltip>
              <Select
                value={theme.layout}
                onValueChange={(value) =>
                  onThemeChange({
                    ...theme,
                    layout: value as LayoutVariant,
                  })
                }
              >
                <SelectTrigger id="layout">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.entries(LAYOUT_META) as Array<[LayoutVariant, { label: string }]>).map(
                    ([value, meta]) => (
                      <SelectItem key={value} value={value}>
                        {meta.label}
                      </SelectItem>
                    ),
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Label htmlFor="borderRadius" className="flex items-center gap-1 cursor-help">
                    Border Radius
                    <Info className="h-3 w-3 text-muted-foreground" />
                  </Label>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-sm">Roundness of buttons, cards, and images</p>
                </TooltipContent>
              </Tooltip>
              <Select
                value={theme.borderRadius}
                onValueChange={(value) =>
                  onThemeChange({
                    ...theme,
                    borderRadius: value as ThemeSettings["borderRadius"],
                  })
                }
              >
                <SelectTrigger id="borderRadius">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {RADIUS_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
