'use client';

/**
 * Theme Marketplace Panel
 * 
 * Browse, preview, and install theme templates.
 * Features:
 * - Theme gallery with preview cards
 * - Search and filtering
 * - One-click installation
 * - Theme metadata (author, version, description)
 */

import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { Badge } from '@/components/ui/badge';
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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { getAllThemeTemplates } from '@/lib/storefront/theme-templates';
import type { ThemeSettings, ThemeTemplateId } from '@/lib/storefront/types';
import { 
  Search, 
  Download, 
  Star, 
  Check, 
  Package,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface ThemeMarketplacePanelProps {
  currentTheme: ThemeSettings;
  onApplyTheme: (theme: ThemeSettings) => void;
}

type ThemeCategory = 'all' | 'popular' | 'modern' | 'classic' | 'minimal';

// Deterministic mock marketplace metadata keyed by template ID
const MOCK_STATS: Record<string, { downloads: number; rating: number }> = {
  modern: { downloads: 850, rating: 4.8 },
  classic: { downloads: 720, rating: 4.6 },
  bold: { downloads: 540, rating: 4.7 },
  elegant: { downloads: 980, rating: 4.9 },
  minimal: { downloads: 630, rating: 4.5 },
  boutique: { downloads: 410, rating: 4.7 },
};

export function ThemeMarketplacePanel({ currentTheme, onApplyTheme }: ThemeMarketplacePanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ThemeCategory>('all');
  const [sortBy, setSortBy] = useState<'name' | 'popular' | 'recent'>('popular');
  
  const templates = getAllThemeTemplates();

  const enhancedThemes = useMemo(() => {
    return templates.map((template) => {
      const stats = MOCK_STATS[template.id] ?? { downloads: 100, rating: 4.5 };
      return {
        ...template,
        author: 'StormCom',
        version: '1.0.0',
        downloads: stats.downloads,
        rating: stats.rating,
        category: getCategoryForTheme(template.id),
        tags: getTagsForTheme(template.id),
        previewImage: `/theme-previews/${template.id}.png`,
      };
    });
  }, [templates]);
  
  // Filter themes based on search and category
  const filteredThemes = useMemo(() => {
    let filtered = enhancedThemes;
    
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((theme) =>
        theme.name.toLowerCase().includes(query) ||
        theme.description.toLowerCase().includes(query) ||
        theme.tags.some((tag) => tag.toLowerCase().includes(query))
      );
    }
    
    // Category filter
    if (selectedCategory !== 'all') {
      filtered = filtered.filter((theme) => theme.category === selectedCategory);
    }
    
    // Sort
    if (sortBy === 'name') {
      filtered.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'popular') {
      filtered.sort((a, b) => b.downloads - a.downloads);
    } else if (sortBy === 'recent') {
      // Keep original order for recent
    }
    
    return filtered;
  }, [enhancedThemes, searchQuery, selectedCategory, sortBy]);
  
  const handleInstallTheme = (templateId: ThemeTemplateId) => {
    const template = templates.find((t) => t.id === templateId);
    if (!template) return;
    
    onApplyTheme({
      ...template.theme,
      customCSS: currentTheme.customCSS, // Preserve custom CSS
    });
    
    toast.success(`${template.name} theme installed successfully`);
  };
  
  const isCurrentTheme = (templateId: ThemeTemplateId) => {
    return currentTheme.templateId === templateId;
  };
  
  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-4 border-b space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Theme Marketplace</h2>
          <p className="text-sm text-muted-foreground">
            Browse and install professional themes for your store
          </p>
        </div>
        
        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search themes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          
          <Select value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
            <SelectTrigger className="w-full sm:w-[140px]">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="popular">Most Popular</SelectItem>
              <SelectItem value="recent">Recently Added</SelectItem>
              <SelectItem value="name">Name (A-Z)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        {/* Category Tabs */}
        <Tabs value={selectedCategory} onValueChange={(v) => setSelectedCategory(v as ThemeCategory)}>
          <TabsList className="w-full">
            <TabsTrigger value="all" className="flex-1">All</TabsTrigger>
            <TabsTrigger value="popular" className="flex-1">Popular</TabsTrigger>
            <TabsTrigger value="modern" className="flex-1">Modern</TabsTrigger>
            <TabsTrigger value="classic" className="flex-1">Classic</TabsTrigger>
            <TabsTrigger value="minimal" className="flex-1">Minimal</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      
      {/* Theme Grid */}
      <ScrollArea className="flex-1">
        <div className="p-6">
          {filteredThemes.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Package className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No themes found</h3>
              <p className="text-sm text-muted-foreground">
                Try adjusting your search or filters
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredThemes.map((theme) => (
                <Card 
                  key={theme.id} 
                  className={cn(
                    "group relative overflow-hidden transition-all hover:shadow-lg",
                    isCurrentTheme(theme.id) && "ring-2 ring-primary"
                  )}
                >
                  {/* Preview Image */}
                  <div className="aspect-video bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-900 relative overflow-hidden">
                    {/* Theme color swatches as preview */}
                    <div className="absolute inset-0 flex items-center justify-center p-8">
                      <div className="grid grid-cols-3 gap-2 w-full max-w-xs">
                        <div 
                          className="aspect-square rounded-lg shadow-md"
                          style={{ backgroundColor: theme.theme.colors.primary }}
                        />
                        <div 
                          className="aspect-square rounded-lg shadow-md"
                          style={{ backgroundColor: theme.theme.colors.secondary }}
                        />
                        <div 
                          className="aspect-square rounded-lg shadow-md"
                          style={{ backgroundColor: theme.theme.colors.accent }}
                        />
                      </div>
                    </div>
                    
                    {/* Overlay with quick actions */}
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <Button 
                        size="sm" 
                        onClick={() => handleInstallTheme(theme.id)}
                        disabled={isCurrentTheme(theme.id)}
                      >
                        {isCurrentTheme(theme.id) ? (
                          <>
                            <Check className="h-4 w-4 mr-2" />
                            Active
                          </>
                        ) : (
                          <>
                            <Download className="h-4 w-4 mr-2" />
                            Install
                          </>
                        )}
                      </Button>
                    </div>
                    
                    {/* Current theme badge */}
                    {isCurrentTheme(theme.id) && (
                      <Badge className="absolute top-3 right-3 bg-primary">
                        <Check className="h-3 w-3 mr-1" />
                        Active
                      </Badge>
                    )}
                  </div>
                  
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-base truncate">{theme.name}</CardTitle>
                        <CardDescription className="text-xs">
                          by {theme.author} • v{theme.version}
                        </CardDescription>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground shrink-0">
                        <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                        {theme.rating.toFixed(1)}
                      </div>
                    </div>
                  </CardHeader>
                  
                  <CardContent className="pb-3">
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                      {theme.description}
                    </p>
                    
                    {/* Tags */}
                    <div className="flex flex-wrap gap-1.5">
                      {theme.tags.map((tag) => (
                        <Badge key={tag} variant="secondary" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                  
                  <CardFooter className="pt-3 border-t">
                    <div className="flex items-center justify-between w-full text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Download className="h-3 w-3" />
                        {theme.downloads.toLocaleString()} installs
                      </span>
                      
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleInstallTheme(theme.id)}
                        disabled={isCurrentTheme(theme.id)}
                      >
                        {isCurrentTheme(theme.id) ? 'Active' : 'Install'}
                      </Button>
                    </div>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

// Helper functions
function getCategoryForTheme(id: ThemeTemplateId): ThemeCategory {
  const categories: Record<ThemeTemplateId, ThemeCategory> = {
    modern: 'modern',
    classic: 'classic',
    bold: 'popular',
    elegant: 'popular',
    minimal: 'minimal',
    boutique: 'modern',
  };
  return categories[id] || 'all';
}

function getTagsForTheme(id: ThemeTemplateId): string[] {
  const tags: Record<ThemeTemplateId, string[]> = {
    modern: ['Clean', 'Minimal', 'Professional'],
    classic: ['Traditional', 'Warm', 'Trustworthy'],
    bold: ['Vibrant', 'Eye-catching', 'Modern'],
    elegant: ['Luxury', 'Sophisticated', 'Premium'],
    minimal: ['Ultra-clean', 'Simple', 'Apple-inspired'],
    boutique: ['Playful', 'Friendly', 'Small Business'],
  };
  return tags[id] || [];
}
