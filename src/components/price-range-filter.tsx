"use client";

import * as React from "react";
import { IconCurrencyDollar, IconX } from "@tabler/icons-react";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { formatCurrency } from "@/lib/utils";

export interface PriceRange {
  min: number;
  max: number;
}

interface PriceRangeFilterProps {
  /** Minimum allowed price */
  minPrice?: number;
  /** Maximum allowed price */
  maxPrice?: number;
  /** Current price range value */
  value?: PriceRange;
  /** Default price range */
  defaultValue?: PriceRange;
  /** Callback when price range changes */
  onChange?: (range: PriceRange) => void;
  /** Callback when price range is committed (on blur or slider release) */
  onCommit?: (range: PriceRange) => void;
  /** Step size for the slider */
  step?: number;
  /** Currency code for formatting */
  currency?: string;
  /** Show input fields for manual entry */
  showInputs?: boolean;
  /** Show reset button */
  showReset?: boolean;
  /** Custom class name */
  className?: string;
  /** Label for the filter */
  label?: string;
  /** Whether the filter is disabled */
  disabled?: boolean;
}

export function PriceRangeFilter({
  minPrice = 0,
  maxPrice = 1000,
  value,
  defaultValue,
  onChange,
  onCommit,
  step = 1,
  currency = "BDT",
  showInputs = true,
  showReset = true,
  className,
  label = "Price Range",
  disabled = false,
}: PriceRangeFilterProps) {
  const [internalValue, setInternalValue] = React.useState<PriceRange>(() => {
    if (value) return value;
    if (defaultValue) return defaultValue;
    return { min: minPrice, max: maxPrice };
  });

  // Sync with controlled value
  React.useEffect(() => {
    if (value) {
      setInternalValue(value);
    }
  }, [value]);

  const currentValue = value ?? internalValue;

  const handleSliderChange = (values: number[]) => {
    const newRange = { min: values[0], max: values[1] };
    setInternalValue(newRange);
    onChange?.(newRange);
  };

  const handleSliderCommit = (values: number[]) => {
    const newRange = { min: values[0], max: values[1] };
    onCommit?.(newRange);
  };

  const handleMinInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newMin = parseFloat(e.target.value ?? '0');
    const clampedMin = Math.max(minPrice, Math.min(newMin, currentValue.max));
    const newRange = { min: clampedMin, max: currentValue.max };
    setInternalValue(newRange);
    onChange?.(newRange);
  };

  const handleMaxInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newMax = parseFloat(e.target.value ?? '0');
    const clampedMax = Math.min(maxPrice, Math.max(newMax, currentValue.min));
    const newRange = { min: currentValue.min, max: clampedMax };
    setInternalValue(newRange);
    onChange?.(newRange);
  };

  const handleInputBlur = () => {
    onCommit?.(currentValue);
  };

  const handleReset = () => {
    const resetRange = { min: minPrice, max: maxPrice };
    setInternalValue(resetRange);
    onChange?.(resetRange);
    onCommit?.(resetRange);
  };

  const isModified =
    currentValue.min !== minPrice || currentValue.max !== maxPrice;

  // Format for display
  const formatPrice = (price: number) => {
    return formatCurrency(price, currency);
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium">{label}</Label>
        {showReset && isModified && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReset}
            disabled={disabled}
            className="h-6 px-2 text-xs"
          >
            <IconX className="size-3 mr-1" />
            Reset
          </Button>
        )}
      </div>

      {/* Slider */}
      <div className="px-2">
        <Slider
          min={minPrice}
          max={maxPrice}
          step={step}
          value={[currentValue.min, currentValue.max]}
          onValueChange={handleSliderChange}
          onValueCommit={handleSliderCommit}
          disabled={disabled}
          className="w-full"
        />
      </div>

      {/* Price display / inputs */}
      {showInputs ? (
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <Label className="text-xs text-muted-foreground mb-1 block">
              Min
            </Label>
            <div className="relative">
              <IconCurrencyDollar className="absolute left-2 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                type="number"
                min={minPrice}
                max={currentValue.max}
                step={step}
                value={currentValue.min}
                onChange={handleMinInputChange}
                onBlur={handleInputBlur}
                onWheel={(e) => (e.target as HTMLInputElement).blur()}
                disabled={disabled}
                className="pl-7 h-8 text-sm"
              />
            </div>
          </div>
          <span className="text-muted-foreground pt-5">—</span>
          <div className="flex-1">
            <Label className="text-xs text-muted-foreground mb-1 block">
              Max
            </Label>
            <div className="relative">
              <IconCurrencyDollar className="absolute left-2 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                type="number"
                min={currentValue.min}
                max={maxPrice}
                step={step}
                value={currentValue.max}
                onChange={handleMaxInputChange}
                onBlur={handleInputBlur}
                onWheel={(e) => (e.target as HTMLInputElement).blur()}
                disabled={disabled}
                className="pl-7 h-8 text-sm"
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            {formatPrice(currentValue.min)}
          </span>
          <span className="text-muted-foreground">—</span>
          <span className="text-muted-foreground">
            {formatPrice(currentValue.max)}
          </span>
        </div>
      )}

      {/* Summary badge */}
      {isModified && (
        <div className="text-xs text-center text-muted-foreground bg-muted/50 rounded-md py-1.5">
          Showing products from {formatPrice(currentValue.min)} to{" "}
          {formatPrice(currentValue.max)}
        </div>
      )}
    </div>
  );
}

