"use client";

import Link from "next/link";
import { useStoreUrl } from "@/components/storefront/store-url-provider";
import type { FooterConfig } from "@/lib/storefront/types";
import { cn } from "@/lib/utils";
import {
  IconBrandFacebook,
  IconBrandInstagram,
  IconBrandLinkedin,
  IconBrandX,
  IconBrandYoutube,
  IconMail,
  IconPhone,
  IconMapPin,
  IconWorld,
} from "@tabler/icons-react";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

interface StoreFooterProps {
  store: {
    name: string;
    slug: string;
    description?: string | null;
    email?: string | null;
    phone?: string | null;
    address?: string | null;
    city?: string | null;
    state?: string | null;
    postalCode?: string | null;
    website?: string | null;
  };
  footerConfig?: FooterConfig | null;
}

interface LayoutProps {
  store: StoreFooterProps["store"];
  cfg: {
    showDescription: boolean;
    showContact: boolean;
    showSocialLinks: boolean;
    showPoweredBy: boolean;
    customLinkGroups: FooterConfig["customLinkGroups"];
    copyrightText?: string;
  };
  storeUrlFn: (path: string) => string;
  activeSocial: [string, string][];
  fullAddress: string;
  currentYear: number;
}

/* ------------------------------------------------------------------ */
/* Constants                                                           */
/* ------------------------------------------------------------------ */

const SOCIAL_ICONS: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  facebook: IconBrandFacebook,
  twitter: IconBrandX,
  instagram: IconBrandInstagram,
  youtube: IconBrandYoutube,
  linkedin: IconBrandLinkedin,
};

const SOCIAL_LABELS: Record<string, string> = {
  facebook: "Facebook",
  twitter: "Twitter / X",
  instagram: "Instagram",
  youtube: "YouTube",
  linkedin: "LinkedIn",
};
/* ------------------------------------------------------------------ */
/* Shared sub-components                                               */
/* ------------------------------------------------------------------ */

function SocialLinks({ links }: { links: [string, string][] }) {
  if (links.length === 0) return null;
  return (
    <div className="flex items-center gap-3">
      {links.map(([platform, url]) => {
        const Icon = SOCIAL_ICONS[platform];
        const label = SOCIAL_LABELS[platform] ?? platform;
        if (!Icon || !url) return null;
        return (
          <a
            key={platform}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={label}
            className="flex items-center justify-center h-9 w-9 rounded-full bg-muted hover:bg-primary hover:text-primary-foreground transition-all duration-200"
          >
            <Icon className="h-4 w-4" />
          </a>
        );
      })}
    </div>
  );
}

function ContactInfo({
  store,
  fullAddress,
}: {
  store: StoreFooterProps["store"];
  fullAddress: string;
}) {
  return (
    <ul className="space-y-3 text-sm text-muted-foreground">
      {store.email && (
        <li className="flex items-start gap-2.5">
          <IconMail className="h-4 w-4 mt-0.5 shrink-0 text-primary/70" />
          <a
            href={`mailto:${store.email}`}
            className="hover:text-primary transition-colors break-all"
          >
            {store.email}
          </a>
        </li>
      )}
      {store.phone && (
        <li className="flex items-start gap-2.5">
          <IconPhone className="h-4 w-4 mt-0.5 shrink-0 text-primary/70" />
          <a
            href={`tel:${store.phone}`}
            className="hover:text-primary transition-colors"
          >
            {store.phone}
          </a>
        </li>
      )}
      {fullAddress && (
        <li className="flex items-start gap-2.5">
          <IconMapPin className="h-4 w-4 mt-0.5 shrink-0 text-primary/70" />
          <span className="leading-relaxed">{fullAddress}</span>
        </li>
      )}
      {store.website && (
        <li className="flex items-start gap-2.5">
          <IconWorld className="h-4 w-4 mt-0.5 shrink-0 text-primary/70" />
          <a
            href={store.website}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-primary transition-colors"
          >
            Visit Website
          </a>
        </li>
      )}
    </ul>
  );
}

