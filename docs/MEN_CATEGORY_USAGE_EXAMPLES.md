# Men's Category Components - Usage Examples

## Quick Integration Guide

### 1. Using the Complete Page (Simplest)

The men's category page is already fully functional at:
```
/store/[slug]/categories/men
```

No additional setup needed - just ensure your store has the "men" category slug.

---

### 2. Using Individual Components

#### Import Components

```typescript
import {
  MenCategoryHero,
  MenProductCard,
  MenProductGrid,
  MenCategoryFilter,
  MenQuickView,
  MenSizeGuide,
  MenFeaturedProducts,
  type FilterState,
} from "@/app/store/[slug]/components/men-category";
```

#### Example: Custom Category Page

```typescript
"use client";

import { useState } from "react";
import {
  MenCategoryHero,
  MenProductGrid,
  MenCategoryFilter,
  type FilterState,
} from "@/app/store/[slug]/components/men-category";

export default function CustomMenPage({ products, storeSlug }) {
  const [filters, setFilters] = useState<FilterState>({
    sizes: [],
    colors: [],
    priceRange: [0, 500],
    brands: [],
    sortBy: "newest",
  });

  return (
    <div>
      <MenCategoryHero
        title="Custom Men's Section"
        subtitle="Your custom subtitle"
        imageUrl="/custom-hero.jpg"
      />

      <div className="grid lg:grid-cols-[280px_1fr] gap-8">
        <MenCategoryFilter
          filters={filters}
          onFiltersChange={setFilters}
          availableBrands={["Nike", "Adidas"]}
        />

        <MenProductGrid
          products={products}
          storeSlug={storeSlug}
          columns={{ mobile: 1, tablet: 2, desktop: 3 }}
        />
      </div>
    </div>
  );
}
```

#### Example: Featured Products Carousel

```typescript
import { MenFeaturedProducts } from "@/app/store/[slug]/components/men-category";

export function Homepage({ featuredProducts, storeSlug }) {
  return (
    <section className="py-12">
      <MenFeaturedProducts
        products={featuredProducts}
        storeSlug={storeSlug}
        title="Trending Now"
        onQuickView={(productId) => {
          console.log("Quick view:", productId);
        }}
      />
    </section>
  );
}
```

#### Example: Product Card in Custom Grid

```typescript
import { MenProductCard } from "@/app/store/[slug]/components/men-category";

export function CustomProductList({ products, storeSlug }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
      {products.map((product) => (
        <MenProductCard
          key={product.id}
          product={product}
          storeSlug={storeSlug}
          onQuickView={(id) => console.log("Quick view:", id)}
        />
      ))}
    </div>
  );
}
```

---

### 3. Connecting to Real Data (Server Component)

Replace the mock data in `page.tsx` with real Prisma queries:

```typescript
// src/app/store/[slug]/categories/men/page.tsx
import prisma from "@/lib/prisma";
import { headers } from "next/headers";

export default async function MenCategoryPage({ params }) {
  const { slug } = await params;
  const headersList = await headers();
  const storeId = headersList.get("x-store-id");

  // Fetch store
  const store = await prisma.store.findFirst({
    where: storeId ? { id: storeId } : { slug },
    select: { id: true, slug: true },
  });

  // Fetch men's category
  const menCategory = await prisma.category.findFirst({
    where: {
      storeId: store.id,
      slug: "men",
      isPublished: true,
      deletedAt: null,
    },
    select: { id: true },
  });

  // Fetch products
  const products = await prisma.product.findMany({
    where: {
      storeId: store.id,
      categoryId: menCategory.id,
      status: "ACTIVE",
      deletedAt: null,
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      slug: true,
      price: true,
      compareAtPrice: true,
      thumbnailUrl: true,
      images: true,
      isFeatured: true,
      category: {
        select: { name: true, slug: true },
      },
    },
  });

  // Fetch featured products
  const featuredProducts = await prisma.product.findMany({
    where: {
      storeId: store.id,
      categoryId: menCategory.id,
      status: "ACTIVE",
      isFeatured: true,
      deletedAt: null,
    },
    take: 6,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      slug: true,
      price: true,
      compareAtPrice: true,
      thumbnailUrl: true,
      images: true,
      isFeatured: true,
      category: {
        select: { name: true, slug: true },
      },
    },
  });

  // Fetch brands
  const brands = await prisma.brand.findMany({
    where: { storeId: store.id },
    select: { name: true },
  });

  return (
    <MenCategoryClientPage
      initialProducts={products}
      initialFeaturedProducts={featuredProducts}
      brands={brands.map((b) => b.name)}
      storeSlug={store.slug}
    />
  );
}

// Create a client component wrapper
"use client";

function MenCategoryClientPage({
  initialProducts,
  initialFeaturedProducts,
  brands,
  storeSlug,
}) {
  const [products, setProducts] = useState(initialProducts);
  // ... rest of the client logic
}
```

---

### 4. Implementing Filters with API

Create an API endpoint for filtering:

