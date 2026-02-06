"use client";

import * as React from "react";
import { useCallback, useMemo } from "react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";

/**
 * Price range value
 */
export interface PriceRange {
  min: number;
  max: number;
}

/**
 * PriceRangeFilter component props
 */
interface PriceRangeFilterProps {
  /** Minimum possible price */
  minPrice?: number;
  /** Maximum possible price */
  maxPrice?: number;
  /** Current price range */
  value?: PriceRange;
  /** Default price range */
  defaultValue?: PriceRange;
  /** Callback when price range changes */
  onChange?: (range: PriceRange) => void;
  /** Callback when filter is applied */
  onApply?: (range: PriceRange) => void;
  /** Callback when filter is reset */
  onReset?: () => void;
  /** Currency symbol */
  currency?: string;
  /** Step value for slider */
  step?: number;
  /** Show input fields */
  showInputs?: boolean;
  /** Show apply/reset buttons */
  showButtons?: boolean;
  /** Debounce delay for slider changes (ms) */
  debounceDelay?: number;
  /** Additional CSS classes */
  className?: string;
  /** Orientation of the filter */
  orientation?: "horizontal" | "vertical";
}

/**
 * Format price with currency
 */
function formatPrice(price: number, currency: string = "৳"): string {
  return `${currency}${price.toLocaleString()}`;
}

/**
 * Debounce hook for delayed updates
 */
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = React.useState<T>(value);

  React.useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

/**
 * PriceRangeFilter - Dual-handle slider for filtering products by price
 * 
 * Features:
 * - Dual-handle slider for min/max price
 * - Optional min/max input fields
 * - Apply/Reset buttons
 * - Debounced updates
 * - Keyboard accessible
 * - Responsive design
 * 
 * @example
 * <PriceRangeFilter
 *   minPrice={0}
 *   maxPrice={1000}
 *   value={{ min: 100, max: 500 }}
 *   onChange={(range) => setFilter(range)}
 *   onApply={(range) => applyFilter(range)}
 * />
 */
