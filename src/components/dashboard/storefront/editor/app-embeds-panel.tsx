'use client';

/**
 * App Embeds Panel (Stub/Foundation)
 * 
 * Foundation for plugin/extension system.
 * This is a stub implementation for P2 to establish the architecture
 * for future app embed and plugin marketplace features.
 * 
 * Features:
 * - App/Extension registry structure
 * - Mock app embed cards UI
 * - Extension point system architecture
 * - Documentation hooks for developers
 */

import { useState } from 'react';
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
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Search, 
  Puzzle, 
  Star, 
  Download, 
  Check,
  ExternalLink,
  Info,
  Zap,
  ShoppingCart,
  MessageSquare,
  Mail,
  BarChart3,
  Package
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

/**
 * App Embed Interface
 * Defines the structure for future app/plugin extensions
 */
interface AppEmbed {
  id: string;
  name: string;
  description: string;
  author: string;
  version: string;
  category: 'marketing' | 'sales' | 'analytics' | 'support' | 'social' | 'utilities';
  icon: React.ComponentType<{ className?: string }>;
  rating: number;
  downloads: number;
  isPro: boolean;
  isInstalled: boolean;
  extensionPoints: ExtensionPoint[];
  configSchema?: Record<string, unknown>; // JSON schema for configuration
}

/**
 * Extension Point Interface
 * Defines where an app can inject functionality
 */
interface ExtensionPoint {
  id: string;
  name: string;
  description: string;
  location: 'header' | 'footer' | 'product-page' | 'cart' | 'checkout' | 'global';
}

// Mock app embeds for demonstration
const MOCK_APP_EMBEDS: AppEmbed[] = [
  {
    id: 'email-marketing',
    name: 'Email Marketing Suite',
    description: 'Powerful email campaigns, automation, and analytics',
    author: 'StormCom',
    version: '2.1.0',
    category: 'marketing',
    icon: Mail,
    rating: 4.8,
    downloads: 1250,
    isPro: false,
    isInstalled: false,
    extensionPoints: [
      {
        id: 'newsletter-signup',
        name: 'Newsletter Signup',
        description: 'Popup or embedded signup forms',
        location: 'global',
      },
    ],
  },
  {
    id: 'live-chat',
    name: 'Live Chat Support',
    description: 'Real-time customer support with chat widget',
    author: 'ChatPro',
    version: '1.5.2',
    category: 'support',
    icon: MessageSquare,
    rating: 4.6,
    downloads: 890,
    isPro: true,
    isInstalled: false,
    extensionPoints: [
      {
        id: 'chat-widget',
        name: 'Chat Widget',
        description: 'Floating chat button on all pages',
        location: 'global',
      },
    ],
  },
  {
    id: 'analytics-pro',
    name: 'Advanced Analytics',
    description: 'Deep insights into customer behavior and sales',
    author: 'DataTrack',
    version: '3.0.1',
    category: 'analytics',
    icon: BarChart3,
    rating: 4.9,
    downloads: 2100,
    isPro: true,
    isInstalled: false,
    extensionPoints: [
      {
        id: 'tracking-pixel',
        name: 'Tracking Pixel',
        description: 'Analytics tracking on all pages',
        location: 'global',
      },
    ],
  },
  {
    id: 'product-reviews',
    name: 'Product Reviews Widget',
    description: 'Collect and display customer reviews with ratings',
    author: 'ReviewBox',
    version: '1.8.0',
    category: 'social',
    icon: Star,
    rating: 4.7,
    downloads: 1680,
    isPro: false,
    isInstalled: false,
    extensionPoints: [
      {
        id: 'review-widget',
        name: 'Review Widget',
        description: 'Display reviews on product pages',
        location: 'product-page',
      },
    ],
  },
  {
    id: 'cart-upsell',
    name: 'Smart Cart Upsells',
    description: 'AI-powered product recommendations in cart',
    author: 'UpsellAI',
    version: '2.3.0',
    category: 'sales',
    icon: ShoppingCart,
    rating: 4.5,
    downloads: 760,
    isPro: true,
    isInstalled: false,
    extensionPoints: [
      {
        id: 'cart-upsell',
        name: 'Cart Upsell',
        description: 'Recommendation widget in cart',
        location: 'cart',
      },
    ],
  },
];

interface AppEmbedsPanelProps {
  onInstallApp?: (appId: string) => void;
  onUninstallApp?: (appId: string) => void;
}

