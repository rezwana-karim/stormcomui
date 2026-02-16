'use client';

/**
 * Advanced Color Picker
 *
 * Popover-based color picker using react-colorful.
 * Features:
 * - Visual hex color picker gradient
 * - Hex input for manual entry
 * - Preset color swatches
 * - Click-outside to close
 */

import { useState, useEffect } from 'react';
import { HexColorPicker } from 'react-colorful';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

interface ColorPickerProps {
  /** Current hex color value (e.g., "#3b82f6") */
  value: string;
  /** Callback when color changes */
  onChange: (color: string) => void;
  /** Optional label displayed above the trigger */
  label?: string;
  /** Optional custom preset colors */
  presets?: string[];
}

const DEFAULT_PRESETS = [
  '#ef4444',
  '#f97316',
  '#f59e0b',
  '#eab308',
  '#84cc16',
  '#22c55e',
  '#10b981',
  '#14b8a6',
  '#06b6d4',
  '#0ea5e9',
  '#3b82f6',
  '#6366f1',
  '#8b5cf6',
  '#a855f7',
  '#d946ef',
  '#ec4899',
  '#000000',
  '#374151',
  '#6b7280',
  '#9ca3af',
  '#d1d5db',
  '#f3f4f6',
  '#f9fafb',
  '#ffffff',
];

export function ColorPicker({
  value,
  onChange,
  label,
  presets,
}: ColorPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [localValue, setLocalValue] = useState(value);

  // Sync local state when the external value changes (e.g., color scheme switch)
  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const handleColorChange = (color: string) => {
    setLocalValue(color);
    onChange(color);
  };

  const handleInputChange = (text: string) => {
    setLocalValue(text);
    // Only propagate valid hex colors
    if (/^#[0-9A-Fa-f]{6}$/.test(text)) {
      onChange(text);
    }
  };

  return (
    <div className="space-y-1.5">
      {label && <Label className="text-xs">{label}</Label>}
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className="w-full justify-start gap-2 text-left font-normal h-9"
            aria-label={`${label ?? 'Color picker'}: ${value}`}
          >
            <div
              className="h-5 w-5 rounded border shrink-0"
              style={{ backgroundColor: value }}
              aria-hidden="true"
            />
            <span className="text-xs font-mono">{value}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-3" align="start">
          <div className="space-y-3">
            <HexColorPicker
              color={localValue}
              onChange={handleColorChange}
              style={{ width: '200px', height: '160px' }}
            />

            <Input
              value={localValue}
              onChange={(e) => handleInputChange(e.target.value)}
              placeholder="#000000"
              className="font-mono text-xs h-8"
              aria-label="Hex color value"
            />

            <div className="grid grid-cols-8 gap-1">
              {(presets ?? DEFAULT_PRESETS).map((preset) => (
                <button
                  key={preset}
                  className="h-5 w-5 rounded border hover:scale-110 transition-transform focus-visible:ring-2 focus-visible:ring-ring"
                  style={{ backgroundColor: preset }}
                  onClick={() => handleColorChange(preset)}
                  title={preset}
                  aria-label={`Select color ${preset}`}
                  type="button"
                />
              ))}
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