export function PriceRangeFilter({
  minPrice = 0,
  maxPrice = 1000,
  value,
  defaultValue,
  onChange,
  onApply,
  onReset,
  currency = "$",
  step = 1,
  showInputs = true,
  showButtons = true,
  debounceDelay = 150,
  className,
  orientation = "vertical",
}: PriceRangeFilterProps) {
  // Internal state for controlled/uncontrolled pattern
  const [internalRange, setInternalRange] = React.useState<PriceRange>(
    value ?? defaultValue ?? { min: minPrice, max: maxPrice }
  );

  // Use controlled value if provided
  const currentRange = value ?? internalRange;

  // Debounced range for slider updates
  const debouncedRange = useDebounce(currentRange, debounceDelay);

  // Sync debounced value with onChange
  React.useEffect(() => {
    if (onChange && !value) {
      onChange(debouncedRange);
    }
  }, [debouncedRange, onChange, value]);

  // Handle slider change
  const handleSliderChange = useCallback(
    (values: number[]) => {
      const newRange = { min: values[0], max: values[1] };
      if (value) {
        // Controlled mode
        onChange?.(newRange);
      } else {
        // Uncontrolled mode
        setInternalRange(newRange);
      }
    },
    [value, onChange]
  );

  // Handle min input change
  const handleMinChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newMin = Math.max(
        minPrice,
        Math.min(Number(e.target.value ?? 0), currentRange.max - step)
      );
      const newRange = { ...currentRange, min: newMin };
      if (value) {
        onChange?.(newRange);
      } else {
        setInternalRange(newRange);
      }
    },
    [minPrice, currentRange, step, value, onChange]
  );

  // Handle max input change
  const handleMaxChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newMax = Math.min(
        maxPrice,
        Math.max(Number(e.target.value ?? 0), currentRange.min + step)
      );
      const newRange = { ...currentRange, max: newMax };
      if (value) {
        onChange?.(newRange);
      } else {
        setInternalRange(newRange);
      }
    },
    [maxPrice, currentRange, step, value, onChange]
  );

  // Handle apply
  const handleApply = useCallback(() => {
    onApply?.(currentRange);
  }, [currentRange, onApply]);

  // Handle reset
  const handleReset = useCallback(() => {
    const resetRange = { min: minPrice, max: maxPrice };
    if (!value) {
      setInternalRange(resetRange);
    }
    onReset?.();
    onChange?.(resetRange);
  }, [minPrice, maxPrice, value, onReset, onChange]);

  // Slider values array
  const sliderValues = useMemo(
    () => [currentRange.min, currentRange.max],
    [currentRange]
  );

  // Price labels
  const minLabel = formatPrice(currentRange.min, currency);
  const maxLabel = formatPrice(currentRange.max, currency);
  const rangeLabel = `${minLabel} - ${maxLabel}`;

  const isHorizontal = orientation === "horizontal";

  return (
    <div
      className={cn(
        "space-y-4",
        isHorizontal && "flex items-end gap-4 space-y-0",
        className
      )}
      role="group"
      aria-label="Price range filter"
    >
      {/* Range Display */}
      <div className={cn("space-y-2", isHorizontal && "flex-1")}>
        <div className="flex items-center justify-between">
          <Label className="text-sm font-medium">Price Range</Label>
          <span className="text-sm text-muted-foreground">{rangeLabel}</span>
        </div>

        {/* Slider */}
        <Slider
          value={sliderValues}
          min={minPrice}
          max={maxPrice}
          step={step}
          onValueChange={handleSliderChange}
          className="py-2"
          aria-label="Price range slider"
        />

        {/* Min/Max Labels */}
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{formatPrice(minPrice, currency)}</span>
          <span>{formatPrice(maxPrice, currency)}</span>
        </div>
      </div>

      {/* Input Fields */}
      {showInputs && (
        <div
          className={cn(
            "flex items-center gap-2",
            isHorizontal && "shrink-0"
          )}
        >
          <div className="space-y-1">
            <Label htmlFor="min-price" className="sr-only">
              Minimum price
            </Label>
            <div className="relative">
              <span className="absolute left-2 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                {currency}
              </span>
              <Input
                id="min-price"
                type="number"
                value={currentRange.min}
                onChange={handleMinChange}
                min={minPrice}
                max={currentRange.max - step}
                step={step}
                className="w-24 pl-6"
                aria-label="Minimum price"
                onWheel={(e) => (e.target as HTMLInputElement).blur()}
              />
            </div>
          </div>
          <span className="text-muted-foreground">to</span>
          <div className="space-y-1">
            <Label htmlFor="max-price" className="sr-only">
              Maximum price
            </Label>
            <div className="relative">
              <span className="absolute left-2 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                {currency}
              </span>
              <Input
                id="max-price"
                type="number"
                value={currentRange.max}
                onChange={handleMaxChange}
                min={currentRange.min + step}
                max={maxPrice}
                step={step}
                className="w-24 pl-6"
                aria-label="Maximum price"
                onWheel={(e) => (e.target as HTMLInputElement).blur()}
              />
            </div>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      {showButtons && (
        <div
          className={cn(
            "flex gap-2",
            isHorizontal ? "shrink-0" : "justify-end"
          )}
        >
          <Button variant="outline" size="sm" onClick={handleReset}>
            Reset
          </Button>
          <Button size="sm" onClick={handleApply}>
            Apply
          </Button>
        </div>
      )}
    </div>
  );
}

/**
 * Pre-defined price ranges for quick selection
 */
export const PRESET_PRICE_RANGES = [
  { label: "Under ৳2,500", range: { min: 0, max: 2500 } },
  { label: "৳2,500 to ৳5,000", range: { min: 2500, max: 5000 } },
  { label: "৳5,000 to ৳10,000", range: { min: 5000, max: 10000 } },
  { label: "৳10,000 to ৳20,000", range: { min: 10000, max: 20000 } },
  { label: "Over ৳20,000", range: { min: 20000, max: 1000000 } },
] as const;

/**
 * Props for PriceRangePresets component
 */
interface PriceRangePresetsProps {
  /** Current price range */
  value?: PriceRange;
  /** Callback when a preset is selected */
  onSelect: (range: PriceRange) => void;
  /** Custom presets */
  presets?: readonly { label: string; range: PriceRange }[];
  /** Additional CSS classes */
  className?: string;
}

/**
 * PriceRangePresets - Quick price range selection buttons
 */
export function PriceRangePresets({
  value,
  onSelect,
  presets = PRESET_PRICE_RANGES,
  className,
}: PriceRangePresetsProps) {
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {presets.map((preset) => {
        const isSelected =
          value?.min === preset.range.min && value?.max === preset.range.max;
        return (
          <Button
            key={preset.label}
            variant={isSelected ? "default" : "outline"}
            size="sm"
            onClick={() => onSelect(preset.range)}
            aria-pressed={isSelected}
          >
            {preset.label}
          </Button>
        );
      })}
    </div>
  );
}

export default PriceRangeFilter;
