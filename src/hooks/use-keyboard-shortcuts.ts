'use client';

/**
 * useKeyboardShortcuts Hook
 *
 * Registers global keyboard shortcuts for the editor:
 * - Ctrl/Cmd + S  → save
 * - Ctrl/Cmd + Z  → undo
 * - Ctrl/Cmd + Shift + Z  → redo
 * - Ctrl + Y      → redo (Windows alternative)
 */

import { useEffect } from 'react';

interface KeyboardShortcutHandlers {
  onSave?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
}

export function useKeyboardShortcuts(handlers: KeyboardShortcutHandlers) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const mod = event.ctrlKey || event.metaKey;

      // Ctrl+S / Cmd+S → Save
      if (mod && event.key === 's') {
        event.preventDefault();
        handlers.onSave?.();
        return;
      }

      // Ctrl+Z / Cmd+Z (no Shift) → Undo
      if (mod && event.key === 'z' && !event.shiftKey) {
        event.preventDefault();
        handlers.onUndo?.();
        return;
      }

      // Ctrl+Shift+Z / Cmd+Shift+Z → Redo
      if (mod && event.shiftKey && event.key === 'z') {
        event.preventDefault();
        handlers.onRedo?.();
        return;
      }

      // Ctrl+Y → Redo (Windows)
      if (event.ctrlKey && event.key === 'y') {
        event.preventDefault();
        handlers.onRedo?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handlers]);
}
