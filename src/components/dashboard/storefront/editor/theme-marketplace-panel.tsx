'use client';

/**
 * Theme Marketplace Panel
 *
 * Browse, preview, and install theme templates with industry filtering.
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
import { getIndustryLabel, getTemplateStats } from '@/lib/storefront/theme-catalog';
import type { ThemeSettings, ThemeTemplateId, IndustryCategory } from '@/lib/storefront/types';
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

type FilterCategory = 'all' | IndustryCategory;

export function ThemeMarketplacePanel({
  currentTheme,
  onApplyTheme,
}: ThemeMarketplacePanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<FilterCategory>('all');
  const [sortBy, setSortBy] = useState<'popular' | 'rating' | 'name'>('popular');

  const templates = useMemo(() => getAllThemeTemplates(), []);

  const availableCategories = useMemo(() => {
    const cats = new Set(templates.map((t) => t.industry));
    return Array.from(cats) as IndustryCategory[];
  }, [templates]);

  const filteredThemes = useMemo(() => {
    let filtered = templates.map((t) => {
      const stats = getTemplateStats(t.id);
      return { ...t, downloads: stats.downloads, rating: stats.rating };
    });

    if (selectedCategory !== 'all') {
      filtered = filtered.filter((t) => t.industry === selectedCategory);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.tags.some((tag) => tag.toLowerCase().includes(q)),
      );
    }

    switch (sortBy) {
      case 'popular':
        filtered.sort((a, b) => b.downloads - a.downloads);
        break;
      case 'rating':
        filtered.sort((a, b) => b.rating - a.rating);
        break;
      case 'name':
        filtered.sort((a, b) => a.name.localeCompare(b.name));
        break;
    }

    return filtered;
  }, [templates, selectedCategory, searchQuery, sortBy]);

  const handleInstallTheme = (templateId: ThemeTemplateId) => {
    const template = templates.find((t) => t.id === templateId);
    if (!template) return;

    onApplyTheme({
      ...template.theme,
      customCSS: currentTheme.customCSS,
    });

    toast.success(`${template.name} theme installed`);
  };

  const isActive = (templateId: ThemeTemplateId) =>
    currentTheme.templateId === templateId;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-4 border-b space-y-4">
        <div>
          <h2 className="text-lg font-semibold" id="marketplace-heading">
            Theme Marketplace
          </h2>
          <p className="text-sm text-muted-foreground">
            Browse and install professional themes for your store
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              placeholder="Search themes…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
              aria-label="Search themes"
            />
          </div>

          <Select
            value={sortBy}
            onValueChange={(v) => setSortBy(v as typeof sortBy)}
          >
            <SelectTrigger className="w-full sm:w-[150px]" aria-label="Sort themes">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="popular">Most Popular</SelectItem>
              <SelectItem value="rating">Highest Rated</SelectItem>
              <SelectItem value="name">Name (A-Z)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Industry Tabs */}
        <Tabs
          value={selectedCategory}
          onValueChange={(v) => setSelectedCategory(v as FilterCategory)}
        >
          <TabsList className="w-full flex-wrap h-auto gap-1 p-1">
            <TabsTrigger value="all" className="shrink-0">
              All
            </TabsTrigger>
            {availableCategories.map((cat) => (
              <TabsTrigger key={cat} value={cat} className="shrink-0">
                {getIndustryLabel(cat)}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {/* Theme Grid */}
      <ScrollArea className="flex-1">
        <div className="p-6" role="region" aria-labelledby="marketplace-heading">
          {filteredThemes.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Package className="h-12 w-12 text-muted-foreground mb-4" aria-hidden="true" />
              <h3 className="text-lg font-semibold mb-2">No themes found</h3>
              <p className="text-sm text-muted-foreground">
                Try adjusting your search or filters
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredThemes.map((theme) => {
                const active = isActive(theme.id);
                return (
                  <Card
                    key={theme.id}
                    className={cn(
                      'group relative overflow-hidden transition-all hover:shadow-lg',
                      active && 'ring-2 ring-primary',
                    )}
                  >
                    {/* Color Swatch Preview */}
                    <div className="aspect-video bg-linear-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-900 relative overflow-hidden">
                      <div className="absolute inset-0 flex items-center justify-center p-8">
                        <div
                          className="grid grid-cols-3 gap-2 w-full max-w-xs"
                          aria-hidden="true"
                        >
                          {[
                            theme.theme.colors.primary,
                            theme.theme.colors.secondary,
                            theme.theme.colors.accent,
                          ].map((color, i) => (
                            <div
                              key={i}
                              className="aspect-square rounded-lg shadow-md"
                              style={{ backgroundColor: color }}
                            />
                          ))}
                        </div>
                      </div>

                      {/* Hover overlay */}
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleInstallTheme(theme.id)}
                          disabled={active}
                          aria-label={
                            active
                              ? `${theme.name} is the active theme`
                              : `Install ${theme.name} theme`
                          }
                        >
                          {active ? (
                            <>
                              <Check className="h-4 w-4 mr-2" aria-hidden="true" />
                              Active
                            </>
                          ) : (
                            <>
                              <Download className="h-4 w-4 mr-2" aria-hidden="true" />
                              Install
                            </>
                          )}
                        </Button>
                      </div>

                      {active && (
                        <Badge className="absolute top-3 right-3 bg-primary">
                          <Check className="h-3 w-3 mr-1" aria-hidden="true" />
                          Active
                        </Badge>
                      )}
                    </div>

                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <CardTitle className="text-base truncate">
                            {theme.name}
                          </CardTitle>
                          <CardDescription className="text-xs">
                            by StormCom •{' '}
                            {getIndustryLabel(theme.industry)}
                          </CardDescription>
                        </div>
                        <div
                          className="flex items-center gap-1 text-xs text-muted-foreground shrink-0"
                          aria-label={`Rating: ${theme.rating.toFixed(1)} out of 5 stars`}
                        >
                          <Star
                            className="h-3 w-3 fill-yellow-400 text-yellow-400"
                            aria-hidden="true"
                          />
                          {theme.rating.toFixed(1)}
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="pb-3">
                      <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                        {theme.description}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {theme.tags.slice(0, 3).map((tag) => (
                          <Badge key={tag} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </CardContent>

                    <CardFooter className="pt-3 border-t">
                      <div className="flex items-center justify-between w-full text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Download className="h-3 w-3" aria-hidden="true" />
                          {theme.downloads.toLocaleString()} installs
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleInstallTheme(theme.id)}
                          disabled={active}
                          aria-label={
                            active
                              ? `${theme.name} is active`
                              : `Install ${theme.name}`
                          }
                        >
                          {active ? 'Active' : 'Install'}
                        </Button>
                      </div>
                    </CardFooter>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}