import { getRequestConfig } from 'next-intl/server';

// Supported locales
export const locales = ['en', 'bn'] as const;
export type Locale = (typeof locales)[number];

export default getRequestConfig(async ({ locale }) => {
  // Ensure locale is defined and valid
  const validLocale = locale || 'bn';
  
  return {
    locale: validLocale,
    messages: (await import(`./messages/${validLocale}.json`)).default,
  };
});
