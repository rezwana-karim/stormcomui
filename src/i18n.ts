import { getRequestConfig } from 'next-intl/server';

// Cookie name for locale preference (must match the one in language-switcher.tsx)
export const LOCALE_COOKIE_NAME = 'NEXT_LOCALE';

/**
 * Supported locales for the application
 * - 'en': English (US)
 * - 'bn': Bengali (Bangladesh)
 */
export const locales = ['en', 'bn'] as const;
export type Locale = (typeof locales)[number];

/**
 * Default locale for the application
 * Bengali is the default for Bangladesh market where 85% prefer Bengali UI
 */
export const defaultLocale: Locale = 'bn';

/**
 * Locale display names for UI
 */
export const localeNames: Record<Locale, { native: string; english: string; flag: string }> = {
  en: { native: 'English', english: 'English', flag: '🇺🇸' },
  bn: { native: 'বাংলা', english: 'Bengali', flag: '🇧🇩' },
};

/**
 * Check if a string is a valid locale
 */
export function isValidLocale(locale: string): locale is Locale {
  return locales.includes(locale as Locale);
}

/**
 * Get request configuration for next-intl
 * This is called for each request to load the appropriate messages
 * 
 * For Phase 1.5 (without locale URL routing), the locale is determined by:
 * 1. requestLocale from the caller (e.g., layout that reads the cookie)
 * 2. Fall back to defaultLocale (bn)
 */
export default getRequestConfig(async ({ requestLocale }) => {
  // Get the locale from the request (provided by caller or future URL routing)
  let locale = await requestLocale;
  
  // Validate that the incoming locale is valid, fallback to default
  if (!locale || !isValidLocale(locale)) {
    locale = defaultLocale;
  }

  return {
    locale,
    messages: (await import(`./messages/${locale}.json`)).default,
    timeZone: 'Asia/Dhaka', // Bangladesh timezone
    now: new Date(),
    // Format options for numbers and dates
    formats: {
      dateTime: {
        short: {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        },
        long: {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
          weekday: 'long',
        },
      },
      number: {
        currency: {
          style: 'currency',
          currency: 'BDT',
        },
        percent: {
          style: 'percent',
          minimumFractionDigits: 0,
          maximumFractionDigits: 2,
        },
      },
    },
  };
});
