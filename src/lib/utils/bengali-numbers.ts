/**
 * Bengali Number Formatting Utilities
 * 
 * Provides functions to convert Western numerals to Bengali numerals,
 * format currency, and format dates in Bengali locale.
 */

/**
 * Convert Western numerals to Bengali numerals
 * Example: 12345.67 → ১২৩৪৫.৬৭
 */
export function toBengaliNumerals(num: number | string): string {
  const bengaliDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  
  return String(num).replace(/\d/g, (digit) => bengaliDigits[parseInt(digit)]);
}

/**
 * Convert Bengali numerals to Western numerals
 * Example: ১২৩৪৫.৬৭ → 12345.67
 */
export function toWesternNumerals(str: string): string {
  const bengaliToWestern: Record<string, string> = {
    '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
    '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9'
  };
  
  return str.replace(/[০-৯]/g, (digit) => bengaliToWestern[digit] || digit);
}

/**
 * Format currency in Bengali
 * Example: 1234.50 → ৳১,২৩৪.৫০ (with Bengali numerals)
 * Example: 1234.50 → ৳1,234.50 (without Bengali numerals)
 */
export function formatBengaliCurrency(
  amount: number,
  options?: {
    useBengaliNumerals?: boolean;
    currency?: string;
    locale?: 'bn-BD' | 'en-BD';
  }
): string {
  const {
    useBengaliNumerals = false,
    currency = '৳',
    locale = 'bn-BD',
  } = options || {};

  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

  if (useBengaliNumerals) {
    return `${currency}${toBengaliNumerals(formatted)}`;
  }

  return `${currency}${formatted}`;
}

/**
 * Format currency amount (shorthand)
 */
export function formatCurrency(
  amount: number,
  locale: 'en' | 'bn' = 'en'
): string {
  if (locale === 'bn') {
    return formatBengaliCurrency(amount, { useBengaliNumerals: false });
  }
  return `৳${amount.toLocaleString('en-BD', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Format Bengali date
 * Example: 2025-11-25 → ২৫ নভেম্বর ২০২৫ (with Bengali numerals)
 * Example: 2025-11-25 → 25 নভেম্বর 2025 (without Bengali numerals)
 */
export function formatBengaliDate(
  date: Date,
  options?: {
    useBengaliNumerals?: boolean;
    format?: 'long' | 'short' | 'medium';
  }
): string {
  const { useBengaliNumerals = false, format = 'long' } = options || {};

  let dateFormat: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  };

  if (format === 'short') {
    dateFormat = {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    };
  } else if (format === 'medium') {
    dateFormat = {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    };
  }

  const formatted = new Intl.DateTimeFormat('bn-BD', dateFormat).format(date);

  if (useBengaliNumerals) {
    return toBengaliNumerals(formatted);
  }

  return formatted;
}

/**
 * Format phone number in Bengali format
 * Example: +8801812345678 → +৮৮০১৮১২-৩৪৫৬৭৮ (with Bengali numerals)
 * Example: +8801812345678 → +8801812-345678 (without Bengali numerals)
 */
export function formatBengaliPhone(
  phone: string,
  options?: {
    useBengaliNumerals?: boolean;
    includeCountryCode?: boolean;
  }
): string {
  const { useBengaliNumerals = false, includeCountryCode = true } = options || {};

  // Clean the phone number
  let cleaned = phone.replace(/\D/g, '');

  // Handle Bangladesh country code
  if (cleaned.startsWith('880')) {
    cleaned = cleaned.substring(3);
  } else if (cleaned.startsWith('0')) {
    cleaned = cleaned.substring(1);
  }

  // Format: +880XXXX-XXXXXX
  const formatted = includeCountryCode
    ? `+880${cleaned.substring(0, 4)}-${cleaned.substring(4)}`
    : `0${cleaned.substring(0, 4)}-${cleaned.substring(4)}`;

  if (useBengaliNumerals) {
    return toBengaliNumerals(formatted);
  }

  return formatted;
}

/**
 * Format number with Bengali locale
 */
export function formatNumber(
  num: number,
  locale: 'en' | 'bn' = 'en',
  useBengaliNumerals: boolean = false
): string {
  const formatted = num.toLocaleString(locale === 'bn' ? 'bn-BD' : 'en-BD');
  
  if (locale === 'bn' && useBengaliNumerals) {
    return toBengaliNumerals(formatted);
  }
  
  return formatted;
}

/**
 * Get Bengali month name
 */
export function getBengaliMonth(monthIndex: number): string {
  const months = [
    'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
    'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'
  ];
  return months[monthIndex] || '';
}

/**
 * Get Bengali day name
 */
export function getBengaliDay(dayIndex: number): string {
  const days = [
    'রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার',
    'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'
  ];
  return days[dayIndex] || '';
}

/**
 * Get time-based greeting in Bengali
 */
export function getBengaliGreeting(): string {
  const hour = new Date().getHours();
  
  if (hour >= 5 && hour < 12) {
    return 'সুপ্রভাত'; // Good morning
  } else if (hour >= 12 && hour < 17) {
    return 'শুভ অপরাহ্ন'; // Good afternoon
  } else if (hour >= 17 && hour < 21) {
    return 'শুভ সন্ধ্যা'; // Good evening
  } else {
    return 'শুভ রাত্রি'; // Good night
  }
}
