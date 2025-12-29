/**
 * Bengali Number Formatting Utilities
 * 
 * Provides utilities for converting and formatting numbers, currency,
 * dates, and phone numbers in Bengali (বাংলা) format.
 * 
 * Bengali numerals: ০১২৩৪৫৬৭৮৯
 * Western numerals: 0123456789
 */

/**
 * Bengali digit mapping (index = Western digit)
 */
const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'] as const;

/**
 * Western digit mapping (for reverse conversion)
 */
const WESTERN_DIGITS: Record<string, string> = {
  '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
  '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
};

/**
 * Convert Western numerals to Bengali numerals
 * 
 * @example
 * toBengaliNumerals(12345.67) // "১২৩৪৫.৬৭"
 * toBengaliNumerals("2025") // "২০২৫"
 */
export function toBengaliNumerals(num: number | string): string {
  return String(num).replace(/\d/g, (digit) => BENGALI_DIGITS[parseInt(digit, 10)]);
}

/**
 * Convert Bengali numerals to Western numerals
 * 
 * @example
 * toWesternNumerals("১২৩৪৫") // "12345"
 * toWesternNumerals("০১৮১২-৩৪৫৬৭৮") // "01812-345678"
 */
export function toWesternNumerals(str: string): string {
  return str.replace(/[০-৯]/g, (digit) => WESTERN_DIGITS[digit] || digit);
}

/**
 * Check if a string contains Bengali numerals
 * 
 * @example
 * hasBengaliNumerals("১২৩") // true
 * hasBengaliNumerals("123") // false
 */
export function hasBengaliNumerals(str: string): boolean {
  return /[০-৯]/.test(str);
}

/**
 * Check if a string contains Bengali characters (not just numerals)
 * 
 * @example
 * hasBengaliText("হ্যালো") // true
 * hasBengaliText("hello") // false
 */
export function hasBengaliText(str: string): boolean {
  // Bengali Unicode range: U+0980 to U+09FF
  return /[\u0980-\u09FF]/.test(str);
}

/**
 * Currency formatting options
 */
export interface BengaliCurrencyOptions {
  /** Use Bengali numerals (০১২৩৪৫৬৭৮৯) instead of Western (0123456789) */
  useBengaliNumerals?: boolean;
  /** Currency symbol (default: ৳ for BDT) */
  currency?: string;
  /** Show currency symbol (default: true) */
  showSymbol?: boolean;
  /** Minimum fraction digits (default: 2) */
  minimumFractionDigits?: number;
  /** Maximum fraction digits (default: 2) */
  maximumFractionDigits?: number;
  /** Use Indian/Bangladesh number grouping (12,34,567) vs Western (1,234,567) */
  useIndianGrouping?: boolean;
}

/**
 * Format currency in Bengali style
 * Supports both Taka symbol (৳) and BDT text format
 * 
 * @example
 * formatBengaliCurrency(1234.50) // "৳1,234.50"
 * formatBengaliCurrency(1234.50, { useBengaliNumerals: true }) // "৳১,২৩৪.৫০"
 * formatBengaliCurrency(1234.50, { currency: "Tk " }) // "Tk 1,234.50"
 * formatBengaliCurrency(1234567, { useIndianGrouping: true }) // "৳12,34,567.00"
 */
export function formatBengaliCurrency(
  amount: number,
  options: BengaliCurrencyOptions = {}
): string {
  const {
    useBengaliNumerals = false,
    currency = '৳',
    showSymbol = true,
    minimumFractionDigits = 2,
    maximumFractionDigits = 2,
    useIndianGrouping = false,
  } = options;

  let formatted: string;

  if (useIndianGrouping) {
    // Indian/Bangladesh grouping: last 3 digits, then 2-digit groups from right
    // Examples: 12,34,567 (12 lakh 34 thousand 567)
    //          1,23,45,678 (1 crore 23 lakh 45 thousand 678)
    // Note: A single digit at the start is valid and expected for large numbers
    const [integerPart, decimalPart] = amount.toFixed(maximumFractionDigits).split('.');
    const absInteger = integerPart.replace('-', '');
    const isNegative = amount < 0;
    
    let result = '';
    const len = absInteger.length;
    
    if (len <= 3) {
      result = absInteger;
    } else {
      // Last 3 digits
      result = absInteger.slice(-3);
      let remaining = absInteger.slice(0, -3);
      
      // Group remaining digits in pairs from right to left
      // This correctly handles the Indian numbering system where groups
      // of 2 digits are used after the initial 3 digits (thousands)
      while (remaining.length > 0) {
        const group = remaining.slice(-2);
        result = group + ',' + result;
        remaining = remaining.slice(0, -2);
      }
    }
    
    formatted = (isNegative ? '-' : '') + result;
    if (decimalPart) {
      formatted += '.' + decimalPart;
    }
  } else {
    // Standard Western grouping using Intl
    formatted = new Intl.NumberFormat('en-BD', {
      minimumFractionDigits,
      maximumFractionDigits,
    }).format(amount);
  }

  if (useBengaliNumerals) {
    formatted = toBengaliNumerals(formatted);
  }

  return showSymbol ? `${currency}${formatted}` : formatted;
}

/**
 * Format a number with optional Bengali numerals
 * 
 * @example
 * formatBengaliNumber(12345.67) // "12,345.67"
 * formatBengaliNumber(12345.67, true) // "১২,৩৪৫.৬৭"
 */
export function formatBengaliNumber(
  num: number,
  useBengaliNumerals = false,
  locale = 'en-BD'
): string {
  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(num);

  return useBengaliNumerals ? toBengaliNumerals(formatted) : formatted;
}

