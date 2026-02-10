/**
 * @vitest-environment jsdom
 * 
 * Component Tests for Badge
 * 
 * Tests the Badge component variants and styling.
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Badge, badgeVariants } from '@/components/ui/badge';

describe('Badge Component', () => {
  describe('Rendering', () => {
    it('renders badge with text', () => {
      render(<Badge>New</Badge>);
      
      expect(screen.getByText('New')).toBeInTheDocument();
    });

    it('renders badge with default variant', () => {
      render(<Badge data-testid="badge">Default</Badge>);
      
      const badge = screen.getByTestId('badge');
      expect(badge).toHaveClass('bg-primary');
    });
  });

  describe('Variants', () => {
    it('renders secondary variant', () => {
      render(<Badge variant="secondary" data-testid="badge">Secondary</Badge>);
      
      const badge = screen.getByTestId('badge');
      expect(badge).toHaveClass('bg-secondary');
    });

    it('renders destructive variant', () => {
      render(<Badge variant="destructive" data-testid="badge">Error</Badge>);
      
      const badge = screen.getByTestId('badge');
      expect(badge).toHaveClass('bg-destructive');
    });

    it('renders outline variant', () => {
      render(<Badge variant="outline" data-testid="badge">Outline</Badge>);
      
      const badge = screen.getByTestId('badge');
      expect(badge).toHaveClass('text-foreground');
    });
  });

  describe('Styling', () => {
    it('has correct base styles', () => {
      render(<Badge data-testid="badge">Base</Badge>);
      
      const badge = screen.getByTestId('badge');
      expect(badge).toHaveClass('inline-flex');
      expect(badge).toHaveClass('rounded-full');
    });

    it('applies custom className', () => {
      render(<Badge className="custom-badge" data-testid="badge">Custom</Badge>);
      
      const badge = screen.getByTestId('badge');
      expect(badge).toHaveClass('custom-badge');
    });

    it('merges custom className with default styles', () => {
      render(<Badge className="custom-badge" data-testid="badge">Merged</Badge>);
      
      const badge = screen.getByTestId('badge');
      expect(badge).toHaveClass('custom-badge');
      expect(badge).toHaveClass('inline-flex');
    });
  });

  describe('Content', () => {
    it('renders with icon and text', () => {
      render(
        <Badge data-testid="badge">
          <span data-testid="icon">🏷️</span>
          <span>Tagged</span>
        </Badge>
      );
      
      expect(screen.getByTestId('icon')).toBeInTheDocument();
      expect(screen.getByText('Tagged')).toBeInTheDocument();
    });

    it('renders number content', () => {
      render(<Badge>42</Badge>);
      
      expect(screen.getByText('42')).toBeInTheDocument();
    });
  });

  describe('badgeVariants helper', () => {
    it('generates correct classes for default variant', () => {
      const classes = badgeVariants({ variant: 'default' });
      expect(classes).toContain('bg-primary');
    });

    it('generates correct classes for secondary variant', () => {
      const classes = badgeVariants({ variant: 'secondary' });
      expect(classes).toContain('bg-secondary');
    });

    it('generates correct classes for destructive variant', () => {
      const classes = badgeVariants({ variant: 'destructive' });
      expect(classes).toContain('bg-destructive');
    });

    it('generates correct classes for outline variant', () => {
      const classes = badgeVariants({ variant: 'outline' });
      expect(classes).toContain('text-foreground');
    });
  });

  describe('Use Cases', () => {
    it('renders as status indicator', () => {
      render(
        <div>
          <Badge variant="secondary" data-testid="pending">Pending</Badge>
          <Badge data-testid="active">Active</Badge>
          <Badge variant="destructive" data-testid="error">Error</Badge>
        </div>
      );
      
      expect(screen.getByTestId('pending')).toBeInTheDocument();
      expect(screen.getByTestId('active')).toBeInTheDocument();
      expect(screen.getByTestId('error')).toBeInTheDocument();
    });

    it('renders as count indicator', () => {
      render(
        <button>
          Notifications <Badge>5</Badge>
        </button>
      );
      
      expect(screen.getByText('5')).toBeInTheDocument();
    });
  });
});
