/**
 * @vitest-environment jsdom
 * 
 * Component Tests for Card
 * 
 * Tests the Card component and its sub-components.
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
} from '@/components/ui/card';

describe('Card Component', () => {
  describe('Card', () => {
    it('renders card with children', () => {
      render(
        <Card>
          <div data-testid="card-child">Card content</div>
        </Card>
      );
      
      expect(screen.getByTestId('card-child')).toBeInTheDocument();
      expect(screen.getByText('Card content')).toBeInTheDocument();
    });

    it('applies custom className', () => {
      render(<Card className="custom-card" data-testid="card">Content</Card>);
      
      expect(screen.getByTestId('card')).toHaveClass('custom-card');
    });

    it('has correct base styles', () => {
      render(<Card data-testid="card">Content</Card>);
      
      const card = screen.getByTestId('card');
      expect(card).toHaveClass('bg-card');
      expect(card).toHaveClass('rounded-xl');
    });

    it('passes through additional props', () => {
      render(<Card data-testid="card" role="article">Content</Card>);
      
      expect(screen.getByRole('article')).toBeInTheDocument();
    });
  });

  describe('CardHeader', () => {
    it('renders header content', () => {
      render(
        <Card>
          <CardHeader data-testid="card-header">Header content</CardHeader>
        </Card>
      );
      
      expect(screen.getByTestId('card-header')).toBeInTheDocument();
      expect(screen.getByText('Header content')).toBeInTheDocument();
    });

    it('applies correct layout', () => {
      render(
        <Card>
          <CardHeader data-testid="card-header">Header</CardHeader>
        </Card>
      );
      
      const header = screen.getByTestId('card-header');
      expect(header).toHaveClass('grid');
    });
  });

  describe('CardTitle', () => {
    it('renders title text', () => {
      render(
        <Card>
          <CardHeader>
            <CardTitle>My Card Title</CardTitle>
          </CardHeader>
        </Card>
      );
      
      expect(screen.getByText('My Card Title')).toBeInTheDocument();
    });

    it('has correct heading styles', () => {
      render(
        <Card>
          <CardHeader>
            <CardTitle data-testid="title">Title</CardTitle>
          </CardHeader>
        </Card>
      );
      
      const title = screen.getByTestId('title');
      expect(title).toHaveClass('font-semibold');
    });
  });

  describe('CardDescription', () => {
    it('renders description text', () => {
      render(
        <Card>
          <CardHeader>
            <CardDescription>This is a description</CardDescription>
          </CardHeader>
        </Card>
      );
      
      expect(screen.getByText('This is a description')).toBeInTheDocument();
    });

    it('has muted text styling', () => {
      render(
        <Card>
          <CardHeader>
            <CardDescription data-testid="desc">Description</CardDescription>
          </CardHeader>
        </Card>
      );
      
      const desc = screen.getByTestId('desc');
      expect(desc).toHaveClass('text-muted-foreground');
    });
  });

  describe('CardContent', () => {
    it('renders content children', () => {
      render(
        <Card>
          <CardContent data-testid="content">
            <p>Main content here</p>
          </CardContent>
        </Card>
      );
      
      expect(screen.getByTestId('content')).toBeInTheDocument();
      expect(screen.getByText('Main content here')).toBeInTheDocument();
    });

    it('has correct padding', () => {
      render(
        <Card>
          <CardContent data-testid="content">Content</CardContent>
        </Card>
      );
      
      const content = screen.getByTestId('content');
      expect(content).toHaveClass('px-6');
    });
  });

  describe('CardFooter', () => {
    it('renders footer content', () => {
      render(
        <Card>
          <CardFooter data-testid="footer">
            <button>Action</button>
          </CardFooter>
        </Card>
      );
      
      expect(screen.getByTestId('footer')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Action' })).toBeInTheDocument();
    });

    it('has flex layout', () => {
      render(
        <Card>
          <CardFooter data-testid="footer">Footer</CardFooter>
        </Card>
      );
      
      const footer = screen.getByTestId('footer');
      expect(footer).toHaveClass('flex');
    });
  });

  describe('CardAction', () => {
    it('renders action slot', () => {
      render(
        <Card>
          <CardHeader>
            <CardTitle>Title</CardTitle>
            <CardAction data-testid="action">
              <button>Edit</button>
            </CardAction>
          </CardHeader>
        </Card>
      );
      
      expect(screen.getByTestId('action')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument();
    });
  });

  describe('Complete Card', () => {
    it('renders complete card with all sub-components', () => {
      render(
        <Card data-testid="full-card">
          <CardHeader>
            <CardTitle>Product Card</CardTitle>
            <CardDescription>A sample product description</CardDescription>
          </CardHeader>
          <CardContent>
            <p>Price: $99.99</p>
          </CardContent>
          <CardFooter>
            <button>Add to Cart</button>
          </CardFooter>
        </Card>
      );
      
      expect(screen.getByTestId('full-card')).toBeInTheDocument();
      expect(screen.getByText('Product Card')).toBeInTheDocument();
      expect(screen.getByText('A sample product description')).toBeInTheDocument();
      expect(screen.getByText('Price: $99.99')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Add to Cart' })).toBeInTheDocument();
    });
  });
});
