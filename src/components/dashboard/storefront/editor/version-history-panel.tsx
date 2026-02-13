'use client';

/**
 * Version History Panel
 *
 * Displays storefront configuration version history and allows
 * restoring previous versions to draft for review before publishing.
 *
 * Used in the editor sidebar as the "History" tab.
 */

import { useState, useEffect, useCallback } from 'react';
import { useAppearanceEditor } from './appearance-editor-context';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { History, RotateCcw, AlertCircle, Clock } from 'lucide-react';
import { toast } from 'sonner';

interface VersionEntry {
  version: number;
  publishedAt: string;
  publishedBy: {
    id: string;
    name: string;
    email: string;
  };
}

export function VersionHistoryPanel() {
  const { storeId } = useAppearanceEditor();
  const [versions, setVersions] = useState<VersionEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [restoreTarget, setRestoreTarget] = useState<VersionEntry | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);

  const fetchVersions = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/stores/${storeId}/storefront/versions`,
      );
      if (!response.ok) {
        throw new Error('Failed to fetch versions');
      }
      const data = await response.json();
      setVersions(data.versions || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load versions');
    } finally {
      setIsLoading(false);
    }
  }, [storeId]);

  useEffect(() => {
    fetchVersions();
  }, [fetchVersions]);

  const handleRestore = async () => {
    if (!restoreTarget) return;

    setIsRestoring(true);
    try {
      const response = await fetch(
        `/api/stores/${storeId}/storefront/versions`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ version: restoreTarget.version }),
        },
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({
          error: 'Restore failed',
        }));
        throw new Error(errorData.error || 'Restore failed');
      }

      toast.success(
        `Version ${restoreTarget.version} restored to draft. Review and publish to make it live.`,
      );
      setRestoreTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Restore failed');
    } finally {
      setIsRestoring(false);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(date);
  };

  const formatRelativeTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);

    if (diffMin < 1) return 'just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHour < 24) return `${diffHour}h ago`;
    if (diffDay < 7) return `${diffDay}d ago`;
    return formatDate(dateStr);
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((word) => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  if (isLoading) {
    return (
      <div className="space-y-3 p-4" role="status" aria-label="Loading version history">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="space-y-2 rounded-lg border p-3">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3 w-40" />
            <Skeleton className="h-3 w-32" />
          </div>
        ))}
        <span className="sr-only">Loading version history</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center gap-3 p-6 text-center" role="alert">
        <AlertCircle className="h-8 w-8 text-destructive" />
        <p className="text-sm text-muted-foreground">{error}</p>
        <Button variant="outline" size="sm" onClick={fetchVersions}>
          Try Again
        </Button>
      </div>
    );
  }

  if (versions.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 p-6 text-center">
        <History className="h-8 w-8 text-muted-foreground" />
        <div>
          <p className="text-sm font-medium">No version history</p>
          <p className="text-xs text-muted-foreground mt-1">
            Versions are created each time you publish changes.
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <ScrollArea className="h-full">
        <div className="space-y-2 p-3">
          <div className="flex items-center justify-between px-1 pb-2">
            <h3 className="text-sm font-medium">Version History</h3>
            <Badge variant="secondary" className="text-xs">
              {versions.length} version{versions.length !== 1 ? 's' : ''}
            </Badge>
          </div>

          <ul className="space-y-2" aria-label="Version history list">
            {versions.map((version) => (
              <li
                key={version.version}
                className="rounded-lg border bg-card p-3 transition-colors hover:bg-accent/50"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs shrink-0">
                        v{version.version}
                      </Badge>
                      <span
                        className="text-xs text-muted-foreground truncate"
                        title={formatDate(version.publishedAt)}
                      >
                        <Clock className="inline h-3 w-3 mr-0.5" />
                        {formatRelativeTime(version.publishedAt)}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center gap-2">
                      <Avatar className="h-5 w-5">
                        <AvatarFallback className="text-[10px]">
                          {getInitials(
                            version.publishedBy.name || 'Unknown',
                          )}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-xs text-muted-foreground truncate">
                        {version.publishedBy.name || version.publishedBy.email}
                      </span>
                    </div>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    className="shrink-0 h-7 text-xs gap-1"
                    onClick={() => setRestoreTarget(version)}
                    aria-label={`Restore version ${version.version} published ${formatRelativeTime(version.publishedAt)}`}
                  >
                    <RotateCcw className="h-3 w-3" />
                    Restore
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </ScrollArea>

      <AlertDialog
        open={!!restoreTarget}
        onOpenChange={(open) => !open && setRestoreTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Restore Version {restoreTarget?.version}?</AlertDialogTitle>
            <AlertDialogDescription>
              This will load version {restoreTarget?.version} into your draft.
              Your current draft will be replaced. You can review the restored
              version before publishing it live.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isRestoring}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleRestore} disabled={isRestoring}>
              {isRestoring ? 'Restoring…' : 'Restore to Draft'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