// Compact variant for filter panels
export function PriceRangeFilterCompact({
  minPrice = 0,
  maxPrice = 1000,
  value,
  onChange,
  onCommit,
  step = 1,
  currency = "BDT",
  disabled = false,
}: Omit<
  PriceRangeFilterProps,
  "showInputs" | "showReset" | "label" | "className"
>) {
  const currentValue = value ?? { min: minPrice, max: maxPrice };

  const handleSliderChange = (values: number[]) => {
    onChange?.({ min: values[0], max: values[1] });
  };

  const handleSliderCommit = (values: number[]) => {
    onCommit?.({ min: values[0], max: values[1] });
  };

  const formatPrice = (price: number) => formatCurrency(price, currency);

  return (
    <div className="space-y-2">
      <Slider
        min={minPrice}
        max={maxPrice}
        step={step}
        value={[currentValue.min, currentValue.max]}
        onValueChange={handleSliderChange}
        onValueCommit={handleSliderCommit}
        disabled={disabled}
        className="w-full"
      />
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{formatPrice(currentValue.min)}</span>
        <span>{formatPrice(currentValue.max)}</span>
      </div>
    </div>
  );
}

// Hook for managing price filter state with URL params
export function usePriceRangeFilter(options?: {
  minPrice?: number;
  maxPrice?: number;
  paramName?: string;
}) {
  const { minPrice = 0, maxPrice = 1000, paramName = "price" } = options ?? {};
  const [range, setRange] = React.useState<PriceRange>({
    min: minPrice,
    max: maxPrice,
  });

  // Parse from URL on mount
  React.useEffect(() => {
    if (typeof window === "undefined") return;

    const params = new URLSearchParams(window.location.search);
    const priceParam = params.get(paramName);

    if (priceParam) {
      const [min, max] = priceParam.split("-").map(Number);
      if (!isNaN(min) && !isNaN(max)) {
        setRange({
          min: Math.max(minPrice, min),
          max: Math.min(maxPrice, max),
        });
      }
    }
  }, [minPrice, maxPrice, paramName]);

  const updateURL = React.useCallback(
    (newRange: PriceRange) => {
      if (typeof window === "undefined") return;

      const params = new URLSearchParams(window.location.search);

      if (newRange.min === minPrice && newRange.max === maxPrice) {
        params.delete(paramName);
      } else {
        params.set(paramName, `${newRange.min}-${newRange.max}`);
      }

      const newURL = params.toString()
        ? `${window.location.pathname}?${params.toString()}`
        : window.location.pathname;

      window.history.replaceState({}, "", newURL);
    },
    [minPrice, maxPrice, paramName]
  );

  const handleChange = React.useCallback((newRange: PriceRange) => {
    setRange(newRange);
  }, []);

  const handleCommit = React.useCallback(
    (newRange: PriceRange) => {
      setRange(newRange);
      updateURL(newRange);
    },
    [updateURL]
  );

  const reset = React.useCallback(() => {
    const resetRange = { min: minPrice, max: maxPrice };
    setRange(resetRange);
    updateURL(resetRange);
  }, [minPrice, maxPrice, updateURL]);

  return {
    range,
    setRange: handleChange,
    commitRange: handleCommit,
    reset,
    isModified: range.min !== minPrice || range.max !== maxPrice,
  };
}
