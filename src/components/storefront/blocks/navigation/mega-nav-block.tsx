"use client";
/**
 * Mega Navigation Block
 *
 * Ported from tailwind-css-prebuild-ui-themes
 * ecommerce/store-navigation/with_centered_logo_and_featured_categories.jsx
 *
 * Replaces:
 *  - @headlessui/react Popover → shadcn NavigationMenu
 *  - @headlessui/react Dialog → shadcn Sheet (mobile)
 *  - @heroicons/react → lucide-react
 *
 * All colours use CSS theme variables.
 */

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ShoppingBag, Search, User, ChevronDown, Menu, X, ArrowRight } from "lucide-react";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import type { StoreNavProps, NavCategory } from "../types";

// ── Featured item inside mega menu ────────────────────────────────────
function FeaturedItem({
  item,
}: {
  item: NonNullable<NavCategory["featured"]>[number];
}) {
  return (
    <li className="relative">
      <NavigationMenuLink asChild>
        <Link
          href={item.href}
          className="group block overflow-hidden rounded-lg text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        >
          <div className="relative aspect-[5/4] overflow-hidden rounded-lg bg-muted">
            <Image
              src={item.imageSrc}
              alt={item.imageAlt}
              fill
              className="object-cover object-center transition-opacity group-hover:opacity-75"
              unoptimized
            />
          </div>
          <p className="mt-2 font-medium text-foreground group-hover:text-primary transition-colors">
            {item.name}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground flex items-center gap-1">
            Shop now <ArrowRight className="size-3" aria-hidden="true" />
          </p>
        </Link>
      </NavigationMenuLink>
    </li>
  );
}

