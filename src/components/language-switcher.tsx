'use client';

import { useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Languages } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { locales, localeNames, type Locale } from '@/i18n';

// Cookie name used by next-intl for locale preference
const LOCALE_COOKIE_NAME = 'NEXT_LOCALE';

/**
 * Set locale cookie and reload the page
 * This approach works for Phase 1.5 without locale-based routing
 */
function setLocaleCookie(locale: Locale) {
  // Set cookie with 1 year expiry
  const maxAge = 60 * 60 * 24 * 365; // 1 year in seconds
  document.cookie = `${LOCALE_COOKIE_NAME}=${locale};path=/;max-age=${maxAge};SameSite=Lax`;
}

/**
 * Language Switcher Component
 * 
 * Provides a dropdown menu to switch between Bengali (বাংলা) and English locales.
 * Uses cookie-based locale switching for Phase 1.5 (without locale URL routing).
 * 
 * Usage:
 * ```tsx
 * <LanguageSwitcher />
 * ```
 */
export function LanguageSwitcher() {
  const locale = useLocale() as Locale;
  const router = useRouter();

  /**
   * Switch to a new locale by setting cookie and refreshing
   * This works without URL-based locale routing (Phase 1.5)
   */
  const switchLocale = (newLocale: Locale) => {
    if (newLocale === locale) return;

    // Set the locale cookie
    setLocaleCookie(newLocale);
    
    // Refresh the page to apply the new locale
    router.refresh();
    
    // Force a full page reload to ensure the new locale is applied
    // This is needed because router.refresh() may not update the intl context
    window.location.reload();
  };

  const currentLocaleName = localeNames[locale] || localeNames.en;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2" data-testid="language-switcher">
          <Languages className="h-4 w-4" />
          <span className="hidden sm:inline">{currentLocaleName.flag} {currentLocaleName.native}</span>
          <span className="sm:hidden">{currentLocaleName.flag}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[140px]">
        {locales.map((l) => {
          const { flag, native, english } = localeNames[l];
          const isActive = l === locale;
          
          return (
            <DropdownMenuItem
              key={l}
              onClick={() => switchLocale(l)}
              className={isActive ? 'bg-accent' : ''}
            >
              <span className="mr-2">{flag}</span>
              <span className="flex-1">{native}</span>
              {native !== english && (
                <span className="text-muted-foreground text-xs ml-2">({english})</span>
              )}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Compact language toggle button
 * Switches directly between Bengali and English without dropdown
 * Uses cookie-based locale switching for Phase 1.5 (without locale URL routing)
 */
export function LanguageToggle() {
  const locale = useLocale() as Locale;
  const router = useRouter();

  const toggleLocale = () => {
    const newLocale: Locale = locale === 'bn' ? 'en' : 'bn';
    
    // Set the locale cookie
    setLocaleCookie(newLocale);
    
    // Refresh the page to apply the new locale
    router.refresh();
    
    // Force a full page reload to ensure the new locale is applied
    window.location.reload();
  };

  const currentLocaleName = localeNames[locale];
  const targetLocale = locale === 'bn' ? 'en' : 'bn';
  const targetLocaleName = localeNames[targetLocale];

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={toggleLocale}
      className="gap-1.5"
      title={`Switch to ${targetLocaleName.english}`}
    >
      <span>{currentLocaleName.flag}</span>
      <span className="font-medium">{currentLocaleName.native}</span>
      <span className="text-muted-foreground">/</span>
      <span className="text-muted-foreground">{targetLocaleName.native}</span>
    </Button>
  );
}
