'use client';

/**
 * Preview Pane
 *
 * Renders the storefront in an iframe with:
 * - PostMessage config updates (300ms debounce)
 * - Viewport switching (desktop / tablet / mobile)
 * - Inspector mode events (section selection from preview)
 * - Loading skeleton while iframe loads
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { useAppearanceEditor } from './appearance-editor-context';
import { Skeleton } from '@/components/ui/skeleton';
import { Monitor, Tablet, Smartphone, ExternalLink } from 'lucide-react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import type { SectionId } from '@/lib/storefront/types';

const VIEWPORT_WIDTHS: Record<string, string> = {
  desktop: '100%',
  tablet: '768px',
  mobile: '375px',
};

export function PreviewPane() {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const {
    config,
    viewportMode,
    inspectorMode,
    selectSection,
    setViewportMode,
    storeSlug,
  } = useAppearanceEditor();
  const [isLoaded, setIsLoaded] = useState(false);

  // ─── Send config updates to iframe (debounced 300ms) ────────────────
  useEffect(() => {
    if (!iframeRef.current?.contentWindow || !isLoaded) return;

    const timer = setTimeout(() => {
      iframeRef.current?.contentWindow?.postMessage(
        { type: 'STORMCOM_UPDATE_CONFIG', config },
        window.location.origin,
      );
    }, 300);

    return () => clearTimeout(timer);
  }, [config, isLoaded]);

  // ─── Send inspector mode toggle ─────────────────────────────────────
  useEffect(() => {
    if (!iframeRef.current?.contentWindow || !isLoaded) return;

    iframeRef.current.contentWindow.postMessage(
      { type: 'STORMCOM_SET_INSPECTOR', enabled: inspectorMode },
      window.location.origin,
    );
  }, [inspectorMode, isLoaded]);

  // ─── Listen for section selections from preview ─────────────────────
  const handleMessage = useCallback(
    (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (
        event.data?.type === 'STORMCOM_SELECT_SECTION' ||
        event.data?.type === 'STORMCOM_SECTION_CLICKED'
      ) {
        selectSection(event.data.sectionId as SectionId);
      }
    },
    [selectSection],
  );

  useEffect(() => {
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [handleMessage]);

  return (
    <div className="relative flex h-full w-full flex-col bg-muted/30">
      {/* Viewport switcher bar – hidden on mobile (always 100% width) */}
      <div className="hidden sm:flex items-center justify-center gap-2 border-b px-3 py-2 bg-background">
        <ToggleGroup
          type="single"
          value={viewportMode}
          onValueChange={(v) => {
            if (v) setViewportMode(v as typeof viewportMode);
          }}
          className="gap-0.5"
        >
          <ToggleGroupItem
            value="desktop"
            aria-label="Desktop view"
            size="sm"
          >
            <Monitor className="h-4 w-4" />
          </ToggleGroupItem>
          <ToggleGroupItem value="tablet" aria-label="Tablet view" size="sm">
            <Tablet className="h-4 w-4" />
          </ToggleGroupItem>
          <ToggleGroupItem value="mobile" aria-label="Mobile view" size="sm">
            <Smartphone className="h-4 w-4" />
          </ToggleGroupItem>
        </ToggleGroup>

        <Button variant="ghost" size="icon" className="h-7 w-7 ml-auto" asChild>
          <Link
            href={`/store/${storeSlug}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open store preview in new tab"
            title="Open store in new tab"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </div>

      {/* Preview area */}
      <div className="flex-1 flex items-start justify-center overflow-auto p-2 sm:p-4">
        {!isLoaded && (
          <div className="absolute inset-0 flex items-center justify-center bg-muted/50">
            <div className="space-y-4 w-full max-w-lg px-8">
              <Skeleton className="h-6 w-48 mx-auto" />
              <Skeleton className="h-[400px] w-full rounded-lg" />
            </div>
          </div>
        )}
        <iframe
          ref={iframeRef}
          src={`/store/${storeSlug}?preview=true`}
          className="border-0 rounded-lg shadow-lg transition-all duration-300 bg-white"
          style={{
            width: VIEWPORT_WIDTHS[viewportMode],
            maxWidth: '100%',
            height: '100%',
            minHeight: '400px',
          }}
          onLoad={() => setIsLoaded(true)}
          title="Store Preview"
        />
      </div>
    </div>
  );
}
