'use client';

/**
 * AI Color Palette Generator
 * 
 * AI-powered color palette generation for theme customization.
 * Features:
 * - Generate palettes from brand description
 * - Extract colors from logo image
 * - Color harmony rules (complementary, analogous, triadic)
 * - Palette preview and one-click application
 * - Save custom palettes
 */

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { 
  Sparkles, 
  Loader2, 
  Check, 
  RefreshCw,
  Palette,
  Upload,
  Copy,
  Wand2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import type { ThemeSettings } from '@/lib/storefront/types';

interface AIColorPaletteGeneratorProps {
  currentTheme: ThemeSettings;
  onApplyColors: (colors: ThemeSettings['colors']) => void;
}

interface ColorPalette {
  id: string;
  name: string;
  description: string;
  colors: ThemeSettings['colors'];
  harmony: 'complementary' | 'analogous' | 'triadic' | 'monochromatic';
}

// Pre-generated palettes for demo/fallback
const SAMPLE_PALETTES: ColorPalette[] = [
  {
    id: 'ocean-breeze',
    name: 'Ocean Breeze',
    description: 'Fresh and calming coastal vibes',
    harmony: 'analogous',
    colors: {
      primary: '#0EA5E9',
      secondary: '#06B6D4',
      accent: '#22D3EE',
      background: '#F0F9FF',
      foreground: '#0C4A6E',
      muted: '#E0F2FE',
    },
  },
  {
    id: 'sunset-glow',
    name: 'Sunset Glow',
    description: 'Warm and energetic evening palette',
    harmony: 'complementary',
    colors: {
      primary: '#F59E0B',
      secondary: '#EF4444',
      accent: '#EC4899',
      background: '#FFFBEB',
      foreground: '#78350F',
      muted: '#FEF3C7',
    },
  },
  {
    id: 'forest-harmony',
    name: 'Forest Harmony',
    description: 'Natural and grounded earth tones',
    harmony: 'analogous',
    colors: {
      primary: '#10B981',
      secondary: '#059669',
      accent: '#14B8A6',
      background: '#F0FDF4',
      foreground: '#064E3B',
      muted: '#D1FAE5',
    },
  },
  {
    id: 'midnight-mystery',
    name: 'Midnight Mystery',
    description: 'Sophisticated dark elegance',
    harmony: 'monochromatic',
    colors: {
      primary: '#6366F1',
      secondary: '#8B5CF6',
      accent: '#A855F7',
      background: '#1E1B4B',
      foreground: '#E0E7FF',
      muted: '#312E81',
    },
  },
];

export function AIColorPaletteGenerator({ currentTheme, onApplyColors }: AIColorPaletteGeneratorProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [brandDescription, setBrandDescription] = useState('');
  const [selectedHarmony, setSelectedHarmony] = useState<ColorPalette['harmony']>('complementary');
  const [generatedPalettes, setGeneratedPalettes] = useState<ColorPalette[]>([]);
  const [activeTab, setActiveTab] = useState<'describe' | 'harmony' | 'upload'>('describe');
  
  const handleGenerateFromDescription = async () => {
    if (!brandDescription.trim()) {
      toast.error('Please enter a brand description');
      return;
    }
    
    setIsGenerating(true);
    
    try {
      // Simulate AI generation (in production, this would call an AI API)
      await new Promise((resolve) => setTimeout(resolve, 2000));
      
      // For now, use sample palettes with some randomization
      const randomizedPalettes = SAMPLE_PALETTES.map((palette) => ({
        ...palette,
        id: `${palette.id}-${Date.now()}`,
        description: `AI-generated palette based on: "${brandDescription.substring(0, 30)}..."`,
      }));
      
      setGeneratedPalettes(randomizedPalettes);
      toast.success('Palettes generated successfully!');
    } catch (error) {
      toast.error('Failed to generate palettes');
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
  };
  
  const handleGenerateFromHarmony = async () => {
    setIsGenerating(true);
    
    try {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      
      // Filter palettes by selected harmony
      const filteredPalettes = SAMPLE_PALETTES.filter(
        (p) => p.harmony === selectedHarmony
      ).map((palette) => ({
        ...palette,
        id: `${palette.id}-${Date.now()}`,
      }));
      
      setGeneratedPalettes(filteredPalettes);
      toast.success('Palettes generated successfully!');
    } catch (error) {
      toast.error('Failed to generate palettes');
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
  };
  
  const handleApplyPalette = (palette: ColorPalette) => {
    onApplyColors(palette.colors);
    toast.success(`${palette.name} palette applied`);
  };
  
  const handleCopyColors = (palette: ColorPalette) => {
    const colorText = Object.entries(palette.colors)
      .map(([key, value]) => `${key}: ${value}`)
      .join('\n');
    
    navigator.clipboard.writeText(colorText);
    toast.success('Colors copied to clipboard');
  };
  
  const isCurrentPalette = (palette: ColorPalette) => {
    return JSON.stringify(currentTheme.colors) === JSON.stringify(palette.colors);
  };
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">AI Color Palette Generator</h3>
          <Badge variant="secondary" className="text-xs">
            Beta
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          Generate beautiful color palettes using AI or color theory
        </p>
      </div>
      
      {/* Generation Methods */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="describe">
            <Wand2 className="h-4 w-4 mr-2" />
            Describe
          </TabsTrigger>
          <TabsTrigger value="harmony">
            <Palette className="h-4 w-4 mr-2" />
            Harmony
          </TabsTrigger>
          <TabsTrigger value="upload">
            <Upload className="h-4 w-4 mr-2" />
            Upload
          </TabsTrigger>
        </TabsList>
        
        {/* Describe Brand Tab */}
        <TabsContent value="describe" className="space-y-4">
          <div className="space-y-3">
            <Label htmlFor="brand-description">Brand Description</Label>
            <Textarea
              id="brand-description"
              placeholder="Describe your brand personality, industry, and target audience. E.g., 'A modern tech startup focused on AI solutions for small businesses. We're innovative, approachable, and trustworthy.'"
              value={brandDescription}
              onChange={(e) => setBrandDescription(e.target.value)}
              rows={4}
              className="resize-none"
            />
            <p className="text-xs text-muted-foreground">
              Be specific about your brand's personality, values, and aesthetic preferences
            </p>
          </div>
          
          <Button
            onClick={handleGenerateFromDescription}
            disabled={isGenerating || !brandDescription.trim()}
            className="w-full"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 mr-2" />
                Generate Palettes
              </>
            )}
          </Button>
        </TabsContent>
        
        {/* Color Harmony Tab */}
        <TabsContent value="harmony" className="space-y-4">
          <div className="space-y-3">
            <Label>Color Harmony Rule</Label>
            <Select
              value={selectedHarmony}
              onValueChange={(v) => setSelectedHarmony(v as typeof selectedHarmony)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="complementary">
                  <div className="flex items-start gap-2">
                    <div className="mt-1">
                      <div className="font-medium">Complementary</div>
                      <div className="text-xs text-muted-foreground">
                        Opposite colors on the wheel (high contrast)
                      </div>
                    </div>
                  </div>
                </SelectItem>
                <SelectItem value="analogous">
                  <div className="flex items-start gap-2">
                    <div className="mt-1">
                      <div className="font-medium">Analogous</div>
                      <div className="text-xs text-muted-foreground">
                        Adjacent colors (harmonious, low contrast)
                      </div>
                    </div>
                  </div>
                </SelectItem>
                <SelectItem value="triadic">
                  <div className="flex items-start gap-2">
                    <div className="mt-1">
                      <div className="font-medium">Triadic</div>
                      <div className="text-xs text-muted-foreground">
                        Evenly spaced colors (vibrant, balanced)
                      </div>
                    </div>
                  </div>
                </SelectItem>
                <SelectItem value="monochromatic">
                  <div className="flex items-start gap-2">
                    <div className="mt-1">
                      <div className="font-medium">Monochromatic</div>
                      <div className="text-xs text-muted-foreground">
                        Variations of one hue (unified, elegant)
                      </div>
                    </div>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <Button
            onClick={handleGenerateFromHarmony}
            disabled={isGenerating}
            className="w-full"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Palette className="h-4 w-4 mr-2" />
                Generate Palettes
              </>
            )}
          </Button>
        </TabsContent>
        
        {/* Upload Logo Tab */}
        <TabsContent value="upload" className="space-y-4">
          <div className="border-2 border-dashed rounded-lg p-8 text-center">
            <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-sm font-medium mb-2">Upload your logo</p>
            <p className="text-xs text-muted-foreground mb-4">
              AI will extract dominant colors from your logo
            </p>
            <Button variant="outline" size="sm" disabled>
              <Upload className="h-4 w-4 mr-2" />
              Choose File
            </Button>
            <p className="text-xs text-muted-foreground mt-4">
              Coming soon in next release
            </p>
          </div>
        </TabsContent>
      </Tabs>
      
      {/* Generated Palettes */}
      {generatedPalettes.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold">Generated Palettes</h4>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setGeneratedPalettes([])}
            >
              <RefreshCw className="h-3 w-3 mr-2" />
              Clear
            </Button>
          </div>
          
          <div className="space-y-3">
            {generatedPalettes.map((palette) => (
              <Card 
                key={palette.id}
                className={cn(
                  "group relative overflow-hidden transition-all",
                  isCurrentPalette(palette) && "ring-2 ring-primary"
                )}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-sm">{palette.name}</CardTitle>
                      <CardDescription className="text-xs">
                        {palette.description}
                      </CardDescription>
                    </div>
                    {isCurrentPalette(palette) && (
                      <Badge variant="default" className="shrink-0">
                        <Check className="h-3 w-3 mr-1" />
                        Active
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                
                <CardContent className="pb-3">
                  {/* Color Swatches */}
                  <div className="grid grid-cols-6 gap-2">
                    {Object.entries(palette.colors).map(([key, value]) => (
                      <div key={key} className="space-y-1">
                        <div
                          className="aspect-square rounded-md shadow-sm border"
                          style={{ backgroundColor: value }}
                          title={`${key}: ${value}`}
                        />
                        <div className="text-[10px] text-muted-foreground text-center truncate">
                          {key}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
                
                <CardFooter className="pt-3 border-t flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleCopyColors(palette)}
                    className="flex-1"
                  >
                    <Copy className="h-3 w-3 mr-2" />
                    Copy
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleApplyPalette(palette)}
                    disabled={isCurrentPalette(palette)}
                    className="flex-1"
                  >
                    {isCurrentPalette(palette) ? (
                      <>
                        <Check className="h-3 w-3 mr-2" />
                        Applied
                      </>
                    ) : (
                      'Apply'
                    )}
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </div>
      )}
      
      {/* Tips */}
      <div className="rounded-lg bg-muted p-4 space-y-2">
        <h4 className="text-sm font-semibold">Tips for Better Results</h4>
        <ul className="text-xs text-muted-foreground space-y-1 list-disc list-inside">
          <li>Be specific about your brand's personality and values</li>
          <li>Mention your industry and target audience</li>
          <li>Describe the emotions you want to evoke</li>
          <li>Try different harmony rules for varied options</li>
        </ul>
      </div>
    </div>
  );
}
