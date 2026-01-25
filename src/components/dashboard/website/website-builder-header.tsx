"use client";

/**
 * Website Builder Header Component
 * 
 * Provides store selector and navigation for website builder pages.
 * Displays current store information and allows switching stores.
 */

import { useStore } from '@/components/store-context';
import { 
  IconDeviceDesktop,
  IconExternalLink,
  IconLoader2,
  IconAlertCircle,
} from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';

interface WebsiteBuilderHeaderProps {
  title: string;
  description: string;
}

export function WebsiteBuilderHeader({ title, description }: WebsiteBuilderHeaderProps) {
  const { store, stores, isLoading, error, selectStore } = useStore();

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        <p className="text-muted-foreground mt-1">{description}</p>
      </div>
      
      <div className="flex items-center gap-3">
        {/* Store Selector */}
        {isLoading ? (
          <div className="flex h-10 w-[200px] items-center justify-center rounded-md border bg-muted">
            <IconLoader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          </div>
        ) : error ? (
          <div className="flex items-center gap-2 text-sm text-destructive">
            <IconAlertCircle className="h-4 w-4" />
            <span>Failed to load stores</span>
          </div>
        ) : stores.length === 0 ? (
          <Button asChild size="sm">
            <Link href="/dashboard/store-request">
              Create Store
            </Link>
          </Button>
        ) : (
          <div className="flex items-center gap-2">
            <Select value={store?.id || ''} onValueChange={selectStore}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Select store" />
              </SelectTrigger>
              <SelectContent>
                {stores.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    <div className="flex items-center gap-2">
                      <IconDeviceDesktop className="h-4 w-4" />
                      {s.name}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            {store && (
              <Badge variant="outline" className="text-xs">
                {store.storefrontConfig ? 'Customized' : 'Default'}
              </Badge>
            )}
          </div>
        )}
        
        {/* Preview Button */}
        {store && (
          <Button asChild variant="outline" size="sm">
            <Link href={`/store/${store.slug}`} target="_blank">
              <IconExternalLink className="h-4 w-4 mr-2" />
              Preview
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}

/**
 * Store Status Card Component
 * 
 * Shows the current selected store with actions.
 */
export function StoreStatusCard() {
  const { store, stores, isLoading } = useStore();

  if (isLoading) {
    return (
      <div className="p-6 rounded-lg border bg-muted/50 animate-pulse">
        <div className="h-6 w-48 bg-muted rounded" />
        <div className="h-4 w-32 bg-muted rounded mt-2" />
      </div>
    );
  }

  if (!store && stores.length === 0) {
    return (
      <div className="p-6 rounded-lg border bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20 border-amber-200 dark:border-amber-800">
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-lg bg-amber-500 text-white">
            <IconDeviceDesktop className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-lg">No Store Available</h3>
            <p className="text-sm text-muted-foreground">
              Create a store to start building your website
            </p>
          </div>
          <Button asChild>
            <Link href="/dashboard/store-request">
              Create Store
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!store) {
    return (
      <div className="p-6 rounded-lg border bg-muted/50">
        <p className="text-sm text-muted-foreground">Select a store from the dropdown above</p>
      </div>
    );
  }

  return (
    <div className="p-6 rounded-lg border bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 border-blue-200 dark:border-blue-800">
      <div className="flex items-center gap-4">
        <div className="p-3 rounded-lg bg-blue-500 text-white">
          <IconDeviceDesktop className="h-6 w-6" />
        </div>
        <div className="flex-1">
          <h3 className="font-semibold text-lg">{store.name}</h3>
          <p className="text-sm text-muted-foreground">
            {store.storefrontConfig ? 'Custom theme applied' : 'Using default template'}
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/dashboard/stores/${store.id}/appearance`}>
              Customize
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href={`/store/${store.slug}`} target="_blank">
              <IconExternalLink className="h-4 w-4 mr-2" />
              View Live
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
