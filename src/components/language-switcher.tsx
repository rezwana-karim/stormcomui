'use client';

import { useLocale } from 'next-intl';
import { usePathname, useRouter } from 'next/navigation';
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

  /**
   * Switch to a new locale by updating the pathname
   */
  const switchLocale = (newLocale: Locale) => {
    if (newLocale === locale) return;

    // Build the new path with the new locale
    // Handle both cases: with locale prefix (/en/page) and without (/page)
    let newPathname = pathname;
    
    // Check if current path has a locale prefix
    const hasLocalePrefix = locales.some(
      (l) => pathname.startsWith(`/${l}/`) || pathname === `/${l}`
    );
    
    if (hasLocalePrefix) {
      // Replace the existing locale prefix
      newPathname = pathname.replace(new RegExp(`^/(${locales.join('|')})`), `/${newLocale}`);
    } else {
      // Add the new locale prefix
      newPathname = `/${newLocale}${pathname}`;
    }
    
    router.push(newPathname);
  };

  const currentLocaleName = localeNames[locale] || localeNames.en;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2">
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
 */
export function LanguageToggle() {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();

  const toggleLocale = () => {
    const newLocale: Locale = locale === 'bn' ? 'en' : 'bn';
    
    // Build the new path with the new locale
    let newPathname = pathname;
    const hasLocalePrefix = locales.some(
      (l) => pathname.startsWith(`/${l}/`) || pathname === `/${l}`
    );
    
    if (hasLocalePrefix) {
      newPathname = pathname.replace(new RegExp(`^/(${locales.join('|')})`), `/${newLocale}`);
    } else {
      newPathname = `/${newLocale}${pathname}`;
    }
    
    router.push(newPathname);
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
