/**
 * @vitest-environment jsdom
 * 
 * Component Tests for Table
 * 
 * Tests the Table component and its sub-components.
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
} from '@/components/ui/table';

describe('Table Component', () => {
  describe('Table', () => {
    it('renders table element', () => {
      render(
        <Table data-testid="table">
          <TableBody>
            <TableRow>
              <TableCell>Cell</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      );
      
      expect(screen.getByTestId('table')).toBeInTheDocument();
      expect(screen.getByRole('table')).toBeInTheDocument();
    });

    it('applies custom className', () => {
      render(
        <Table className="custom-table" data-testid="table">
          <TableBody>
            <TableRow>
              <TableCell>Cell</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      );
      
      expect(screen.getByTestId('table')).toHaveClass('custom-table');
    });
  });

  describe('TableHeader', () => {
    it('renders table header', () => {
      render(
        <Table>
          <TableHeader data-testid="header">
            <TableRow>
              <TableHead>Column</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>Cell</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      );
      
      expect(screen.getByTestId('header')).toBeInTheDocument();
    });
  });

  describe('TableBody', () => {
    it('renders table body with rows', () => {
      render(
        <Table>
          <TableBody data-testid="body">
            <TableRow>
              <TableCell>Cell 1</TableCell>
            </TableRow>
            <TableRow>
              <TableCell>Cell 2</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      );
      
      expect(screen.getByTestId('body')).toBeInTheDocument();
      expect(screen.getByText('Cell 1')).toBeInTheDocument();
      expect(screen.getByText('Cell 2')).toBeInTheDocument();
    });
  });

  describe('TableFooter', () => {
    it('renders table footer', () => {
      render(
        <Table>
          <TableBody>
            <TableRow>
              <TableCell>Cell</TableCell>
            </TableRow>
          </TableBody>
          <TableFooter data-testid="footer">
            <TableRow>
              <TableCell>Total</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      );
      
      expect(screen.getByTestId('footer')).toBeInTheDocument();
      expect(screen.getByText('Total')).toBeInTheDocument();
    });
  });

  describe('TableHead', () => {
    it('renders table head cell', () => {
      render(
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead data-testid="th">Name</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>Value</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      );
      
      expect(screen.getByTestId('th')).toBeInTheDocument();
      expect(screen.getByRole('columnheader')).toBeInTheDocument();
    });
  });

  describe('TableRow', () => {
    it('renders table row', () => {
      render(
        <Table>
          <TableBody>
            <TableRow data-testid="row">
              <TableCell>Cell</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      );
      
      expect(screen.getByTestId('row')).toBeInTheDocument();
      expect(screen.getByRole('row')).toBeInTheDocument();
    });
  });

  describe('TableCell', () => {
    it('renders table cell', () => {
      render(
        <Table>
          <TableBody>
            <TableRow>
              <TableCell data-testid="cell">Content</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      );
      
      expect(screen.getByTestId('cell')).toBeInTheDocument();
      expect(screen.getByRole('cell')).toBeInTheDocument();
    });

    it('applies custom className to cell', () => {
      render(
        <Table>
          <TableBody>
            <TableRow>
              <TableCell className="custom-cell" data-testid="cell">Content</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      );
      
      expect(screen.getByTestId('cell')).toHaveClass('custom-cell');
    });
  });

  describe('TableCaption', () => {
    it('renders table caption', () => {
      render(
        <Table>
          <TableCaption>A list of items</TableCaption>
          <TableBody>
            <TableRow>
              <TableCell>Cell</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      );
      
      expect(screen.getByText('A list of items')).toBeInTheDocument();
    });
  });

  describe('Complete Table', () => {
    it('renders complete table structure', () => {
      const data = [
        { id: 1, name: 'Product A', price: 100 },
        { id: 2, name: 'Product B', price: 200 },
        { id: 3, name: 'Product C', price: 150 },
      ];
      
      render(
        <Table>
          <TableCaption>Product List</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Price</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((item) => (
              <TableRow key={item.id}>
                <TableCell>{item.id}</TableCell>
                <TableCell>{item.name}</TableCell>
                <TableCell>${item.price}</TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell colSpan={2}>Total</TableCell>
              <TableCell>${data.reduce((sum, item) => sum + item.price, 0)}</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      );
      
      expect(screen.getByText('Product List')).toBeInTheDocument();
      expect(screen.getByText('Product A')).toBeInTheDocument();
      expect(screen.getByText('Product B')).toBeInTheDocument();
      expect(screen.getByText('Product C')).toBeInTheDocument();
      expect(screen.getByText('$450')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('has correct roles', () => {
      render(
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Header</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>Cell</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      );
      
      expect(screen.getByRole('table')).toBeInTheDocument();
      // thead and tbody are both rowgroups
      expect(screen.getAllByRole('rowgroup')).toHaveLength(2);
      expect(screen.getAllByRole('row')).toHaveLength(2);
      expect(screen.getByRole('columnheader')).toBeInTheDocument();
      expect(screen.getByRole('cell')).toBeInTheDocument();
    });
  });
});
