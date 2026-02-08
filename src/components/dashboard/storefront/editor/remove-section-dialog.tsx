'use client';

/**
 * Remove Section Dialog
 *
 * Confirmation dialog for removing a section from the storefront.
 * Provides clear warning about the action and its consequences.
 */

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
import type { SectionId } from '@/lib/storefront/types';

interface RemoveSectionDialogProps {
  /** Whether the dialog is open */
  open: boolean;
  /** Callback when dialog should close */
  onOpenChange: (open: boolean) => void;
  /** Section being removed */
  section: { id: SectionId; label: string } | null;
  /** Callback when removal is confirmed */
  onConfirm: () => void;
}

export function RemoveSectionDialog({
  open,
  onOpenChange,
  section,
  onConfirm,
}: RemoveSectionDialogProps) {
  const handleConfirm = () => {
    onConfirm();
    onOpenChange(false);
  };

  if (!section) return null;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remove {section.label}?</AlertDialogTitle>
          <AlertDialogDescription>
            This section will be removed from your storefront. You can add it
            back later, but any customizations will be reset to defaults.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirm}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            Remove Section
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
