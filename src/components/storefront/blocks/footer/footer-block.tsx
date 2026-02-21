"use client";
/**
 * Footer Block Variants
 *
 * Ported from tailwind-css-prebuild-ui-themes marketing/footers.
 * Variants:
 *  – four-column      : 4-column link grid + social + copyright
 *  – simple-centered  : centred logo + links + copyright
 *  – with-newsletter  : 4-column + inline newsletter form
 *  – dark             : force dark background regardless of theme
 *
 * All colours use CSS theme variables.
 */

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Facebook, Instagram, Twitter, Youtube, Music2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { FooterBlockProps, SocialLink, FooterColumn } from "../types";

// ── Social icon map ────────────────────────────────────────────────────
const SOCIAL_ICONS: Record<string, React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>> = {
  facebook: Facebook,
  instagram: Instagram,
  twitter: Twitter,
  youtube: Youtube,
  tiktok: Music2,
  // pinterest: use tiktok as placeholder (Pinterest not in lucide-react)
  pinterest: Music2,
} as const;

// ── Social links row ──────────────────────────────────────────────────
function SocialLinks({
  links,
  dark,
}: {
  links: SocialLink[];
  dark?: boolean;
}) {
  return (
    <div className="flex gap-3">
      {links.map((link) => {
        const Icon = SOCIAL_ICONS[link.platform] ?? Facebook;
        const platformName = link.platform.charAt(0).toUpperCase() + link.platform.slice(1);
        return (
          <a
            key={link.platform}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "size-9 rounded-full flex items-center justify-center transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none",
              dark
                ? "bg-white/10 text-white/70 hover:bg-white/20 hover:text-white"
                : "bg-muted text-muted-foreground hover:bg-muted-foreground/20 hover:text-foreground",
            )}
            aria-label={`Follow us on ${platformName}`}
          >
            <Icon className="size-4" aria-hidden="true" />
          </a>
        );
      })}
    </div>
  );
}