```typescript
// src/app/api/store/[slug]/categories/men/products/route.ts
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  const searchParams = request.nextUrl.searchParams;
  const sizes = searchParams.get("sizes")?.split(",") || [];
  const colors = searchParams.get("colors")?.split(",") || [];
  const minPrice = parseFloat(searchParams.get("minPrice") || "0");
  const maxPrice = parseFloat(searchParams.get("maxPrice") || "999999");
  const brands = searchParams.get("brands")?.split(",") || [];
  const sortBy = searchParams.get("sortBy") || "newest";

  const store = await prisma.store.findFirst({
    where: { slug: params.slug },
    select: { id: true },
  });

  const menCategory = await prisma.category.findFirst({
    where: {
      storeId: store.id,
      slug: "men",
      isPublished: true,
    },
    select: { id: true },
  });

  const products = await prisma.product.findMany({
    where: {
      storeId: store.id,
      categoryId: menCategory.id,
      status: "ACTIVE",
      deletedAt: null,
      price: {
        gte: minPrice,
        lte: maxPrice,
      },
      ...(brands.length > 0 && {
        brand: {
          name: { in: brands },
        },
      }),
    },
    orderBy:
      sortBy === "price-asc"
        ? { price: "asc" }
        : sortBy === "price-desc"
        ? { price: "desc" }
        : { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      slug: true,
      price: true,
      compareAtPrice: true,
      thumbnailUrl: true,
      images: true,
      isFeatured: true,
      category: {
        select: { name: true, slug: true },
      },
    },
  });

  return NextResponse.json({ products });
}
```

Then update the client to use this API:

```typescript
// In page.tsx
const fetchFilteredProducts = async (filters: FilterState) => {
  const params = new URLSearchParams({
    sizes: filters.sizes.join(","),
    colors: filters.colors.join(","),
    minPrice: filters.priceRange[0].toString(),
    maxPrice: filters.priceRange[1].toString(),
    brands: filters.brands.join(","),
    sortBy: filters.sortBy,
  });

  const response = await fetch(
    `/api/store/${storeSlug}/categories/men/products?${params}`
  );
  const data = await response.json();
  setProducts(data.products);
};

// Call on filter change
useEffect(() => {
  fetchFilteredProducts(filters);
}, [filters]);
```

---

### 5. Integrating Add to Cart

```typescript
// In MenProductCard or MenQuickView
import { AddToCartButton } from "../add-to-cart-button";

// Replace disabled button with:
<AddToCartButton
  productId={product.id}
  variantId={selectedVariant?.id}
  quantity={1}
  storeSlug={storeSlug}
/>
```

---

### 6. Implementing Wishlist

Create wishlist API:

```typescript
// src/app/api/store/[slug]/wishlist/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import prisma from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { productId } = await request.json();

  // Toggle wishlist (create or delete)
  const existing = await prisma.wishlistItem.findFirst({
    where: {
      userId: session.user.id,
      productId,
    },
  });

  if (existing) {
    await prisma.wishlistItem.delete({ where: { id: existing.id } });
    return NextResponse.json({ wishlisted: false });
  } else {
    await prisma.wishlistItem.create({
      data: {
        userId: session.user.id,
        productId,
      },
    });
    return NextResponse.json({ wishlisted: true });
  }
}

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const items = await prisma.wishlistItem.findMany({
    where: { userId: session.user.id },
    select: { productId: true },
  });

  return NextResponse.json({ productIds: items.map((i) => i.productId) });
}
```

Update MenProductCard:

```typescript
const handleWishlistToggle = async (e: React.MouseEvent) => {
  e.preventDefault();
  e.stopPropagation();

  const response = await fetch(`/api/store/${storeSlug}/wishlist`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ productId: product.id }),
  });

  const data = await response.json();
  setIsWishlisted(data.wishlisted);
};
```

---

### 7. Testing Your Integration

```bash
# 1. Seed the database
STORE_ID=your-store-id npx tsx prisma/seed/men-category-seed.ts

# 2. Start dev server
npm run dev

# 3. Visit the page
open http://localhost:3000/store/your-store-slug/categories/men

# 4. Test features:
# - Hero displays
# - Sub-categories render
# - Products show in grid
# - Filters work
# - Quick view opens
# - Size guide opens
# - Responsive (resize browser)
```

---

### 8. TypeScript Types

```typescript
// Product type used by components
interface Product {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice?: number | null;
  thumbnailUrl?: string | null;
  images: string; // JSON string of image URLs
  category?: {
    name: string;
    slug: string;
  } | null;
  isFeatured?: boolean;
}

// Filter state type
interface FilterState {
  sizes: string[];
  colors: string[];
  priceRange: [number, number];
  brands: string[];
  sortBy: string;
}
```

---

### 9. Common Issues & Solutions

**Issue**: Images not loading
**Solution**: Ensure image paths are correct and images exist in `/public/men-category/`

**Issue**: Filters not working
**Solution**: Check that `onFiltersChange` callback is connected and state is updated

**Issue**: Quick view not opening
**Solution**: Verify `onQuickView` prop is passed and state is set correctly

**Issue**: Components not found
**Solution**: Check import path matches: `@/app/store/[slug]/components/men-category`

**Issue**: Type errors
**Solution**: Ensure Product type matches your Prisma schema

---

### 10. Performance Tips

1. **Use Server Components for data fetching**
2. **Implement pagination** (cursor-based with Prisma)
3. **Cache filter results** with React Query or SWR
4. **Optimize images** with proper sizes attribute
5. **Lazy load below-the-fold content**

---

For more details, see:
- Full Implementation: `docs/MEN_CATEGORY_IMPLEMENTATION.md`
- Quick Start: `MEN_CATEGORY_QUICKSTART.md`
