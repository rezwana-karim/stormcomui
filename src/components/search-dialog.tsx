"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  IconSearch,
  IconPackage,
  IconCategory,
  IconShoppingCart,
  IconUsers,
  IconSettings,
  IconDashboard,
  IconBuildingStore,
  IconReceipt,
  IconTags,
  IconMail,
} from "@tabler/icons-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";

interface SearchResult {
  id: string;
  title: string;
  description?: string;
  type: "product" | "category" | "order" | "customer" | "page";
  href: string;
  icon?: React.ReactNode;
}

interface SearchGroup {
  heading: string;
  items: SearchResult[];
}

interface SearchDialogProps {
  storeId?: string;
  onNavigate?: (href: string) => void;
}

// Quick navigation pages
const navigationPages: SearchResult[] = [
  {
    id: "nav-dashboard",
    title: "Dashboard",
    description: "View your main dashboard",
    type: "page",
    href: "/dashboard",
    icon: <IconDashboard className="size-4" />,
  },
  {
    id: "nav-products",
    title: "Products",
    description: "Manage your products",
    type: "page",
    href: "/dashboard/products",
    icon: <IconPackage className="size-4" />,
  },
  {
    id: "nav-orders",
    title: "Orders",
    description: "View and manage orders",
    type: "page",
    href: "/dashboard/orders",
    icon: <IconReceipt className="size-4" />,
  },
  {
    id: "nav-categories",
    title: "Categories",
    description: "Organize product categories",
    type: "page",
    href: "/dashboard/categories",
    icon: <IconCategory className="size-4" />,
  },
  {
    id: "nav-customers",
    title: "Customers",
    description: "View customer information",
    type: "page",
    href: "/dashboard/customers",
    icon: <IconUsers className="size-4" />,
  },
  {
    id: "nav-stores",
    title: "Stores",
    description: "Manage your stores",
    type: "page",
    href: "/dashboard/stores",
    icon: <IconBuildingStore className="size-4" />,
  },
  {
    id: "nav-coupons",
    title: "Coupons",
    description: "Manage discount coupons",
    type: "page",
    href: "/dashboard/coupons",
    icon: <IconTags className="size-4" />,
  },
  {
    id: "nav-emails",
    title: "Email Templates",
    description: "Manage email templates",
    type: "page",
    href: "/dashboard/emails",
    icon: <IconMail className="size-4" />,
  },
  {
    id: "nav-settings",
    title: "Settings",
    description: "Configure your account",
    type: "page",
    href: "/settings",
    icon: <IconSettings className="size-4" />,
  },
];

// Recent searches stored in localStorage
const RECENT_SEARCHES_KEY = "stormcom-recent-searches";
const MAX_RECENT_SEARCHES = 5;

