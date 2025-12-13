"use client";

/**
 * Theme Selector Component
 * 
 * Allows selecting theme templates and customizing colors.
 */

import { getAllThemeTemplates, getThemeTemplate } from "@/lib/storefront/theme-templates";
import type { ThemeSettings, ThemeTemplateId } from "@/lib/storefront/types";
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
  const templates = getAllThemeTemplates();

  const handleTemplateSelect = (templateId: ThemeTemplateId) => {
    const template = getThemeTemplate(templateId);
    onThemeChange({
      ...template.theme,
      customCSS: theme.customCSS, // Preserve custom CSS
    });
  };

  const handleColorChange = (key: keyof ThemeSettings["colors"], value: string) => {
    // Validate hex color
    if (!isValidHexColor(value)) return;
    
    onThemeChange({
      ...theme,
      colors: {
        ...theme.colors,
        [key]: value,
      },
    });
  };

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
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            {templates.map((template) => (
              <div key={template.id} className="relative">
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
                  {/* Selected indicator */}
                  {theme.templateId === template.id && (
                    <div className="absolute -top-2 -right-2 bg-primary text-primary-foreground rounded-full p-1">
                      <CheckCircle2 className="h-4 w-4" />
                    </div>
                  )}
                  
                  {/* Enhanced Theme Preview with gradient overlay */}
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
                    {/* Preview overlay with mock UI elements */}
                    <div className="absolute inset-0 flex items-end justify-center p-2 bg-gradient-to-t from-black/20 to-transparent">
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
            ))}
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
                    Font Family
                    <Info className="h-3 w-3 text-muted-foreground" />
                  </Label>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-sm">Choose the primary font for your storefront</p>
                </TooltipContent>
              </Tooltip>
              <Select
                value={theme.typography.fontFamily}
                onValueChange={(value) =>
                  onThemeChange({
                    ...theme,
                    typography: { ...theme.typography, fontFamily: value as ThemeSettings["typography"]["fontFamily"] },
                  })
                }
              >
                <SelectTrigger id="fontFamily">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="geist">Geist (Default)</SelectItem>
                  <SelectItem value="inter">Inter</SelectItem>
                  <SelectItem value="roboto">Roboto</SelectItem>
                  <SelectItem value="poppins">Poppins</SelectItem>
                  <SelectItem value="montserrat">Montserrat</SelectItem>
                  <SelectItem value="playfair">Playfair Display</SelectItem>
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
                    layout: value as ThemeSettings["layout"],
                  })
                }
              >
                <SelectTrigger id="layout">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="full-width">Full Width</SelectItem>
                  <SelectItem value="boxed">Boxed</SelectItem>
                  <SelectItem value="centered">Centered</SelectItem>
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
                  <SelectItem value="none">None (Sharp)</SelectItem>
                  <SelectItem value="sm">Small</SelectItem>
                  <SelectItem value="md">Medium</SelectItem>
                  <SelectItem value="lg">Large</SelectItem>
                  <SelectItem value="xl">Extra Large</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
