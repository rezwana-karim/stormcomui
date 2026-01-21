"use client";

/**
 * Preview Frame Component
 * 
 * Responsive iframe for previewing the storefront on different devices.
 */

import { useState } from 'react';
import { 
  IconDeviceDesktop,
  IconDeviceTablet,
  IconDeviceMobile,
  IconRefresh,
  IconMaximize,
} from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

interface PreviewFrameProps {
  storeSlug: string;
  storeName: string;
}

type DeviceType = 'desktop' | 'tablet' | 'mobile';

const deviceSizes: Record<DeviceType, { width: string; height: string }> = {
  desktop: { width: '100%', height: '100%' },
  tablet: { width: '768px', height: '100%' },
  mobile: { width: '375px', height: '100%' },
};

export function PreviewFrame({ storeSlug, storeName }: PreviewFrameProps) {
  const [device, setDevice] = useState<DeviceType>('desktop');
  const [refreshKey, setRefreshKey] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const previewUrl = `/store/${storeSlug}`;

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
  };

  const handleFullscreen = () => {
    const frame = document.getElementById('preview-frame');
    if (frame) {
      if (document.fullscreenElement) {
        document.exitFullscreen();
        setIsFullscreen(false);
      } else {
        frame.requestFullscreen();
        setIsFullscreen(true);
      }
    }
  };

  return (
    <div className="space-y-4">
      {/* Device Selector */}
      <div className="flex items-center justify-between bg-muted/50 rounded-lg p-2">
        <Tabs value={device} onValueChange={(v) => setDevice(v as DeviceType)}>
          <TabsList>
            <TabsTrigger value="desktop" className="gap-2">
              <IconDeviceDesktop className="h-4 w-4" />
              <span className="hidden sm:inline">Desktop</span>
            </TabsTrigger>
            <TabsTrigger value="tablet" className="gap-2">
              <IconDeviceTablet className="h-4 w-4" />
              <span className="hidden sm:inline">Tablet</span>
            </TabsTrigger>
            <TabsTrigger value="mobile" className="gap-2">
              <IconDeviceMobile className="h-4 w-4" />
              <span className="hidden sm:inline">Mobile</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={handleRefresh} title="Refresh preview">
            <IconRefresh className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={handleFullscreen} title="Fullscreen">
            <IconMaximize className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Preview Container */}
      <div 
        id="preview-frame"
        className={cn(
          "relative bg-muted rounded-lg overflow-hidden transition-all duration-300",
          device === 'desktop' && "h-[700px]",
          device === 'tablet' && "h-[700px]",
          device === 'mobile' && "h-[700px]"
        )}
      >
        {/* Device Frame */}
        <div 
          className={cn(
            "mx-auto bg-background rounded-lg shadow-xl border transition-all duration-300 h-full overflow-hidden",
            device === 'tablet' && "max-w-[768px]",
            device === 'mobile' && "max-w-[375px]"
          )}
          style={{
            width: deviceSizes[device].width,
          }}
        >
          {/* Browser Chrome (for desktop/tablet) */}
          {device !== 'mobile' && (
            <div className="h-8 bg-muted border-b flex items-center gap-2 px-3">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-red-400" />
                <div className="w-3 h-3 rounded-full bg-yellow-400" />
                <div className="w-3 h-3 rounded-full bg-green-400" />
              </div>
              <div className="flex-1 mx-4">
                <div className="bg-background rounded-md px-3 py-1 text-xs text-muted-foreground truncate max-w-md">
                  {typeof window !== 'undefined' ? window.location.origin : ''}{previewUrl}
                </div>
              </div>
            </div>
          )}

          {/* Mobile Status Bar */}
          {device === 'mobile' && (
            <div className="h-6 bg-black text-white flex items-center justify-between px-4 text-xs">
              <span>9:41</span>
              <div className="flex items-center gap-1">
                <span>📶</span>
                <span>🔋</span>
              </div>
            </div>
          )}

          {/* iFrame */}
          <iframe
            key={refreshKey}
            src={previewUrl}
            className="w-full border-0"
            style={{
              height: device === 'mobile' 
                ? 'calc(100% - 24px)' 
                : device === 'desktop' || device === 'tablet' 
                  ? 'calc(100% - 32px)' 
                  : '100%',
            }}
            title={`Preview of ${storeName}`}
          />
        </div>
      </div>

      {/* Device Info */}
      <div className="text-center text-sm text-muted-foreground">
        {device === 'desktop' && 'Desktop (1920px+)'}
        {device === 'tablet' && 'Tablet (768px)'}
        {device === 'mobile' && 'Mobile (375px)'}
      </div>
    </div>
  );
}
