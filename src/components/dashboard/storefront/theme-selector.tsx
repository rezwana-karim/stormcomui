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
    <div className="space-y-8">
      {/* Theme Templates */}
      <div className="space-y-4">
        <Label className="text-base font-semibold">Theme Template</Label>
        <RadioGroup
          value={theme.templateId}
          onValueChange={(value) => handleTemplateSelect(value as ThemeTemplateId)}
          className="grid grid-cols-2 md:grid-cols-4 gap-4"
        >
          {templates.map((template) => (
            <div key={template.id}>
              <RadioGroupItem
                value={template.id}
                id={template.id}
                className="sr-only"
              />
              <Label
                htmlFor={template.id}
                className={cn(
                  "flex flex-col items-center gap-3 rounded-lg border-2 p-4 cursor-pointer transition-all hover:border-primary/50",
                  theme.templateId === template.id
                    ? "border-primary bg-primary/5"
                    : "border-muted"
                )}
              >
                {/* Theme Preview Swatch */}
                <div className="w-full h-16 rounded-md overflow-hidden flex">
                  <div
                    className="flex-1"
                    style={{ backgroundColor: template.theme.colors.primary }}
                  />
                  <div
                    className="flex-1"
                    style={{ backgroundColor: template.theme.colors.secondary }}
                  />
                  <div
                    className="flex-1"
                    style={{ backgroundColor: template.theme.colors.accent }}
                  />
                </div>
                <div className="text-center">
                  <p className="font-medium">{template.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {template.description}
                  </p>
                </div>
              </Label>
            </div>
          ))}
        </RadioGroup>
      </div>

      {/* Color Customization */}
      <div className="space-y-4">
        <Label className="text-base font-semibold">Colors</Label>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {[
            { key: "primary", label: "Primary" },
            { key: "secondary", label: "Secondary" },
            { key: "accent", label: "Accent" },
            { key: "background", label: "Background" },
            { key: "foreground", label: "Foreground" },
            { key: "muted", label: "Muted" },
          ].map(({ key, label }) => (
            <div key={key} className="space-y-2">
              <Label htmlFor={`color-${key}`} className="text-sm">
                {label}
              </Label>
              <div className="flex gap-2">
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
                  className="w-12 h-10 p-1 cursor-pointer"
                />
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

      {/* Typography */}
      <div className="space-y-4">
        <Label className="text-base font-semibold">Typography</Label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="fontFamily">Font Family</Label>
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
            <Label htmlFor="layout">Layout</Label>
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
            <Label htmlFor="borderRadius">Border Radius</Label>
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
  );
}
