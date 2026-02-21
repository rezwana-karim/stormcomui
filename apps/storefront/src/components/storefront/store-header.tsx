"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ShoppingCart, Search, Menu, X, Home, ShoppingBag, ChevronRight, Tag } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useCart } from "@/lib/stores/cart-store";
import { useStoreUrl } from "@/components/storefront/store-url-provider";

interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  image?: string | null;
}

interface StoreHeaderProps {
  store: {
    name: string;
    slug: string;
    logo?: string | null;
    description?: string | null;
  };
  categories?: Category[];
  /** Optional announcement bar message */
  announcement?: string | null;
  /** Optional announcement link */
  announcementLink?: string | null;
}

/**
 * Store header component with mega menu navigation, announcement bar,
 * and mobile-responsive drawer.
 */
export function StoreHeader({ store, categories = [], announcement, announcementLink }: StoreHeaderProps) {
  const { storeUrl } = useStoreUrl();
  const [mounted, setMounted] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  // Prevent Radix UI NavigationMenu hydration mismatch (ID generation differs
  // between SSR and client). The desktop nav is only visible on lg screens, so
  // suppressing it during SSR is completely safe.
  useEffect(() => { setMounted(true); }, []);

  // Zustand selectors for reactive cart updates
  const items = useCart((state) => state.items);
  const setStoreSlug = useCart((state) => state.setStoreSlug);
  const cartCount = items.reduce((sum, item) => sum + item.quantity, 0);

  // Initialize store slug – loads cart from localStorage for this store
  useEffect(() => {
    setStoreSlug(store.slug);
  }, [store.slug, setStoreSlug]);

  // Close mobile menu on ESC key and handle outside click
  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener("keydown", handleEscape);
    document.addEventListener("mousedown", handleClickOutside);
    document.body.classList.add("overflow-hidden");

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.removeEventListener("mousedown", handleClickOutside);
      document.body.classList.remove("overflow-hidden");
    };
  }, [mobileMenuOpen]);

  return (
    <>
      {/* ── Announcement Bar ── */}
      {announcement && !announcementDismissed && (
        <div className="bg-primary text-primary-foreground text-center text-sm py-2 px-4 relative">
          {announcementLink ? (
            <Link href={announcementLink} className="hover:underline inline-flex items-center gap-1.5">
              <Tag className="h-3.5 w-3.5" />
              {announcement}
              <ChevronRight className="h-3 w-3" />
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <Tag className="h-3.5 w-3.5" />
              {announcement}
            </span>
          )}
          <button
            onClick={() => setAnnouncementDismissed(true)}
            className="absolute right-3 top-1/2 -translate-y-1/2 opacity-70 hover:opacity-100 transition-opacity"
            aria-label="Dismiss announcement"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* ── Main Header ── */}
      <header className="border-b bg-background sticky top-0 z-50">
        <div className="container mx-auto px-4">
          {/* Top row */}
          <div className="flex items-center justify-between h-16">
            {/* Logo & Store Name */}
            <Link
              href={storeUrl("/")}
              className="flex items-center gap-3 hover:opacity-80 transition-opacity"
            >
              {store.logo ? (
                <Image
                  src={store.logo}
                  alt={store.name}
                  width={40}
                  height={40}
                  className="h-10 w-auto object-contain"
                  unoptimized
                />
              ) : (
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <span className="text-lg font-bold text-primary">
                    {store.name.charAt(0)}
                  </span>
                </div>
              )}
              <span className="text-xl font-bold hidden sm:block">{store.name}</span>
            </Link>

            {/* ── Desktop Mega-Menu Navigation ── */}
            {mounted && (
            <NavigationMenu className="hidden lg:flex">
              <NavigationMenuList>
                <NavigationMenuItem>
                  <NavigationMenuLink asChild>
                    <Link href={storeUrl("/")} className={navigationMenuTriggerStyle()}>
                      Home
                    </Link>
                  </NavigationMenuLink>
                </NavigationMenuItem>

                <NavigationMenuItem>
                  <NavigationMenuLink asChild>
                    <Link href={storeUrl("/products")} className={navigationMenuTriggerStyle()}>
                      All Products
                    </Link>
                  </NavigationMenuLink>
                </NavigationMenuItem>

                {categories.length > 0 && (
                  <NavigationMenuItem>
                    <NavigationMenuTrigger>Categories</NavigationMenuTrigger>
                    <NavigationMenuContent>
                      <div className="grid w-100 gap-3 p-4 md:w-150 md:grid-cols-3 lg:w-175">
                        {/* Featured promo area */}
                        <div className="row-span-3 md:col-span-1">
                          <NavigationMenuLink asChild>
                            <Link
                              href={storeUrl("/products")}
                              className="flex h-full w-full select-none flex-col justify-end rounded-lg bg-linear-to-b from-primary/20 to-primary/5 p-6 no-underline outline-none focus:shadow-md"
                            >
                              <ShoppingBag className="h-8 w-8 text-primary mb-2" />
                              <div className="mb-2 text-lg font-medium">Shop All</div>
                              <p className="text-sm leading-tight text-muted-foreground">
                                Browse our full collection of products
                              </p>
                            </Link>
                          </NavigationMenuLink>
                        </div>

                        {/* Category list with images */}
                        {categories.slice(0, 6).map((category) => (
                          <NavigationMenuLink key={category.id} asChild>
                            <Link
                              href={storeUrl(`/categories/${category.slug}`)}
                              className={cn(
                                "group flex items-center gap-3 select-none rounded-md p-3 leading-none no-underline outline-none transition-colors",
                                "hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
                              )}
                            >
                              {category.image ? (
                                <div className="relative h-10 w-10 shrink-0 rounded-md overflow-hidden bg-muted">
                                  <Image
                                    src={category.image}
                                    alt=""
                                    fill
                                    className="object-cover group-hover:scale-110 transition-transform duration-300"
                                    sizes="40px"
                                    unoptimized
                                  />
                                </div>
                              ) : (
                                <div className="h-10 w-10 shrink-0 rounded-md bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                                  {category.name.charAt(0)}
                                </div>
                              )}
                              <div className="space-y-1">
                                <div className="text-sm font-medium leading-none">
                                  {category.name}
                                </div>
                                {category.description && (
                                  <p className="line-clamp-1 text-xs leading-snug text-muted-foreground">
                                    {category.description}
                                  </p>
                                )}
                              </div>
                            </Link>
                          </NavigationMenuLink>
                        ))}

                        {categories.length > 6 && (
                          <NavigationMenuLink asChild>
                            <Link
                              href={storeUrl("/categories")}
                              className="flex items-center gap-2 rounded-md p-3 text-sm font-medium text-primary hover:bg-accent transition-colors"
                            >
                              View All Categories
                              <ChevronRight className="h-4 w-4" />
                            </Link>
                          </NavigationMenuLink>
                        )}
                      </div>
                    </NavigationMenuContent>
                  </NavigationMenuItem>
                )}
              </NavigationMenuList>
            </NavigationMenu>
            )}

            {/* ── Actions ── */}
            <div className="flex items-center gap-2">
              {/* Search */}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSearchOpen(!searchOpen)}
                className="hidden sm:flex"
              >
                <Search className="h-5 w-5" />
                <span className="sr-only">Search</span>
              </Button>

              {/* Cart */}
              <Button variant="ghost" size="icon" asChild className="relative">
                <Link
                  href={storeUrl("/cart")}
                  aria-label={`Shopping cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`}
                >
                  <ShoppingCart className="h-5 w-5" />
                  {cartCount > 0 && (
                    <span
                      key={`cart-${cartCount}`}
                      className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center font-medium animate-in zoom-in-50 duration-300"
                    >
                      {cartCount > 9 ? "9+" : cartCount}
                    </span>
                  )}
                  <span className="sr-only">
                    Cart ({cartCount} {cartCount === 1 ? "item" : "items"})
                  </span>
                </Link>
              </Button>

              {/* Mobile Menu Toggle */}
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                <span className="sr-only">Menu</span>
              </Button>
            </div>
          </div>

          {/* ── Expandable Search Bar ── */}
          {searchOpen && (
            <div className="py-3 border-t">
              <form action={storeUrl("/products")} method="get" className="flex gap-2">
                <Input
                  type="text"
                  name="q"
                  placeholder="Search products..."
                  className="flex-1"
                  autoFocus
                />
                <Button type="submit">Search</Button>
              </form>
            </div>
          )}

          {/* ── Mobile Menu ── */}
          {mobileMenuOpen && (
            <nav
              ref={mobileMenuRef}
              className="lg:hidden py-4 border-t animate-in slide-in-from-top-4 fade-in duration-300"
              role="navigation"
              aria-label="Mobile navigation"
            >
              <ul className="space-y-1">
                <li className="motion-safe:animate-in motion-safe:slide-in-from-left-2 motion-safe:fade-in motion-safe:duration-300 motion-safe:[animation-delay:50ms]">
                  <Link
                    href={storeUrl("/")}
                    className="flex items-center gap-2 py-3 px-3 text-base font-medium hover:text-primary hover:bg-muted/50 rounded-lg transition-all"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Home className="h-4 w-4" />
                    Home
                  </Link>
                </li>

                <li className="motion-safe:animate-in motion-safe:slide-in-from-left-2 motion-safe:fade-in motion-safe:duration-300 motion-safe:[animation-delay:100ms]">
                  <Link
                    href={storeUrl("/products")}
                    className="flex items-center gap-2 py-3 px-3 text-base font-medium hover:text-primary hover:bg-muted/50 rounded-lg transition-all"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <ShoppingBag className="h-4 w-4" />
                    All Products
                  </Link>
                </li>

                {categories.length > 0 && (
                  <>
                    <li className="pt-4 pb-2 px-3 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300 motion-safe:[animation-delay:150ms]">
                      <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                        Categories
                      </span>
                    </li>
                    {categories.map((category, index) => (
                      <li
                        key={category.id}
                        className="motion-safe:animate-in motion-safe:slide-in-from-left-2 motion-safe:fade-in motion-safe:duration-300 motion-safe:[animation-delay:var(--animation-delay)]"
                        style={{ "--animation-delay": `${200 + index * 30}ms` } as React.CSSProperties}
                      >
                        <Link
                          href={storeUrl(`/categories/${category.slug}`)}
                          className="flex items-center gap-3 py-3 px-3 pl-6 text-sm hover:text-primary hover:bg-muted/50 rounded-lg transition-all"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          {category.image ? (
                            <div className="relative h-8 w-8 shrink-0 rounded overflow-hidden bg-muted">
                              <Image
                                src={category.image}
                                alt=""
                                fill
                                className="object-cover"
                                sizes="32px"
                                unoptimized
                              />
                            </div>
                          ) : (
                            <div className="h-8 w-8 shrink-0 rounded bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
                              {category.name.charAt(0)}
                            </div>
                          )}
                          {category.name}
                        </Link>
                      </li>
                    ))}
                  </>
                )}

                <li className="pt-4 mt-2 border-t motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300 motion-safe:[animation-delay:300ms]">
                  <form
                    action={storeUrl("/products")}
                    method="get"
                    className="flex gap-2 px-3"
                    onSubmit={() => setMobileMenuOpen(false)}
                  >
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                      <Input type="text" name="q" placeholder="Search products..." className="pl-9" />
                    </div>
                    <Button type="submit" size="sm">
                      Search
                    </Button>
                  </form>
                </li>
              </ul>
            </nav>
          )}
        </div>
      </header>
    </>
  );
}
