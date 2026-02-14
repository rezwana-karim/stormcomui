'use client';

/**
 * Accessibility Enhancements
 *
 * Global accessibility features for the theme editor:
 * - Skip links for keyboard navigation
 * - Keyboard shortcuts display
 * - Focus management
 * - Live region announcements
 *
 * Following WCAG 2.2 Level AA guidelines
 */

import { useEffect, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { X, Keyboard } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AccessibilityEnhancementsProps {
  onNavigate?: (target: string) => void;
}

/**
 * Keyboard shortcuts configuration
 */
const KEYBOARD_SHORTCUTS = [
  { key: 'Ctrl+S', mac: '⌘S', description: 'Save changes', action: 'save' },
  { key: 'Ctrl+Z', mac: '⌘Z', description: 'Undo', action: 'undo' },
  { key: 'Ctrl+Shift+Z', mac: '⌘⇧Z', description: 'Redo', action: 'redo' },
  { key: 'Ctrl+I', mac: '⌘I', description: 'Toggle inspector', action: 'inspector' },
  { key: 'Esc', mac: 'Esc', description: 'Close modal/Exit mode', action: 'escape' },
  { key: '?', mac: '?', description: 'Show keyboard shortcuts', action: 'help' },
] as const;

export function AccessibilityEnhancements({
  onNavigate,
}: AccessibilityEnhancementsProps) {
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [isMac, setIsMac] = useState(false);

  // Detect Mac OS for keyboard shortcuts
  useEffect(() => {
    setIsMac(navigator.platform.toUpperCase().indexOf('MAC') >= 0);
  }, []);

  // Handle keyboard shortcuts
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      // Toggle shortcuts help with ?
      if (e.key === '?' && !e.ctrlKey && !e.metaKey) {
        const target = e.target as HTMLElement;
        // Only trigger if not in an input/textarea
        if (
          target.tagName !== 'INPUT' &&
          target.tagName !== 'TEXTAREA' &&
          !target.isContentEditable
        ) {
          e.preventDefault();
          setShowShortcuts((prev) => !prev);
          announce(
            showShortcuts
              ? 'Keyboard shortcuts hidden'
              : 'Keyboard shortcuts displayed',
          );
        }
      }

      // Close shortcuts dialog with Escape
      if (e.key === 'Escape' && showShortcuts) {
        e.preventDefault();
        setShowShortcuts(false);
        announce('Keyboard shortcuts hidden');
      }
    },
    [showShortcuts],
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Announce to screen readers
  const announce = useCallback((message: string) => {
    setAnnouncement(message);
    setTimeout(() => setAnnouncement(''), 100);
  }, []);

  // Handle skip link navigation
  const handleSkipLink = useCallback(
    (target: string) => {
      const element = document.getElementById(target);
      if (element) {
        element.focus();
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        announce(`Navigated to ${target}`);
      }
      if (onNavigate) {
        onNavigate(target);
      }
    },
    [onNavigate, announce],
  );

  return (
    <>
      {/* Skip Links - Hidden until focused */}
      <div className="sr-only-focusable fixed top-2 left-2 z-[9999]">
        <nav aria-label="Skip navigation">
          <Button
            size="sm"
            className="bg-primary text-primary-foreground"
            onClick={() => handleSkipLink('editor-toolbar')}
            onFocus={(e) => e.currentTarget.classList.remove('sr-only')}
            onBlur={(e) => e.currentTarget.classList.add('sr-only')}
          >
            Skip to toolbar
          </Button>
          <Button
            size="sm"
            className="ml-2 bg-primary text-primary-foreground"
            onClick={() => handleSkipLink('editor-sidebar')}
            onFocus={(e) => e.currentTarget.classList.remove('sr-only')}
            onBlur={(e) => e.currentTarget.classList.add('sr-only')}
          >
            Skip to sections
          </Button>
          <Button
            size="sm"
            className="ml-2 bg-primary text-primary-foreground"
            onClick={() => handleSkipLink('preview-pane')}
            onFocus={(e) => e.currentTarget.classList.remove('sr-only')}
            onBlur={(e) => e.currentTarget.classList.add('sr-only')}
          >
            Skip to preview
          </Button>
        </nav>
      </div>

      {/* Live Region for Announcements */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {announcement}
      </div>

      {/* Keyboard Shortcuts Dialog */}
      {showShortcuts && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-background/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="shortcuts-title"
          onClick={() => setShowShortcuts(false)}
        >
          <div
            className="bg-background border rounded-lg shadow-lg max-w-md w-full mx-4 p-6"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Keyboard className="h-5 w-5" aria-hidden="true" />
                <h2 id="shortcuts-title" className="text-lg font-semibold">
                  Keyboard Shortcuts
                </h2>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => setShowShortcuts(false)}
                aria-label="Close keyboard shortcuts"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Shortcuts List */}
            <div className="space-y-3">
              {KEYBOARD_SHORTCUTS.map((shortcut) => (
                <div
                  key={shortcut.action}
                  className="flex items-center justify-between py-2 border-b last:border-0"
                >
                  <span className="text-sm">{shortcut.description}</span>
                  <Badge
                    variant="outline"
                    className="font-mono text-xs px-2"
                    aria-label={`Keyboard shortcut: ${isMac ? shortcut.mac : shortcut.key}`}
                  >
                    {isMac ? shortcut.mac : shortcut.key}
                  </Badge>
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="mt-4 pt-4 border-t text-xs text-muted-foreground">
              <p>Press <kbd className="px-1.5 py-0.5 bg-muted rounded font-mono">?</kbd> anytime to show/hide this dialog</p>
            </div>
          </div>
        </div>
      )}

      {/* Keyboard Shortcuts Hint (Bottom Right) */}
      <Button
        variant="outline"
        size="sm"
        className="fixed bottom-4 right-4 z-50 gap-2"
        onClick={() => setShowShortcuts(true)}
        aria-label="Show keyboard shortcuts"
      >
        <Keyboard className="h-3 w-3" aria-hidden="true" />
        <span className="text-xs">Press ? for shortcuts</span>
      </Button>

      {/* CSS for skip links */}
      <style jsx global>{`
        .sr-only-focusable {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          white-space: nowrap;
          border-width: 0;
        }
        .sr-only-focusable:focus-within {
          position: fixed;
          width: auto;
          height: auto;
          padding: 0.5rem;
          margin: 0;
          overflow: visible;
          clip: auto;
          white-space: normal;
          z-index: 9999;
        }
        .sr-only {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          white-space: nowrap;
          border-width: 0;
        }
      `}</style>
    </>
  );
}
