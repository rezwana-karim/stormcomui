'use client';

/**
 * useAutosave Hook
 *
 * Automatically calls a save function after a period of inactivity
 * when the dirty flag is true.
 *
 * @param isDirty  - Whether there are unsaved changes
 * @param save     - Async function to persist changes
 * @param delay    - Milliseconds to wait after last change (default 3000)
 */

import { useEffect, useRef } from 'react';

export function useAutosave(
  isDirty: boolean,
  save: () => Promise<void>,
  delay = 3000,
) {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSavingRef = useRef(false);

  useEffect(() => {
    // Clear any pending timer
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    // Only schedule if dirty and not already saving
    if (!isDirty || isSavingRef.current) return;

    timeoutRef.current = setTimeout(async () => {
      if (isSavingRef.current) return;
      isSavingRef.current = true;
      try {
        await save();
      } catch (error) {
        console.error('[useAutosave] Save failed:', error);
      } finally {
        isSavingRef.current = false;
      }
    }, delay);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
  }, [isDirty, save, delay]);
}
