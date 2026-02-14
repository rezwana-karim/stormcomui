'use client';

/**
 * Editor Toolbar
 *
 * Top bar with:
 * - Exit / back navigation
 * - Theme name + dirty status badge
 * - Undo / Redo buttons
 * - Inspector mode toggle
 * - Save / Publish buttons
 */

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
import { useAppearanceEditor } from './appearance-editor-context';
import {
  Undo2,
  Redo2,
  Save,
  ArrowLeft,
  Eye,
  EyeOff,
  Check,
  Loader2,
  PanelLeft,
  Upload,
  MoreVertical,
  Trash2,
  Download,
  FileUp,
} from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

interface EditorToolbarProps {
  storeName: string;
  storeId: string;
  onToggleSidebar?: () => void;
  sidebarOpen?: boolean;
}

export function EditorToolbar({
  storeName,
  storeId,
  onToggleSidebar,
  sidebarOpen,
}: EditorToolbarProps) {
  const {
    config,
    isDirty,
    isSaving,
    lastSaved,
    canUndo,
    canRedo,
    inspectorMode,
    hasDraft,
    undo,
    redo,
    save,
    toggleInspector,
    updateConfig,
  } = useAppearanceEditor();

  const [isPublishing, setIsPublishing] = useState(false);
  const [isDiscarding, setIsDiscarding] = useState(false);
  const [showDiscardDialog, setShowDiscardDialog] = useState(false);

  const handleSave = async () => {
    try {
      await save();
      toast.success('Draft saved successfully');
    } catch {
      toast.error('Failed to save draft');
    }
  };

  const handlePublish = async () => {
    // Save first, then publish
    if (isDirty) {
      try {
        await save();
      } catch {
        toast.error('Failed to save before publishing');
        return;
      }
    }

    setIsPublishing(true);
    try {
      const response = await fetch(
        `/api/stores/${storeId}/storefront/publish`,
        { method: 'POST' },
      );
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Publish failed' }));
        throw new Error(errorData.error || 'Publish failed');
      }
      const data = await response.json();
      toast.success(data.message || 'Changes published successfully!');
      // Reload to show fresh live config (draft is now cleared)
      setTimeout(() => window.location.reload(), 500);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to publish');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleDiscardDraft = async () => {
    setIsDiscarding(true);
    try {
      const response = await fetch(
        `/api/stores/${storeId}/storefront/draft`,
        { method: 'DELETE' },
      );
      if (!response.ok) throw new Error('Discard failed');
      toast.success('Draft discarded. Showing live configuration.');
      // Reload to get live config
      window.location.reload();
    } catch {
      toast.error('Failed to discard draft');
    } finally {
      setIsDiscarding(false);
      setShowDiscardDialog(false);
    }
  };

  const handleExportTheme = () => {
    try {
      const json = JSON.stringify(config, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${storeName.toLowerCase().replace(/\s+/g, '-')}-theme-${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success('Theme exported successfully');
    } catch (err) {
      toast.error('Failed to export theme');
      console.error(err);
    }
  };

  const handleImportTheme = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      try {
        const text = await file.text();
        const imported = JSON.parse(text);
        
        // Basic validation - check if it has the required structure
        if (!imported || typeof imported !== 'object') {
          throw new Error('Invalid theme file: Must be a JSON object');
        }
        if (!imported.version || !imported.theme || !imported.hero) {
          throw new Error('Invalid theme file: Missing required fields (version, theme, hero)');
        }
        
        // Update config with imported data
        updateConfig(imported as typeof config);
        toast.success('Theme imported successfully');
      } catch (err) {
        if (err instanceof Error) {
          toast.error(`Failed to import theme: ${err.message}`);
        } else {
          toast.error('Failed to import theme: Invalid JSON format');
        }
        console.error(err);
      }
    };
    input.click();
  };

  return (
    <div className="flex items-center justify-between px-2 sm:px-4 py-2 border-b bg-background shrink-0">
      {/* Left: Exit + name + status */}
      <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
        {onToggleSidebar && (
          <Button
            variant={sidebarOpen ? 'secondary' : 'ghost'}
            size="icon"
            className="h-8 w-8 shrink-0"
            onClick={onToggleSidebar}
            title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
            aria-label={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
          >
            <PanelLeft className="h-4 w-4" />
          </Button>
        )}

        <Button variant="ghost" size="sm" asChild className="shrink-0">
          <Link
            href={`/dashboard/stores/${storeId}/appearance`}
            aria-label="Exit editor"
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            <span className="hidden sm:inline">Exit</span>
          </Link>
        </Button>

        <Separator orientation="vertical" className="h-5 hidden sm:block" />

        <span className="text-sm font-medium truncate max-w-[120px] sm:max-w-[200px] hidden sm:inline">
          {storeName}
        </span>

        <div role="status" aria-live="polite" data-testid="editor-save-status">
          <Badge
            variant={isDirty ? 'secondary' : 'outline'}
            className="gap-1.5 text-xs shrink-0"
          >
            {isDirty ? (
              <>
                <div className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                Unsaved
              </>
            ) : (
              <>
                <Check className="h-3 w-3" />
                Saved
              </>
            )}
          </Badge>
        </div>

        {hasDraft && (
          <Badge variant="outline" className="gap-1 text-xs shrink-0 border-blue-300 text-blue-700 dark:border-blue-600 dark:text-blue-400">
            Draft
          </Badge>
        )}

        {lastSaved && !isDirty && (
          <span className="text-xs text-muted-foreground hidden md:inline">
            {lastSaved.toLocaleTimeString()}
          </span>
        )}
      </div>

      {/* Right: actions */}
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={undo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
          data-testid="editor-undo-button"
        >
          <Undo2 className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={redo}
          disabled={!canRedo}
          title="Redo (Ctrl+Shift+Z)"
          aria-label="Redo"
          data-testid="editor-redo-button"
        >
          <Redo2 className="h-4 w-4" />
        </Button>

        <Separator orientation="vertical" className="h-5 mx-1" />

        <Button
          variant={inspectorMode ? 'secondary' : 'ghost'}
          size="sm"
          onClick={toggleInspector}
          title="Inspector Mode – Click elements in preview to edit"
          aria-label="Inspector Mode"
          aria-pressed={inspectorMode}
          data-testid="editor-inspector-toggle"
        >
          {inspectorMode ? (
            <EyeOff className="h-4 w-4 mr-1" />
          ) : (
            <Eye className="h-4 w-4 mr-1" />
          )}
          <span className="hidden sm:inline">Inspector</span>
        </Button>

        <Button
          variant="default"
          size="sm"
          onClick={handleSave}
          disabled={!isDirty || isSaving}
          className="ml-1 min-w-0 sm:min-w-[90px]"
          data-testid="editor-save-button"
          aria-label={isSaving ? 'Saving draft' : 'Save draft'}
        >
          {isSaving ? (
            <Loader2 className="h-4 w-4 animate-spin sm:mr-1" />
          ) : (
            <Save className="h-4 w-4 sm:mr-1" />
          )}
          <span className="hidden sm:inline">{isSaving ? 'Saving…' : 'Save Draft'}</span>
        </Button>

        <Button
          variant="default"
          size="sm"
          onClick={handlePublish}
          disabled={isPublishing || isSaving}
          className="ml-1 min-w-0 bg-green-600 hover:bg-green-700 text-white"
          data-testid="editor-publish-button"
          aria-label={isPublishing ? 'Publishing changes' : 'Publish to live store'}
        >
          {isPublishing ? (
            <Loader2 className="h-4 w-4 animate-spin sm:mr-1" />
          ) : (
            <Upload className="h-4 w-4 sm:mr-1" />
          )}
          <span className="hidden sm:inline">{isPublishing ? 'Publishing…' : 'Publish'}</span>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 ml-0.5"
              aria-label="More editor actions"
            >
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={handleExportTheme}>
              <Download className="h-4 w-4 mr-2" />
              Export Theme
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleImportTheme}>
              <FileUp className="h-4 w-4 mr-2" />
              Import Theme
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => setShowDiscardDialog(true)}
              className="text-destructive"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Discard Draft
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <AlertDialog open={showDiscardDialog} onOpenChange={setShowDiscardDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard Draft?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently discard all unpublished changes and revert to the
              currently published version. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDiscarding}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDiscardDraft}
              disabled={isDiscarding}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDiscarding ? 'Discarding…' : 'Discard Draft'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
