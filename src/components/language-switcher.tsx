'use client';

import { useLocale } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Languages } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { locales, localeNames, type Locale } from '@/i18n';

/**
 * Language Switcher Component
 * 
 * Provides a dropdown menu to switch between Bengali (বাংলা) and English locales.
 * Uses next-intl for locale management and updates the URL path accordingly.
 * Preserves query parameters and hash fragments when switching.
 * 
 * Usage:
 * ```tsx
 * <LanguageSwitcher />
 * ```
 */
export function LanguageSwitcher() {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  /**
   * Switch to a new locale by updating the pathname
   * Preserves query parameters and hash fragments
   */
  const switchLocale = (newLocale: Locale) => {
    if (newLocale === locale) return;

    // Check if current path has a locale prefix
    const hasLocalePrefix = locales.some(
      (l) => pathname.startsWith(`/${l}/`) || pathname === `/${l}`
    );

    // Build the new path with the new locale
    const newPathname = hasLocalePrefix
      ? pathname.replace(new RegExp(`^/(${locales.join('|')})`), `/${newLocale}`)
      : `/${newLocale}${pathname}`;
    
    // Preserve query parameters
    const queryString = searchParams.toString();
    const fullUrl = queryString ? `${newPathname}?${queryString}` : newPathname;
    
    router.push(fullUrl);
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
 * Preserves query parameters when switching
 */
export function LanguageToggle() {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const toggleLocale = () => {
    const newLocale: Locale = locale === 'bn' ? 'en' : 'bn';
    
    // Check if current path has a locale prefix
    const hasLocalePrefix = locales.some(
      (l) => pathname.startsWith(`/${l}/`) || pathname === `/${l}`
    );
    
    // Build the new path with the new locale
    const newPathname = hasLocalePrefix
      ? pathname.replace(new RegExp(`^/(${locales.join('|')})`), `/${newLocale}`)
      : `/${newLocale}${pathname}`;
    
    // Preserve query parameters
    const queryString = searchParams.toString();
    const fullUrl = queryString ? `${newPathname}?${queryString}` : newPathname;
    
    router.push(fullUrl);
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
