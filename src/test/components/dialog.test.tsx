/**
 * @vitest-environment jsdom
 * 
 * Component Tests for Dialog
 * 
 * Tests the Dialog component for modal behavior.
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from '@/components/ui/dialog';

describe('Dialog Component', () => {
  describe('Rendering', () => {
    it('renders trigger button', () => {
      render(
        <Dialog>
          <DialogTrigger>Open Dialog</DialogTrigger>
          <DialogContent>
            <DialogTitle>Title</DialogTitle>
            <DialogDescription>Description</DialogDescription>
          </DialogContent>
        </Dialog>
      );
      
      expect(screen.getByText('Open Dialog')).toBeInTheDocument();
    });

    it('dialog is closed by default', () => {
      render(
        <Dialog>
          <DialogTrigger>Open</DialogTrigger>
          <DialogContent>
            <DialogTitle>Title</DialogTitle>
            <DialogDescription>Description</DialogDescription>
          </DialogContent>
        </Dialog>
      );
      
      expect(screen.queryByText('Title')).not.toBeInTheDocument();
    });

    it('opens dialog when trigger is clicked', async () => {
      render(
        <Dialog>
          <DialogTrigger>Open</DialogTrigger>
          <DialogContent>
            <DialogTitle>My Dialog</DialogTitle>
            <DialogDescription>This is a description</DialogDescription>
          </DialogContent>
        </Dialog>
      );
      
      fireEvent.click(screen.getByText('Open'));
      
      await waitFor(() => {
        expect(screen.getByText('My Dialog')).toBeInTheDocument();
      });
    });

    it('renders dialog content when open', async () => {
      render(
        <Dialog defaultOpen>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Header Title</DialogTitle>
              <DialogDescription>Header description text</DialogDescription>
            </DialogHeader>
            <p>Content body</p>
            <DialogFooter>
              <button>Action</button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      );
      
      await waitFor(() => {
        expect(screen.getByText('Header Title')).toBeInTheDocument();
        expect(screen.getByText('Header description text')).toBeInTheDocument();
        expect(screen.getByText('Content body')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Action' })).toBeInTheDocument();
      });
    });
  });

  describe('Controlled State', () => {
    it('respects open prop', async () => {
      render(
        <Dialog open={true}>
          <DialogContent>
            <DialogTitle>Controlled Dialog</DialogTitle>
            <DialogDescription>Description</DialogDescription>
          </DialogContent>
        </Dialog>
      );
      
      await waitFor(() => {
        expect(screen.getByText('Controlled Dialog')).toBeInTheDocument();
      });
    });

    it('calls onOpenChange when state changes', async () => {
      const handleOpenChange = vi.fn();
      
      render(
        <Dialog onOpenChange={handleOpenChange}>
          <DialogTrigger>Open</DialogTrigger>
          <DialogContent>
            <DialogTitle>Title</DialogTitle>
            <DialogDescription>Description</DialogDescription>
          </DialogContent>
        </Dialog>
      );
      
      fireEvent.click(screen.getByText('Open'));
      
      await waitFor(() => {
        expect(handleOpenChange).toHaveBeenCalledWith(true);
      });
    });
  });

  describe('DialogHeader', () => {
    it('renders header content', async () => {
      render(
        <Dialog defaultOpen>
          <DialogContent>
            <DialogHeader data-testid="dialog-header">
              <DialogTitle>Header Title</DialogTitle>
            </DialogHeader>
          </DialogContent>
        </Dialog>
      );
      
      await waitFor(() => {
        expect(screen.getByTestId('dialog-header')).toBeInTheDocument();
        expect(screen.getByText('Header Title')).toBeInTheDocument();
      });
    });
  });

  describe('DialogTitle', () => {
    it('renders title text', async () => {
      render(
        <Dialog defaultOpen>
          <DialogContent>
            <DialogTitle>Important Title</DialogTitle>
            <DialogDescription>Description</DialogDescription>
          </DialogContent>
        </Dialog>
      );
      
      await waitFor(() => {
        expect(screen.getByText('Important Title')).toBeInTheDocument();
      });
    });
  });

  describe('DialogDescription', () => {
    it('renders description text', async () => {
      render(
        <Dialog defaultOpen>
          <DialogContent>
            <DialogTitle>Title</DialogTitle>
            <DialogDescription>This is the dialog description</DialogDescription>
          </DialogContent>
        </Dialog>
      );
      
      await waitFor(() => {
        expect(screen.getByText('This is the dialog description')).toBeInTheDocument();
      });
    });
  });

  describe('DialogFooter', () => {
    it('renders footer actions', async () => {
      render(
        <Dialog defaultOpen>
          <DialogContent>
            <DialogTitle>Title</DialogTitle>
            <DialogDescription>Description</DialogDescription>
            <DialogFooter>
              <button>Cancel</button>
              <button>Confirm</button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      );
      
      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Confirm' })).toBeInTheDocument();
      });
    });
  });

  describe('DialogClose', () => {
    it('closes dialog when clicked', async () => {
      const handleOpenChange = vi.fn();
      
      render(
        <Dialog defaultOpen onOpenChange={handleOpenChange}>
          <DialogContent>
            <DialogTitle>Title</DialogTitle>
            <DialogDescription>Description</DialogDescription>
            <DialogClose data-testid="close-btn">Close Dialog</DialogClose>
          </DialogContent>
        </Dialog>
      );
      
      await waitFor(() => {
        expect(screen.getByTestId('close-btn')).toBeInTheDocument();
      });
      
      fireEvent.click(screen.getByTestId('close-btn'));
      
      await waitFor(() => {
        expect(handleOpenChange).toHaveBeenCalledWith(false);
      });
    });
  });

  describe('Accessibility', () => {
    it('has dialog role', async () => {
      render(
        <Dialog defaultOpen>
          <DialogContent>
            <DialogTitle>Accessible Dialog</DialogTitle>
            <DialogDescription>Description</DialogDescription>
          </DialogContent>
        </Dialog>
      );
      
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });
    });

    it('has aria-labelledby for title', async () => {
      render(
        <Dialog defaultOpen>
          <DialogContent>
            <DialogTitle>Title for ARIA</DialogTitle>
            <DialogDescription>Description</DialogDescription>
          </DialogContent>
        </Dialog>
      );
      
      await waitFor(() => {
        const dialog = screen.getByRole('dialog');
        expect(dialog).toHaveAttribute('aria-labelledby');
      });
    });

    it('has aria-describedby for description', async () => {
      render(
        <Dialog defaultOpen>
          <DialogContent>
            <DialogTitle>Title</DialogTitle>
            <DialogDescription>Description for ARIA</DialogDescription>
          </DialogContent>
        </Dialog>
      );
      
      await waitFor(() => {
        const dialog = screen.getByRole('dialog');
        expect(dialog).toHaveAttribute('aria-describedby');
      });
    });
  });
});
