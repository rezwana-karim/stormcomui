// src/lib/utils/date-parsing.ts

/**
 * Parsed date range result
 */
export interface ParsedDateRange {
  fromDate: Date;
  toDate: Date;
}

/**
 * Options for date range parsing
 */
export interface DateRangeOptions {
  /** Start date parameter (from/startDate) */
  from?: string | null;
  /** End date parameter (to/endDate) */
  to?: string | null;
  /** Default range in days if no dates provided (default: 30) */
  defaultRangeDays?: number;
}

/**
 * Checks if a date string appears to be date-only (no time component)
 * 
 * This checks if the parsed Date object has time components at midnight (00:00:00.000)
 * using UTC methods to avoid timezone-dependent behavior.
 * 
 * @param dateStr - The date string to check
 * @returns true if the date appears to be date-only (time at midnight UTC)
 */
function isDateOnly(dateStr: string): boolean {
  const date = new Date(dateStr);
  return (
    date.getUTCHours() === 0 &&
    date.getUTCMinutes() === 0 &&
    date.getUTCSeconds() === 0 &&
    date.getUTCMilliseconds() === 0
  );
}

/**
 * Parses and normalizes a date range for analytics queries.
 * 
 * This utility ensures consistent date handling across analytics endpoints:
 * - Date-only strings are normalized to start/end of day
 * - Supports both legacy (from/to) and new (startDate/endDate) parameter names
 * - Provides sensible defaults when dates are not specified
 * 
 * @param options - Date range parsing options
 * @returns Normalized date range with fromDate and toDate
 * 
 * @example
 * // Parse with explicit dates
 * const range = parseDateRange({ from: '2024-01-01', to: '2024-01-31' });
 * // range.fromDate = 2024-01-01T00:00:00.000
 * // range.toDate = 2024-01-31T23:59:59.999
 * 
 * @example
 * // Parse with default 30-day range
 * const range = parseDateRange({});
 * // range.fromDate = now - 30 days at 00:00:00
 * // range.toDate = now at 23:59:59
 */
export function parseDateRange(options: DateRangeOptions = {}): ParsedDateRange {
  const { from, to, defaultRangeDays = 30 } = options;

  // Parse toDate and set to end of day if it's a date-only string or not provided
  const toDate = to ? new Date(to) : new Date();
  if (!to || isDateOnly(to)) {
    // Set to end of day to include all data for that day
    toDate.setHours(23, 59, 59, 999);
  }

  // Parse fromDate and set to start of day if it's a date-only string
  let fromDate: Date;
  if (from) {
    fromDate = new Date(from);
    if (isDateOnly(from)) {
      fromDate.setHours(0, 0, 0, 0);
    }
  } else {
    // Default to N days before toDate
    fromDate = new Date(toDate.getTime() - defaultRangeDays * 24 * 60 * 60 * 1000);
    fromDate.setHours(0, 0, 0, 0);
  }

  return { fromDate, toDate };
}