export function AppEmbedsPanel({ onInstallApp, onUninstallApp }: AppEmbedsPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | AppEmbed['category']>('all');
  const [apps, setApps] = useState(MOCK_APP_EMBEDS);
  
  const filteredApps = apps.filter((app) => {
    const matchesSearch = searchQuery === '' || 
      app.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.description.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategory = selectedCategory === 'all' || app.category === selectedCategory;
    
    return matchesSearch && matchesCategory;
  });
  
  const installedApps = apps.filter((app) => app.isInstalled);
  const availableApps = apps.filter((app) => !app.isInstalled);
  
  const handleToggleInstall = (appId: string) => {
    const app = apps.find((a) => a.id === appId);
    if (!app) return;
    
    setApps((prev) =>
      prev.map((a) =>
        a.id === appId ? { ...a, isInstalled: !a.isInstalled } : a
      )
    );
    
    if (app.isInstalled) {
      onUninstallApp?.(appId);
      toast.success(`${app.name} uninstalled`);
    } else {
      onInstallApp?.(appId);
      toast.success(`${app.name} installed successfully`);
    }
  };
  
  const getCategoryIcon = (category: AppEmbed['category']) => {
    const icons = {
      marketing: Mail,
      sales: ShoppingCart,
      analytics: BarChart3,
      support: MessageSquare,
      social: Star,
      utilities: Puzzle,
    };
    return icons[category];
  };
  
  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-4 border-b space-y-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Puzzle className="h-5 w-5" />
            <h2 className="text-lg font-semibold">App Embeds</h2>
            <Badge variant="secondary" className="text-xs">
              Coming Soon
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Extend your store with powerful apps and integrations
          </p>
        </div>
        
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search apps..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        
        {/* Category Filter */}
        <Tabs value={selectedCategory} onValueChange={(v) => setSelectedCategory(v as typeof selectedCategory)}>
          <TabsList className="w-full grid grid-cols-3">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="marketing">Marketing</TabsTrigger>
            <TabsTrigger value="sales">Sales</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      
      {/* App Sections */}
      <ScrollArea className="flex-1">
        <div className="p-6 space-y-6">
          {/* Developer Notice */}
          <Card className="border-dashed bg-muted/50">
            <CardHeader className="pb-3">
              <div className="flex items-start gap-3">
                <Info className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <CardTitle className="text-sm">App Embed System (Developer Preview)</CardTitle>
                  <CardDescription className="text-xs mt-1">
                    This is a foundational implementation for the future plugin/extension marketplace.
                    Full functionality will be available in upcoming releases.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pb-4">
              <div className="space-y-2 text-xs text-muted-foreground">
                <p className="font-medium">Planned Features:</p>
                <ul className="list-disc list-inside space-y-1 ml-2">
                  <li>Extension point registration system</li>
                  <li>App configuration UI</li>
                  <li>Webhook and event subscription</li>
                  <li>OAuth integration for third-party apps</li>
                  <li>Developer documentation portal</li>
                </ul>
              </div>
            </CardContent>
          </Card>
          
          {/* Installed Apps */}
          {installedApps.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold">Installed Apps ({installedApps.length})</h3>
              <div className="grid gap-4">
                {installedApps.map((app) => (
                  <AppEmbedCard
                    key={app.id}
                    app={app}
                    onToggle={handleToggleInstall}
                  />
                ))}
              </div>
            </div>
          )}
          
          {/* Available Apps */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold">
              Available Apps ({filteredApps.filter((a) => !a.isInstalled).length})
            </h3>
            
            {filteredApps.filter((a) => !a.isInstalled).length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                  <Package className="h-12 w-12 text-muted-foreground mb-4" />
                  <h4 className="text-sm font-semibold mb-2">No apps found</h4>
                  <p className="text-xs text-muted-foreground">
                    Try adjusting your search or filters
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {filteredApps.filter((a) => !a.isInstalled).map((app) => (
                  <AppEmbedCard
                    key={app.id}
                    app={app}
                    onToggle={handleToggleInstall}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}

function AppEmbedCard({ app, onToggle }: { app: AppEmbed; onToggle: (id: string) => void }) {
  const Icon = app.icon;
  
  return (
    <Card className={cn("group", app.isInstalled && "ring-2 ring-primary")}>
      <CardHeader className="pb-3">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-primary/10 shrink-0">
            <Icon className="h-5 w-5 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div>
                <CardTitle className="text-sm">{app.name}</CardTitle>
                <CardDescription className="text-xs">
                  by {app.author} • v{app.version}
                </CardDescription>
              </div>
              {app.isPro && (
                <Badge variant="default" className="shrink-0">
                  <Zap className="h-3 w-3 mr-1" />
                  Pro
                </Badge>
              )}
            </div>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="pb-3 space-y-3">
        <p className="text-sm text-muted-foreground">{app.description}</p>
        
        {/* Extension Points */}
        <div className="flex flex-wrap gap-1.5">
          {app.extensionPoints.map((point) => (
            <Badge key={point.id} variant="outline" className="text-xs">
              {point.name}
            </Badge>
          ))}
        </div>
        
        {/* Stats */}
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
            {app.rating.toFixed(1)}
          </span>
          <span className="flex items-center gap-1">
            <Download className="h-3 w-3" />
            {app.downloads.toLocaleString()}
          </span>
        </div>
      </CardContent>
      
      <CardFooter className="pt-3 border-t flex gap-2">
        <Button
          variant="outline"
          size="sm"
          className="flex-1"
          disabled
        >
          <ExternalLink className="h-3 w-3 mr-2" />
          Details
        </Button>
        <Button
          size="sm"
          variant={app.isInstalled ? 'outline' : 'default'}
          className="flex-1"
          onClick={() => onToggle(app.id)}
        >
          {app.isInstalled ? (
            <>
              <Check className="h-3 w-3 mr-2" />
              Installed
            </>
          ) : (
            <>
              <Download className="h-3 w-3 mr-2" />
              Install
            </>
          )}
        </Button>
      </CardFooter>
    </Card>
  );
}