function QuickLinks({ storeUrl }: { storeUrl: (p: string) => string }) {
  const items = [
    { href: "/", label: "Home" },
    { href: "/products", label: "All Products" },
    { href: "/categories", label: "Categories" },
  ];
  return (
    <ul className="space-y-2.5 text-sm">
      {items.map(({ href, label }) => (
        <li key={href}>
          <Link
            href={storeUrl(href)}
            className="text-muted-foreground hover:text-primary transition-colors"
          >
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function CustomLinkGroups({
  groups,
}: {
  groups: FooterConfig["customLinkGroups"];
}) {
  return (
    <>
      {groups.map((group) => (
        <div key={group.id} className="space-y-4">
          <h3 className="font-semibold text-sm uppercase tracking-wider">
            {group.title}
          </h3>
          <ul className="space-y-2.5 text-sm">
            {group.links.map((link) => (
              <li key={link.id}>
                <a
                  href={link.url}
                  target={link.url.startsWith("http") ? "_blank" : undefined}
                  rel={
                    link.url.startsWith("http")
                      ? "noopener noreferrer"
                      : undefined
                  }
                  className="text-muted-foreground hover:text-primary transition-colors"
                >
                  {link.text}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}

function CopyrightBar({
  storeName,
  copyrightText,
  showPoweredBy,
  currentYear,
}: {
  storeName: string;
  copyrightText?: string;
  showPoweredBy: boolean;
  currentYear: number;
}) {
  return (
    <div className="mt-12 pt-8 border-t">
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-muted-foreground">
        <p>
          {copyrightText
            ? copyrightText.replace("{year}", String(currentYear))
            : `© ${currentYear} ${storeName}. All rights reserved.`}
        </p>
        {showPoweredBy && (
          <p>
            Powered by{" "}
            <Link
              href="/"
              className="text-primary hover:underline font-medium"
            >
              StormCom
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
/* ------------------------------------------------------------------ */
/* Layout: Standard                                                    */
/* ------------------------------------------------------------------ */

function StandardLayout(props: LayoutProps) {
  const { store, cfg, storeUrlFn, activeSocial, fullAddress, currentYear } = props;
  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
        <div className="space-y-5 sm:col-span-2 lg:col-span-1">
          <Link
            href={storeUrlFn("/")}
            className="inline-block text-xl font-bold tracking-tight hover:text-primary transition-colors"
          >
            {store.name}
          </Link>
          {cfg.showDescription && store.description && (
            <p className="text-sm text-muted-foreground leading-relaxed max-w-xs">
              {store.description}
            </p>
          )}
          {cfg.showSocialLinks && <SocialLinks links={activeSocial} />}
        </div>
        <div className="space-y-4">
          <h3 className="font-semibold text-sm uppercase tracking-wider">Quick Links</h3>
          <QuickLinks storeUrl={storeUrlFn} />
        </div>
        <CustomLinkGroups groups={cfg.customLinkGroups} />
        {cfg.showContact && (store.email || store.phone || fullAddress || store.website) && (
          <div className="space-y-4">
            <h3 className="font-semibold text-sm uppercase tracking-wider">Contact</h3>
            <ContactInfo store={store} fullAddress={fullAddress} />
          </div>
        )}
      </div>
      <CopyrightBar
        storeName={store.name}
        copyrightText={cfg.copyrightText}
        showPoweredBy={cfg.showPoweredBy}
        currentYear={currentYear}
      />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Layout: Centered                                                    */
/* ------------------------------------------------------------------ */

function CenteredLayout(props: LayoutProps) {
  const { store, cfg, storeUrlFn, activeSocial, currentYear } = props;
  return (
    <>
      <div className="flex flex-col items-center text-center space-y-6">
        <Link
          href={storeUrlFn("/")}
          className="text-2xl font-bold tracking-tight hover:text-primary transition-colors"
        >
          {store.name}
        </Link>
        {cfg.showDescription && store.description && (
          <p className="text-sm text-muted-foreground leading-relaxed max-w-md">
            {store.description}
          </p>
        )}
        <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
          {[
            { href: "/", label: "Home" },
            { href: "/products", label: "Products" },
            { href: "/categories", label: "Categories" },
          ].map(({ href, label }) => (
            <Link
              key={href}
              href={storeUrlFn(href)}
              className="text-muted-foreground hover:text-primary transition-colors"
            >
              {label}
            </Link>
          ))}
          {cfg.customLinkGroups.flatMap((g) =>
            g.links.map((l) => (
              <a
                key={l.id}
                href={l.url}
                target={l.url.startsWith("http") ? "_blank" : undefined}
                rel={l.url.startsWith("http") ? "noopener noreferrer" : undefined}
                className="text-muted-foreground hover:text-primary transition-colors"
              >
                {l.text}
              </a>
            ))
          )}
        </nav>
        {cfg.showSocialLinks && <SocialLinks links={activeSocial} />}
      </div>
      <CopyrightBar
        storeName={store.name}
        copyrightText={cfg.copyrightText}
        showPoweredBy={cfg.showPoweredBy}
        currentYear={currentYear}
      />
    </>
  );
}
/* ------------------------------------------------------------------ */
/* Layout: Minimal                                                     */
/* ------------------------------------------------------------------ */

function MinimalLayout(props: LayoutProps) {
  const { store, cfg, storeUrlFn, activeSocial, currentYear } = props;
  return (
    <div className="flex flex-col md:flex-row items-center justify-between gap-4">
      <Link
        href={storeUrlFn("/")}
        className="text-lg font-bold tracking-tight hover:text-primary transition-colors"
      >
        {store.name}
      </Link>
      <nav className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm text-muted-foreground">
        <Link href={storeUrlFn("/")} className="hover:text-primary transition-colors">Home</Link>
        <Link href={storeUrlFn("/products")} className="hover:text-primary transition-colors">Products</Link>
        <Link href={storeUrlFn("/categories")} className="hover:text-primary transition-colors">Categories</Link>
      </nav>
      <div className="flex items-center gap-4">
        {cfg.showSocialLinks && <SocialLinks links={activeSocial} />}
        <span className="text-xs text-muted-foreground">
          © {currentYear} {store.name}
        </span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Layout: Columns                                                     */
/* ------------------------------------------------------------------ */

function ColumnsLayout(props: LayoutProps) {
  const { store, cfg, storeUrlFn, activeSocial, fullAddress, currentYear } = props;
  const colCount = 2 + cfg.customLinkGroups.length + (cfg.showContact ? 1 : 0);
  const gridCols =
    colCount <= 3 ? "lg:grid-cols-3" : colCount <= 4 ? "lg:grid-cols-4" : "lg:grid-cols-5";
  return (
    <>
      <div className={cn("grid grid-cols-1 sm:grid-cols-2 gap-8 lg:gap-10", gridCols)}>
        <div className="space-y-4">
          <h3 className="font-semibold text-sm uppercase tracking-wider">About</h3>
          <Link
            href={storeUrlFn("/")}
            className="text-base font-bold block hover:text-primary transition-colors"
          >
            {store.name}
          </Link>
          {cfg.showDescription && store.description && (
            <p className="text-sm text-muted-foreground leading-relaxed">{store.description}</p>
          )}
          {cfg.showSocialLinks && <SocialLinks links={activeSocial} />}
        </div>
        <div className="space-y-4">
          <h3 className="font-semibold text-sm uppercase tracking-wider">Quick Links</h3>
          <QuickLinks storeUrl={storeUrlFn} />
        </div>
        <CustomLinkGroups groups={cfg.customLinkGroups} />
        {cfg.showContact && (store.email || store.phone || fullAddress || store.website) && (
          <div className="space-y-4">
            <h3 className="font-semibold text-sm uppercase tracking-wider">Contact</h3>
            <ContactInfo store={store} fullAddress={fullAddress} />
          </div>
        )}
      </div>
      <CopyrightBar
        storeName={store.name}
        copyrightText={cfg.copyrightText}
        showPoweredBy={cfg.showPoweredBy}
        currentYear={currentYear}
      />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Main export                                                         */
/* ------------------------------------------------------------------ */

/**
 * Enhanced store footer with 4 layout variants:
 * - standard (default): multi-column with store info, quick links, contact
 * - centered: centered single-column with horizontal nav
 * - minimal: single-row compact footer
 * - columns: equal-width columns grid
 */
export function StoreFooter({ store, footerConfig }: StoreFooterProps) {
  const { storeUrl } = useStoreUrl();
  const currentYear = new Date().getFullYear();
  const layout = footerConfig?.layout ?? "standard";

  const cfg = {
    showDescription: footerConfig?.showDescription ?? true,
    showContact: footerConfig?.showContact ?? true,
    showSocialLinks: footerConfig?.showSocialLinks ?? false,
    showPoweredBy: footerConfig?.showPoweredBy ?? true,
    customLinkGroups: footerConfig?.customLinkGroups ?? [],
    copyrightText: footerConfig?.copyrightText,
  };

  const socialLinks = footerConfig?.socialLinks ?? {};
  const activeSocial = Object.entries(socialLinks).filter(
    ([, url]) => url && url.trim().length > 0,
  ) as [string, string][];

  const fullAddress = [store.address, store.city, store.state, store.postalCode]
    .filter(Boolean)
    .join(", ");

  const layoutProps: LayoutProps = {
    store,
    cfg,
    storeUrlFn: storeUrl,
    activeSocial,
    fullAddress,
    currentYear,
  };

  return (
    <footer className={cn("border-t mt-auto bg-muted/30", layout === "minimal" && "py-6")}>
      <div className={cn("container mx-auto px-4", layout !== "minimal" && "py-12 lg:py-16")}>
        {layout === "standard" && <StandardLayout {...layoutProps} />}
        {layout === "centered" && <CenteredLayout {...layoutProps} />}
        {layout === "minimal" && <MinimalLayout {...layoutProps} />}
        {layout === "columns" && <ColumnsLayout {...layoutProps} />}
      </div>
    </footer>
  );
}