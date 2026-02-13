'use client';

/**
 * Editor Toolbar
 *
 * Top bar with:
 * - Exit / back navigation
 * - Theme name + dirty status badge
 * - Undo / Redo buttons
 * - Inspector mode toggle
 * - Save button
 */

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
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
    isDirty,
    isSaving,
    lastSaved,
    canUndo,
    canRedo,
    inspectorMode,
    undo,
    redo,
    save,
    toggleInspector,
  } = useAppearanceEditor();

  const handleSave = async () => {
    try {
      await save();
      toast.success('Changes saved successfully');
    } catch {
      toast.error('Failed to save changes');
    }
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
          aria-label={isSaving ? 'Saving changes' : 'Save changes'}
        >
          {isSaving ? (
            <Loader2 className="h-4 w-4 animate-spin sm:mr-1" />
          ) : (
            <Save className="h-4 w-4 sm:mr-1" />
          )}
          <span className="hidden sm:inline">{isSaving ? 'Saving…' : 'Save'}</span>
        </Button>
      </div>
    </div>
  );
}