// ── Column link list ──────────────────────────────────────────────────
function FooterLinkColumn({
  column,
  dark,
}: {
  column: FooterColumn;
  dark?: boolean;
}) {
  return (
    <div>
      <h3
        className={cn(
          "text-sm font-semibold",
          dark ? "text-white" : "text-foreground",
        )}
      >
        {column.title}
      </h3>
      <ul role="list" className="mt-4 space-y-3">
        {column.links.map((link) => (
          <li key={link.name}>
            <Link
              href={link.href}
              className={cn(
                "text-sm transition-colors",
                dark
                  ? "text-white/60 hover:text-white"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {link.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── Newsletter form (inline) ──────────────────────────────────────────
function NewsletterInline({
  heading,
  subheading,
  dark,
  formAction,
}: {
  heading?: string;
  subheading?: string;
  dark?: boolean;
  formAction?: string;
}) {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  return (
    <div>
      {heading && (
        <h3
          className={cn(
            "text-sm font-semibold",
            dark ? "text-white" : "text-foreground",
          )}
        >
          {heading}
        </h3>
      )}
      {subheading && (
        <p className={cn("mt-2 text-sm", dark ? "text-white/60" : "text-muted-foreground")}>
          {subheading}
        </p>
      )}
      {submitted ? (
        <p className={cn("mt-4 text-sm font-medium", dark ? "text-green-400" : "text-green-600")}>
          ✓ You're subscribed!
        </p>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(true);
          }}
          action={formAction}
          className="mt-4 flex gap-2"
        >
          <label htmlFor="footer-email" className="sr-only">
            Email address
          </label>
          <Input
            id="footer-email"
            type="email"
            required
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={cn(
              "flex-1 text-sm",
              dark && "bg-white/10 border-white/20 text-white placeholder:text-white/40",
            )}
          />
          <Button
            type="submit"
            size="sm"
            className={dark ? "bg-white text-black hover:bg-white/90" : undefined}
          >
            Subscribe
          </Button>
        </form>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Four-column footer
// ═══════════════════════════════════════════════════════════════════════
function FourColumnFooter({
  storeName,
  tagline,
  logoSrc,
  columns = [],
  socialLinks = [],
  copyrightText,
}: FooterBlockProps) {
  return (
    <footer className="bg-background border-t border-border" aria-label="Footer">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="xl:grid xl:grid-cols-5 xl:gap-8">
          {/* Brand */}
          <div className="xl:col-span-1 mb-12 xl:mb-0">
            <Link href="/" className="inline-block">
              {logoSrc ? (
                <Image src={logoSrc} alt={storeName} width={120} height={40} className="h-10 w-auto" unoptimized />
              ) : (
                <span className="text-lg font-bold text-foreground">{storeName}</span>
              )}
            </Link>
            {tagline && (
              <p className="mt-4 text-sm text-muted-foreground leading-relaxed">{tagline}</p>
            )}
            {socialLinks.length > 0 && (
              <div className="mt-6">
                <SocialLinks links={socialLinks} />
              </div>
            )}
          </div>

          {/* Columns */}
          <div className="xl:col-span-4 grid grid-cols-2 gap-8 sm:grid-cols-4">
            {columns.slice(0, 4).map((col, idx) => (
              <FooterLinkColumn key={idx} column={col} />
            ))}
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 border-t border-border pt-8">
          <p className="text-xs text-muted-foreground">
            {copyrightText ?? `© ${new Date().getFullYear()} ${storeName}. All rights reserved.`}
          </p>
        </div>
      </div>
    </footer>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Simple centered footer
// ═══════════════════════════════════════════════════════════════════════
function SimpleCenteredFooter({
  storeName,
  logoSrc,
  columns = [],
  socialLinks = [],
  copyrightText,
}: FooterBlockProps) {
  const flatLinks = columns.flatMap((col) => col.links);

  return (
    <footer className="bg-background border-t border-border" aria-label="Footer">
      <div className="mx-auto max-w-7xl overflow-hidden px-6 py-16 sm:py-20 lg:px-8">
        {/* Logo */}
        <div className="flex justify-center mb-8">
          <Link href="/">
            {logoSrc ? (
              <Image src={logoSrc} alt={storeName} width={100} height={36} className="h-9 w-auto" unoptimized />
            ) : (
              <span className="text-xl font-bold text-foreground">{storeName}</span>
            )}
          </Link>
        </div>

        {/* All links flat */}
        {flatLinks.length > 0 && (
          <nav
            className="columns-2 sm:flex sm:justify-center sm:space-x-12 flex-wrap gap-y-4"
            aria-label="Footer navigation"
          >
            {flatLinks.map((link) => (
              <div key={link.name} className="pb-4 sm:pb-0">
                <Link
                  href={link.href}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  {link.name}
                </Link>
              </div>
            ))}
          </nav>
        )}

        {/* Social */}
        {socialLinks.length > 0 && (
          <div className="mt-10 flex justify-center">
            <SocialLinks links={socialLinks} />
          </div>
        )}

        <p className="mt-10 text-center text-xs text-muted-foreground">
          {copyrightText ?? `© ${new Date().getFullYear()} ${storeName}. All rights reserved.`}
        </p>
      </div>
    </footer>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Footer with newsletter
// ═══════════════════════════════════════════════════════════════════════
function WithNewsletterFooter({
  storeName,
  logoSrc,
  tagline,
  columns = [],
  socialLinks = [],
  copyrightText,
  newsletterHeading,
  newsletterSubheading,
  newsletterFormAction,
}: FooterBlockProps) {
  return (
    <footer className="bg-background border-t border-border" aria-label="Footer">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="lg:grid lg:grid-cols-3 lg:gap-8 xl:grid-cols-4">
          {/* Brand + newsletter */}
          <div className="lg:col-span-1 xl:col-span-2 mb-12 lg:mb-0">
            <Link href="/" className="inline-block">
              {logoSrc ? (
                <Image src={logoSrc} alt={storeName} width={120} height={40} className="h-10 w-auto" unoptimized />
              ) : (
                <span className="text-lg font-bold text-foreground">{storeName}</span>
              )}
            </Link>
            {tagline && (
              <p className="mt-3 text-sm text-muted-foreground max-w-xs">{tagline}</p>
            )}
            <div className="mt-6 max-w-md">
              <NewsletterInline
                heading={newsletterHeading ?? "Subscribe to our newsletter"}
                subheading={newsletterSubheading ?? "Get the latest deals and updates."}
                formAction={newsletterFormAction}
              />
            </div>
          </div>

          {/* Columns */}
          <div className="grid grid-cols-2 gap-8 lg:col-span-2 xl:grid-cols-2">
            {columns.slice(0, 4).map((col, idx) => (
              <FooterLinkColumn key={idx} column={col} />
            ))}
          </div>
        </div>

        {/* Bottom */}
        <div className="mt-12 border-t border-border pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-muted-foreground">
            {copyrightText ?? `© ${new Date().getFullYear()} ${storeName}. All rights reserved.`}
          </p>
          {socialLinks.length > 0 && <SocialLinks links={socialLinks} />}
        </div>
      </div>
    </footer>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Dark footer
// ═══════════════════════════════════════════════════════════════════════
function DarkFooter({
  storeName,
  logoSrc,
  tagline,
  columns = [],
  socialLinks = [],
  copyrightText,
}: FooterBlockProps) {
  return (
    <footer className="bg-gray-900 text-white" aria-label="Footer">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-5">
          {/* Brand */}
          <div className="lg:col-span-1">
            <Link href="/" className="inline-block">
              {logoSrc ? (
                <Image src={logoSrc} alt={storeName} width={120} height={40} className="h-10 w-auto brightness-0 invert" unoptimized />
              ) : (
                <span className="text-xl font-bold text-white">{storeName}</span>
              )}
            </Link>
            {tagline && (
              <p className="mt-4 text-sm text-gray-400 leading-relaxed">{tagline}</p>
            )}
            {socialLinks.length > 0 && (
              <div className="mt-6">
                <SocialLinks links={socialLinks} dark />
              </div>
            )}
          </div>

          {/* Columns */}
          <div className="lg:col-span-4 grid grid-cols-2 gap-8 sm:grid-cols-4">
            {columns.slice(0, 4).map((col, idx) => (
              <FooterLinkColumn key={idx} column={col} dark />
            ))}
          </div>
        </div>

        <div className="mt-12 border-t border-white/10 pt-8">
          <p className="text-xs text-gray-500">
            {copyrightText ?? `© ${new Date().getFullYear()} ${storeName}. All rights reserved.`}
          </p>
        </div>
      </div>
    </footer>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// FooterBlock – public API
// ═══════════════════════════════════════════════════════════════════════

const FOOTER_MAP = {
  "four-column": FourColumnFooter,
  "simple-centered": SimpleCenteredFooter,
  "with-newsletter": WithNewsletterFooter,
  dark: DarkFooter,
} as const;

/**
 * FooterBlock
 *
 * Drop-in store footer with multiple layout variants.
 * @example
 * <FooterBlock
 *   variant="four-column"
 *   storeName="My Store"
 *   columns={[...]}
 *   socialLinks={[{ platform: "instagram", href: "#" }]}
 * />
 */
export function FooterBlock(props: FooterBlockProps) {
  const variant = props.variant ?? "four-column";
  const Component = FOOTER_MAP[variant] ?? FourColumnFooter;
  return <Component {...props} />;
}

export { FourColumnFooter, SimpleCenteredFooter, WithNewsletterFooter, DarkFooter };
export type { FooterBlockProps };