function getRecentSearches(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = localStorage.getItem(RECENT_SEARCHES_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function addRecentSearch(query: string): void {
  if (typeof window === "undefined" || !query.trim()) return;
  try {
    const recent = getRecentSearches().filter((s) => s !== query);
    recent.unshift(query);
    localStorage.setItem(
      RECENT_SEARCHES_KEY,
      JSON.stringify(recent.slice(0, MAX_RECENT_SEARCHES))
    );
  } catch {
    // Ignore localStorage errors
  }
}

export function SearchDialog({ storeId, onNavigate }: SearchDialogProps) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [isSearching, setIsSearching] = React.useState(false);
  const [searchResults, setSearchResults] = React.useState<SearchGroup[]>([]);
  const [recentSearches, setRecentSearches] = React.useState<string[]>([]);
  const router = useRouter();
  const searchTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);

  // Load recent searches on mount
  React.useEffect(() => {
    setRecentSearches(getRecentSearches());
  }, [open]);

  // Register keyboard shortcut
  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  // Search function with debounce
  const performSearch = React.useCallback(
    async (searchQuery: string) => {
      if (!searchQuery.trim()) {
        setSearchResults([]);
        setIsSearching(false);
        return;
      }

      setIsSearching(true);

      try {
        // Search API call
        const params = new URLSearchParams({
          q: searchQuery,
          limit: "10",
        });
        if (storeId) {
          params.set("storeId", storeId);
        }

        const response = await fetch(`/api/search?${params.toString()}`);
        if (!response.ok) {
          throw new Error("Search failed");
        }

        const data = await response.json();
        const groups: SearchGroup[] = [];

        // Group results by type
        if (data.products?.length > 0) {
          groups.push({
            heading: "Products",
            items: data.products.map(
              (p: { id: string; name: string; sku?: string; slug: string }) => ({
                id: `product-${p.id}`,
                title: p.name,
                description: p.sku ? `SKU: ${p.sku}` : undefined,
                type: "product" as const,
                href: `/dashboard/products/${p.slug || p.id}`,
                icon: <IconPackage className="size-4" />,
              })
            ),
          });
        }

        if (data.categories?.length > 0) {
          groups.push({
            heading: "Categories",
            items: data.categories.map(
              (c: { id: string; name: string; slug: string }) => ({
                id: `category-${c.id}`,
                title: c.name,
                type: "category" as const,
                href: `/dashboard/categories/${c.slug || c.id}`,
                icon: <IconCategory className="size-4" />,
              })
            ),
          });
        }

        if (data.orders?.length > 0) {
          groups.push({
            heading: "Orders",
            items: data.orders.map(
              (o: { id: string; orderNumber?: string; status: string }) => ({
                id: `order-${o.id}`,
                title: o.orderNumber || `Order #${o.id.slice(-6)}`,
                description: `Status: ${o.status}`,
                type: "order" as const,
                href: `/dashboard/orders/${o.id}`,
                icon: <IconShoppingCart className="size-4" />,
              })
            ),
          });
        }

        if (data.customers?.length > 0) {
          groups.push({
            heading: "Customers",
            items: data.customers.map(
              (c: { id: string; name?: string; email: string }) => ({
                id: `customer-${c.id}`,
                title: c.name || c.email,
                description: c.name ? c.email : undefined,
                type: "customer" as const,
                href: `/dashboard/customers/${c.id}`,
                icon: <IconUsers className="size-4" />,
              })
            ),
          });
        }

        setSearchResults(groups);
      } catch (error) {
        console.error("Search error:", error);
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    },
    [storeId]
  );

  // Debounced search
  React.useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (query.trim()) {
      searchTimeoutRef.current = setTimeout(() => {
        performSearch(query);
      }, 300);
    } else {
      setSearchResults([]);
      setIsSearching(false);
    }

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [query, performSearch]);

  const handleSelect = (href: string) => {
    if (query.trim()) {
      addRecentSearch(query);
    }
    setOpen(false);
    setQuery("");
    if (onNavigate) {
      onNavigate(href);
    } else {
      router.push(href);
    }
  };

  const handleRecentSearch = (recentQuery: string) => {
    setQuery(recentQuery);
    performSearch(recentQuery);
  };

  // Filter navigation pages based on query
  const filteredPages = query.trim()
    ? navigationPages.filter(
        (page) =>
          page.title.toLowerCase().includes(query.toLowerCase()) ||
          page.description?.toLowerCase().includes(query.toLowerCase())
      )
    : navigationPages;

  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      title="Search"
      description="Search products, categories, orders, and navigate to pages"
    >
      <CommandInput
        placeholder="Type to search..."
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        <CommandEmpty>
          {isSearching ? "Searching..." : "No results found."}
        </CommandEmpty>

        {/* Recent searches */}
        {!query.trim() && recentSearches.length > 0 && (
          <CommandGroup heading="Recent Searches">
            {recentSearches.map((recentQuery, index) => (
              <CommandItem
                key={`recent-${index}`}
                onSelect={() => handleRecentSearch(recentQuery)}
              >
                <IconSearch className="size-4 opacity-50" />
                <span>{recentQuery}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {/* Search results */}
        {searchResults.map((group) => (
          <React.Fragment key={group.heading}>
            <CommandGroup heading={group.heading}>
              {group.items.map((item) => (
                <CommandItem
                  key={item.id}
                  value={item.title}
                  onSelect={() => handleSelect(item.href)}
                >
                  {item.icon}
                  <div className="flex flex-col">
                    <span>{item.title}</span>
                    {item.description && (
                      <span className="text-muted-foreground text-xs">
                        {item.description}
                      </span>
                    )}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
          </React.Fragment>
        ))}

        {/* Quick navigation */}
        {filteredPages.length > 0 && (
          <CommandGroup heading="Quick Navigation">
            {filteredPages.slice(0, 6).map((page) => (
              <CommandItem
                key={page.id}
                value={page.title}
                onSelect={() => handleSelect(page.href)}
              >
                {page.icon}
                <div className="flex flex-col">
                  <span>{page.title}</span>
                  {page.description && (
                    <span className="text-muted-foreground text-xs">
                      {page.description}
                    </span>
                  )}
                </div>
                <CommandShortcut>→</CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  );
}

// Button to trigger search dialog
export function SearchTrigger({ className }: { className?: string }) {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-2 rounded-md border border-input bg-background px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground ${className}`}
      >
        <IconSearch className="size-4" />
        <span className="hidden sm:inline">Search...</span>
        <kbd className="pointer-events-none hidden h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100 sm:flex">
          <span className="text-xs">⌘</span>K
        </kbd>
      </button>
      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="Search"
        description="Search products, categories, orders, and navigate to pages"
      >
        <CommandInput placeholder="Type to search..." />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Quick Navigation">
            {navigationPages.slice(0, 6).map((page) => (
              <CommandItem
                key={page.id}
                value={page.title}
                onSelect={() => {
                  setOpen(false);
                  window.location.href = page.href;
                }}
              >
                {page.icon}
                <span>{page.title}</span>
                <CommandShortcut>→</CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
