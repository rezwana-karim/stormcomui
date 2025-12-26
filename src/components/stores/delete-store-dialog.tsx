/**
 * Delete Store Dialog
 * 
 * Confirmation dialog for store deletion.
 * 
 * @module components/stores/delete-store-dialog
 */

'use client';

import { useAsyncOperation } from '@/hooks/useAsyncOperation';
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
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

interface Store {
  id: string;
  name: string;
}

interface DeleteStoreDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  store: Store;
  onSuccess: () => void;
}

export function DeleteStoreDialog({ open, onOpenChange, store, onSuccess }: DeleteStoreDialogProps) {
  const { execute: deleteStore, loading } = useAsyncOperation();

  const handleDelete = async () => {
    const result = await deleteStore(async () => {
      const response = await fetch(`/api/stores/${store.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to delete store');
      }

      return true;
    });

    if (result) {
      toast.success(`${store.name} has been deleted successfully`);
      onSuccess();
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This will permanently delete <strong>{store.name}</strong> and all associated data.
            This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              handleDelete();
            }}
            disabled={loading}
            className="bg-destructive hover:bg-destructive/90"
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Delete Store
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