/**
 * Format a date in Bengali
 * 
 * @example
 * formatBengaliDate(new Date('2025-11-25')) // "২৫ নভেম্বর ২০২৫"
 * formatBengaliDate(new Date(), { useBengaliNumerals: false }) // "25 নভেম্বর 2025"
 */
export function formatBengaliDate(
  date: Date,
  options: {
    useBengaliNumerals?: boolean;
    format?: 'short' | 'long' | 'full';
  } = {}
): string {
  const { useBengaliNumerals = true, format = 'long' } = options;

  let dateTimeFormat: Intl.DateTimeFormatOptions;
  
  switch (format) {
    case 'short':
      dateTimeFormat = { day: 'numeric', month: 'short', year: 'numeric' };
      break;
    case 'full':
      dateTimeFormat = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
      break;
    case 'long':
    default:
      dateTimeFormat = { day: 'numeric', month: 'long', year: 'numeric' };
      break;
  }

  const formatted = new Intl.DateTimeFormat('bn-BD', dateTimeFormat).format(date);
  
  // Bengali Intl already uses Bengali numerals, but we may want to convert back
  if (!useBengaliNumerals) {
    return toWesternNumerals(formatted);
  }
  
  return formatted;
}

/**
 * Format a phone number in Bengali
 * Bangladesh phone numbers: +880 XXXX-XXXXXX
 * 
 * @example
 * formatBengaliPhoneNumber("01812345678") // "+৮৮০১৮১২-৩৪৫৬৭৮"
 * formatBengaliPhoneNumber("+8801812345678") // "+৮৮০১৮১২-৩৪৫৬৭৮"
 * formatBengaliPhoneNumber("01812345678", false) // "+8801812-345678"
 */
export function formatBengaliPhoneNumber(
  phone: string,
  useBengaliNumerals = true
): string {
  // Remove all non-digit characters
  const digits = phone.replace(/\D/g, '');
  
  let normalized: string;
  
  // Handle different formats
  if (digits.startsWith('880')) {
    // Already has country code
    normalized = digits;
  } else if (digits.startsWith('0')) {
    // Local format (01812345678)
    normalized = '880' + digits.slice(1);
  } else {
    // Assume it's a local number without leading 0
    normalized = '880' + digits;
  }
  
  // Format: +880 XXXX-XXXXXX (for 11-digit mobile numbers)
  const countryCode = normalized.slice(0, 3);
  const operatorCode = normalized.slice(3, 7);
  const subscriberNumber = normalized.slice(7);
  
  const formatted = `+${countryCode}${operatorCode}-${subscriberNumber}`;
  
  return useBengaliNumerals ? toBengaliNumerals(formatted) : formatted;
}

/**
 * Format a percentage in Bengali
 * 
 * @example
 * formatBengaliPercentage(25.5) // "২৫.৫%"
 * formatBengaliPercentage(25.5, false) // "25.5%"
 */
export function formatBengaliPercentage(
  value: number,
  useBengaliNumerals = true
): string {
  const formatted = new Intl.NumberFormat('bn-BD', {
    style: 'percent',
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  }).format(value / 100);
  
  if (!useBengaliNumerals) {
    return toWesternNumerals(formatted);
  }
  
  return formatted;
}

/**
 * Get Bengali ordinal suffix
 * 
 * @example
 * getBengaliOrdinal(1) // "১ম"
 * getBengaliOrdinal(2) // "২য়"
 * getBengaliOrdinal(3) // "৩য়"
 * getBengaliOrdinal(4) // "৪র্থ"
 */
export function getBengaliOrdinal(num: number, useBengaliNumerals = true): string {
  const bengaliNum = useBengaliNumerals ? toBengaliNumerals(num) : String(num);
  
  // Bengali ordinal suffixes
  if (num === 1) return `${bengaliNum}ম`;
  if (num === 2 || num === 3) return `${bengaliNum}য়`;
  if (num === 4) return `${bengaliNum}র্থ`;
  if (num === 5) return `${bengaliNum}ম`;
  if (num === 6) return `${bengaliNum}ষ্ঠ`;
  
  // For numbers 7 and above, use generic suffix
  return `${bengaliNum}তম`;
}

/**
 * Format time of day greeting in Bengali
 * 
 * @example
 * getBengaliGreeting(new Date('2025-01-01T08:00:00')) // "সুপ্রভাত"
 * getBengaliGreeting(new Date('2025-01-01T14:00:00')) // "শুভ অপরাহ্ন"
 * getBengaliGreeting(new Date('2025-01-01T18:00:00')) // "শুভ সন্ধ্যা"
 * getBengaliGreeting(new Date('2025-01-01T22:00:00')) // "শুভ রাত্রি"
 */
export function getBengaliGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  
  if (hour >= 5 && hour < 12) {
    return 'সুপ্রভাত'; // Good morning
  } else if (hour >= 12 && hour < 17) {
    return 'শুভ অপরাহ্ন'; // Good afternoon
  } else if (hour >= 17 && hour < 20) {
    return 'শুভ সন্ধ্যা'; // Good evening
  } else {
    return 'শুভ রাত্রি'; // Good night
  }
}

/**
 * Format relative time in Bengali
 * 
 * @example
 * formatBengaliRelativeTime(-1, 'day') // "গতকাল"
 * formatBengaliRelativeTime(1, 'day') // "আগামীকাল"
 * formatBengaliRelativeTime(-5, 'minute') // "৫ মিনিট আগে"
 */
export function formatBengaliRelativeTime(
  value: number,
  unit: Intl.RelativeTimeFormatUnit
): string {
  const rtf = new Intl.RelativeTimeFormat('bn', { numeric: 'auto' });
  return rtf.format(value, unit);
}