// ── Mega menu category panel ───────────────────────────────────────────
function CategoryMegaMenu({ category }: { category: NavCategory }) {
  const hasFeatured = (category.featured?.length ?? 0) > 0;
  const sections = category.sections ?? [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-x-8 gap-y-10 lg:grid-cols-4">
        {/* Featured images */}
        {hasFeatured && (
          <ul className="col-span-4 lg:col-span-2 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6">
            {category.featured!.map((item) => (
              <FeaturedItem key={item.name} item={item} />
            ))}
          </ul>
        )}

        {/* Section links */}
        {sections.map((sectionGroup, groupIdx) => (
          <div key={groupIdx}>
            {sectionGroup.map((section) => (
              <div key={section.id}>
                <p
                  id={`${section.id}-heading`}
                  className="font-medium text-foreground text-sm"
                >
                  {section.name}
                </p>
                <ul
                  role="list"
                  aria-labelledby={`${section.id}-heading`}
                  className="mt-4 space-y-4 sm:mt-6 sm:space-y-4"
                >
                  {section.items.map((item) => (
                    <li key={item.name} className="flex">
                      <NavigationMenuLink asChild>
                        <Link
                          href={item.href}
                          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                        >
                          {item.name}
                        </Link>
                      </NavigationMenuLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Mobile nav drawer ─────────────────────────────────────────────────
function MobileNav({
  open,
  onClose,
  categories = [],
  pages = [],
  storeName,
  storeLogo,
  homeHref,
}: Pick<StoreNavProps, "categories" | "pages" | "storeName" | "storeLogo" | "homeHref"> & {
  open: boolean;
  onClose: () => void;
}) {
  const [openCategory, setOpenCategory] = useState<string | null>(null);

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="left" className="w-full max-w-xs p-0 flex flex-col">
        <SheetHeader className="px-4 py-5 border-b border-border">
          <div className="flex items-center justify-between">
            <SheetTitle asChild>
              <Link href={homeHref} onClick={onClose} className="flex items-center gap-2">
                {storeLogo ? (
                  <Image src={storeLogo} alt={storeName} width={100} height={36} className="h-9 w-auto" unoptimized />
                ) : (
                  <span className="text-base font-bold text-foreground">{storeName}</span>
                )}
              </Link>
            </SheetTitle>
          </div>
        </SheetHeader>

        <nav className="flex-1 overflow-y-auto py-4" aria-label="Mobile navigation">
          {/* Categories */}
          {categories.map((category) => (
            <div key={category.id}>
              <button
                type="button"
                onClick={() =>
                  setOpenCategory(openCategory === category.id ? null : category.id)
                }
                className="flex items-center justify-between w-full px-4 py-3 text-sm font-semibold text-foreground hover:bg-muted transition-colors"
              >
                {category.name}
                <ChevronDown
                  className={cn(
                    "size-4 transition-transform",
                    openCategory === category.id && "rotate-180",
                  )}
                  aria-hidden="true"
                />
              </button>

              {/* Featured sub-items */}
              {openCategory === category.id && category.featured && (
                <ul className="bg-muted/50 px-4 py-3 space-y-3">
                  {category.featured.map((item) => (
                    <li key={item.name} className="flex gap-3 items-center">
                      <div className="relative size-12 shrink-0 overflow-hidden rounded-md bg-muted">
                        <Image
                          src={item.imageSrc}
                          alt={item.imageAlt}
                          fill
                          className="object-cover"
                          unoptimized
                        />
                      </div>
                      <Link
                        href={item.href}
                        onClick={onClose}
                        className="text-sm font-medium text-foreground hover:text-primary"
                      >
                        {item.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}

              {/* Section links */}
              {openCategory === category.id && category.sections && (
                <div className="bg-muted/50 px-4 py-3">
                  {category.sections.map((sectionGroup, gi) => (
                    <div key={gi} className="space-y-4">
                      {sectionGroup.map((section) => (
                        <div key={section.id}>
                          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                            {section.name}
                          </p>
                          <ul className="space-y-2">
                            {section.items.map((item) => (
                              <li key={item.name}>
                                <Link
                                  href={item.href}
                                  onClick={onClose}
                                  className="text-sm text-muted-foreground hover:text-foreground"
                                >
                                  {item.name}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}

          {pages.length > 0 && (
            <>
              <Separator className="my-3" />
              {pages.map((page) => (
                <Link
                  key={page.name}
                  href={page.href}
                  onClick={onClose}
                  className="block px-4 py-3 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                >
                  {page.name}
                </Link>
              ))}
            </>
          )}
        </nav>
      </SheetContent>
    </Sheet>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// MegaNavBlock – full storefront navigation header
// ═══════════════════════════════════════════════════════════════════════

/**
 * MegaNavBlock
 *
 * Responsive storefront mega navigation header.
 * Desktop: shadcn NavigationMenu with hover mega panels
 * Mobile: Sheet drawer (left slide-in)
 * All colours theme-variable driven.
 *
 * @example
 * <MegaNavBlock
 *   storeName="My Store"
 *   homeHref="/"
 *   categories={[{ id: "women", name: "Women", featured: [...], sections: [...] }]}
 *   pages={[{ name: "Blog", href: "/blog" }]}
 *   cartCount={3}
 *   onCartOpen={() => setCartOpen(true)}
 * />
 */
export function MegaNavBlock({
  storeName,
  storeLogo,
  homeHref,
  categories = [],
  pages = [],
  cartCount = 0,
  onCartOpen,
  onSearchOpen,
  announcement,
  announcementHref,
}: StoreNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      <header className="relative bg-background border-b border-border z-40">
        {/* Announcement bar */}
        {announcement && (
          <div className="bg-primary text-primary-foreground">
            <div className="mx-auto flex h-10 max-w-7xl items-center justify-center px-4 sm:px-6 lg:px-8">
              <p className="text-sm font-medium">
                {announcementHref ? (
                  <>
                    {announcement}{" "}
                    <Link href={announcementHref} className="underline font-semibold">
                      Shop now <span aria-hidden="true">&rarr;</span>
                    </Link>
                  </>
                ) : (
                  announcement
                )}
              </p>
            </div>
          </div>
        )}

        <nav aria-label="Main navigation" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center gap-6">
            {/* Mobile hamburger */}
            <button
              type="button"
              className="rounded-md p-2 text-muted-foreground hover:text-foreground hover:bg-muted lg:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>

            {/* Logo (left on large) */}
            <Link href={homeHref} className="shrink-0">
              {storeLogo ? (
                <Image
                  src={storeLogo}
                  alt={storeName}
                  width={120}
                  height={40}
                  className="h-10 w-auto"
                  unoptimized
                />
              ) : (
                <span className="text-lg font-bold text-foreground">{storeName}</span>
              )}
            </Link>

            {/* Desktop mega menu */}
            {categories.length > 0 && (
              <NavigationMenu className="hidden lg:flex">
                <NavigationMenuList className="gap-0">
                  {categories.map((category) => (
                    <NavigationMenuItem key={category.id}>
                      <NavigationMenuTrigger className="bg-transparent text-sm font-medium text-muted-foreground hover:text-foreground data-[state=open]:text-foreground data-[active]:text-foreground px-3 py-2 rounded-md hover:bg-muted/50 transition-colors">
                        {category.name}
                      </NavigationMenuTrigger>
                      <NavigationMenuContent className="w-screen shadow-xl border border-border bg-background">
                        <CategoryMegaMenu category={category} />
                      </NavigationMenuContent>
                    </NavigationMenuItem>
                  ))}

                  {pages.map((page) => (
                    <NavigationMenuItem key={page.name}>
                      <NavigationMenuLink asChild>
                        <Link
                          href={page.href}
                          className="inline-flex items-center px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground rounded-md hover:bg-muted/50 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                        >
                          {page.name}
                        </Link>
                      </NavigationMenuLink>
                    </NavigationMenuItem>
                  ))}
                </NavigationMenuList>
              </NavigationMenu>
            )}

            {/* Spacer */}
            <div className="flex-1" />

            {/* Right actions */}
            <div className="flex items-center gap-2">
              {onSearchOpen && (
                <button
                  type="button"
                  onClick={onSearchOpen}
                  className="rounded-full p-2 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                  aria-label="Search"
                >
                  <Search className="size-5" aria-hidden="true" />
                </button>
              )}

              {/* Cart */}
              <button
                type="button"
                onClick={onCartOpen}
                className="relative rounded-full p-2 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                aria-label={`Shopping cart, ${cartCount} items`}
              >
                <ShoppingBag className="size-5" aria-hidden="true" />
                {cartCount > 0 && (
                  <span
                    className="absolute -top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground"
                    aria-hidden="true"
                  >
                    {cartCount > 9 ? "9+" : cartCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </nav>
      </header>

      {/* Mobile drawer */}
      <MobileNav
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        categories={categories}
        pages={pages}
        storeName={storeName}
        storeLogo={storeLogo}
        homeHref={homeHref}
      />
    </>
  );
}

export type { StoreNavProps };
