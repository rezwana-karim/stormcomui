/**
 * @vitest-environment jsdom
 * 
 * Component Tests for Input
 * 
 * Tests the Input component styling and behavior.
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Input } from '@/components/ui/input';

describe('Input Component', () => {
  describe('Rendering', () => {
    it('renders input element', () => {
      render(<Input placeholder="Enter text" />);
      
      expect(screen.getByPlaceholderText('Enter text')).toBeInTheDocument();
    });

    it('renders with correct type', () => {
      render(<Input type="email" data-testid="input" />);
      
      expect(screen.getByTestId('input')).toHaveAttribute('type', 'email');
    });

    it('renders password input', () => {
      render(<Input type="password" data-testid="input" />);
      
      expect(screen.getByTestId('input')).toHaveAttribute('type', 'password');
    });

    it('renders with value', () => {
      render(<Input defaultValue="Hello World" data-testid="input" />);
      
      expect(screen.getByTestId('input')).toHaveValue('Hello World');
    });
  });

  describe('Styling', () => {
    it('has correct base styles', () => {
      render(<Input data-testid="input" />);
      
      const input = screen.getByTestId('input');
      expect(input).toHaveClass('h-9');
      expect(input).toHaveClass('w-full');
      expect(input).toHaveClass('rounded-md');
    });

    it('applies custom className', () => {
      render(<Input className="custom-input" data-testid="input" />);
      
      expect(screen.getByTestId('input')).toHaveClass('custom-input');
    });

    it('merges custom className with defaults', () => {
      render(<Input className="custom-input" data-testid="input" />);
      
      const input = screen.getByTestId('input');
      expect(input).toHaveClass('custom-input');
      expect(input).toHaveClass('w-full');
    });
  });

  describe('Interactions', () => {
    it('handles text input', () => {
      render(<Input data-testid="input" />);
      
      const input = screen.getByTestId('input');
      fireEvent.change(input, { target: { value: 'New value' } });
      
      expect(input).toHaveValue('New value');
    });

    it('calls onChange handler', () => {
      const handleChange = vi.fn();
      render(<Input onChange={handleChange} data-testid="input" />);
      
      fireEvent.change(screen.getByTestId('input'), { target: { value: 'test' } });
      
      expect(handleChange).toHaveBeenCalledTimes(1);
    });

    it('calls onFocus handler', () => {
      const handleFocus = vi.fn();
      render(<Input onFocus={handleFocus} data-testid="input" />);
      
      fireEvent.focus(screen.getByTestId('input'));
      
      expect(handleFocus).toHaveBeenCalledTimes(1);
    });

    it('calls onBlur handler', () => {
      const handleBlur = vi.fn();
      render(<Input onBlur={handleBlur} data-testid="input" />);
      
      fireEvent.blur(screen.getByTestId('input'));
      
      expect(handleBlur).toHaveBeenCalledTimes(1);
    });
  });

  describe('States', () => {
    it('can be disabled', () => {
      render(<Input disabled data-testid="input" />);
      
      expect(screen.getByTestId('input')).toBeDisabled();
    });

    it('disabled input is visually indicated', () => {
      render(<Input disabled data-testid="input" />);
      
      const input = screen.getByTestId('input');
      expect(input).toBeDisabled();
      expect(input).toHaveAttribute('disabled');
    });

    it('can be required', () => {
      render(<Input required data-testid="input" />);
      
      expect(screen.getByTestId('input')).toBeRequired();
    });

    it('can be readonly', () => {
      render(<Input readOnly data-testid="input" />);
      
      expect(screen.getByTestId('input')).toHaveAttribute('readonly');
    });
  });

  describe('Accessibility', () => {
    it('has correct role', () => {
      render(<Input data-testid="input" />);
      
      expect(screen.getByRole('textbox')).toBeInTheDocument();
    });

    it('supports aria-label', () => {
      render(<Input aria-label="Username" data-testid="input" />);
      
      expect(screen.getByRole('textbox', { name: 'Username' })).toBeInTheDocument();
    });

    it('supports aria-describedby', () => {
      render(
        <>
          <Input aria-describedby="help-text" data-testid="input" />
          <span id="help-text">Enter your username</span>
        </>
      );
      
      expect(screen.getByTestId('input')).toHaveAttribute('aria-describedby', 'help-text');
    });

    it('supports aria-invalid', () => {
      render(<Input aria-invalid="true" data-testid="input" />);
      
      expect(screen.getByTestId('input')).toHaveAttribute('aria-invalid', 'true');
    });
  });

  describe('File Input', () => {
    it('renders file input', () => {
      render(<Input type="file" data-testid="input" />);
      
      expect(screen.getByTestId('input')).toHaveAttribute('type', 'file');
    });
  });

  describe('Number Input', () => {
    it('renders number input', () => {
      render(<Input type="number" data-testid="input" />);
      
      expect(screen.getByTestId('input')).toHaveAttribute('type', 'number');
    });

    it('accepts min and max attributes', () => {
      render(<Input type="number" min={0} max={100} data-testid="input" />);
      
      const input = screen.getByTestId('input');
      expect(input).toHaveAttribute('min', '0');
      expect(input).toHaveAttribute('max', '100');
    });
  });
});
