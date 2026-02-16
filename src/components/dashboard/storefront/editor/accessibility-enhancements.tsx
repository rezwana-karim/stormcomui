'use client';

/**
 * Accessibility Enhancements for the Theme Editor
 *
 * Provides:
 *   - Skip-link to main content
 *   - ARIA live region for action announcements
 *   - Keyboard shortcuts help dialog (triggered by "?")
 *   - Platform-aware modifier key labels (⌘ vs Ctrl)
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Keyboard } from 'lucide-react';

/* ---------- Skip Link ---------- */

export function EditorSkipLink() {
  return (
    <a
      href="#editor-main"
      className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:shadow-md focus:ring-2 focus:ring-ring"
    >
      Skip to editor content
    </a>
  );
}

/* ---------- ARIA Live Region ---------- */

interface AnnounceOptions {
  politeness?: 'polite' | 'assertive';
}

export function useEditorAnnouncer() {
  const regionRef = useRef<HTMLDivElement | null>(null);

  const announce = useCallback(
    (message: string, options?: AnnounceOptions) => {
      const el = regionRef.current;
      if (!el) return;

      el.setAttribute(
        'aria-live',
        options?.politeness ?? 'polite',
      );
      el.textContent = '';
      requestAnimationFrame(() => {
        el.textContent = message;
      });
    },
    [],
  );

  const AnnouncerRegion = useMemo(
    () =>
      function Region() {
        return (
          <div
            ref={regionRef}
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="sr-only"
          />
        );
      },
    [],
  );

  return { announce, AnnouncerRegion };
}

/* ---------- Platform Detection ---------- */

function useIsMac() {
  const isMac = useMemo(
    () =>
      typeof navigator !== 'undefined' && /mac/i.test(navigator.platform),
    [],
  );

  return isMac;
}

/* ---------- Shortcuts Dialog ---------- */

interface Shortcut {
  label: string;
  keys: { mac: string[]; win: string[] };
}

const SHORTCUTS: Shortcut[] = [
  { label: 'Save draft', keys: { mac: ['⌘', 'S'], win: ['Ctrl', 'S'] } },
  { label: 'Undo', keys: { mac: ['⌘', 'Z'], win: ['Ctrl', 'Z'] } },
  { label: 'Redo', keys: { mac: ['⌘', '⇧', 'Z'], win: ['Ctrl', 'Y'] } },
  { label: 'Toggle inspector', keys: { mac: ['⌘', 'I'], win: ['Ctrl', 'I'] } },
  { label: 'Keyboard shortcuts', keys: { mac: ['?'], win: ['?'] } },
];

export function KeyboardShortcutsDialog() {
  const [open, setOpen] = useState(false);
  const isMac = useIsMac();

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (
        e.key === '?' &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !(
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement ||
          (e.target instanceof HTMLElement && e.target.isContentEditable)
        )
      ) {
        e.preventDefault();
        setOpen(true);
      }
    }

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  return (
    <>
      {/* Fixed position button that doesn't affect layout flow */}
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen(true)}
        aria-label="Keyboard shortcuts (Press ? to open)"
        className="fixed bottom-4 right-4 z-50 h-10 w-10 rounded-full shadow-lg hover:shadow-xl transition-shadow bg-background border"
      >
        <Keyboard className="h-4 w-4" />
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Keyboard Shortcuts</DialogTitle>
            <DialogDescription>
              Available keyboard shortcuts for the theme editor.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 pt-2" role="list">
            {SHORTCUTS.map((s) => (
              <div
                key={s.label}
                role="listitem"
                className="flex items-center justify-between text-sm"
              >
                <span>{s.label}</span>
                <span className="flex gap-1" aria-label={`${s.label}: ${(isMac ? s.keys.mac : s.keys.win).join(' + ')}`}>
                  {(isMac ? s.keys.mac : s.keys.win).map((k) => (
                    <kbd
                      key={k}
                      className="inline-flex h-5 items-center justify-center rounded border bg-muted px-1.5 text-[11px] font-medium text-muted-foreground"
                    >
                      {k}
                    </kbd>
                  ))}
                </span>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
