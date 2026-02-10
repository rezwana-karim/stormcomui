'use client';

/**
 * useKeyboardShortcuts Hook
 *
 * Registers global keyboard shortcuts for the editor:
 * - Ctrl/Cmd + S  → save
 * - Ctrl/Cmd + Z  → undo
 * - Ctrl/Cmd + Shift + Z  → redo
 * - Ctrl + Y      → redo (Windows alternative)
 *
 * Uses refs to always invoke the latest handler without
 * re-registering event listeners on every render.
 */

import { useEffect, useLayoutEffect, useRef } from 'react';

interface KeyboardShortcutHandlers {
  onSave?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
}

export function useKeyboardShortcuts(handlers: KeyboardShortcutHandlers) {
  const handlersRef = useRef(handlers);
  
  useLayoutEffect(() => {
    handlersRef.current = handlers;
  }, [handlers]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const mod = event.ctrlKey || event.metaKey;

      // Ctrl+S / Cmd+S → Save
      if (mod && event.key === 's') {
        event.preventDefault();
        handlersRef.current.onSave?.();
        return;
      }

      // Ctrl+Z / Cmd+Z (no Shift) → Undo
      if (mod && event.key === 'z' && !event.shiftKey) {
        event.preventDefault();
        handlersRef.current.onUndo?.();
        return;
      }

      // Ctrl+Shift+Z / Cmd+Shift+Z → Redo
      if (mod && event.shiftKey && (event.key === 'z' || event.key === 'Z')) {
        event.preventDefault();
        handlersRef.current.onRedo?.();
        return;
      }

      // Ctrl+Y → Redo (Windows)
      if (event.ctrlKey && event.key === 'y') {
        event.preventDefault();
        handlersRef.current.onRedo?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
}
