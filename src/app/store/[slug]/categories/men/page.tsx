"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { Breadcrumb } from "../../components/breadcrumb";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import {
  MenCategoryHero,
  MenProductGrid,
  MenCategoryFilter,
  MenQuickView,
  MenSizeGuide,
  MenFeaturedProducts,
  FilterState,
} from "../../components/men-category";
import { Loader2, SlidersHorizontal, Ruler } from "lucide-react";
import Link from "next/link";
import Image from "next/image";

// Sub-categories for Men's fashion
const SUB_CATEGORIES = [
  { name: "Shirts", slug: "shirts", icon: "👔", image: "/men-category/category-casual.jpg" },
  { name: "Pants", slug: "pants", icon: "👖", image: "/men-category/category-tailoring.jpg" },
  { name: "Jackets & Outerwear", slug: "jackets", icon: "🧥", image: "/men-category/category-casual.jpg" },
  { name: "Accessories", slug: "accessories", icon: "🎩", image: "/men-category/category-accessories.jpg" },
  { name: "Shoes", slug: "shoes", icon: "👞", image: "/men-category/category-tailoring.jpg" },
];

/**
 * Men's Category Landing Page
 * Server component pattern with client-side filtering and interactions
 */
export default function MenCategoryPage() {
  const params = useParams();
  const storeSlug = params.slug as string;

  const [products, setProducts] = useState<any[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<any[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [quickViewProduct, setQuickViewProduct] = useState<any | null>(null);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [filters, setFilters] = useState<FilterState>({
    sizes: [],
    colors: [],
    priceRange: [0, 500],
    brands: [],
    sortBy: "newest",
  });

  // Fetch products on mount
  useEffect(() => {
    const fetchProducts = async () => {
      setIsLoading(true);
      try {
        // In production, this would be an actual API call
        // For now, using mock data structure
        const mockProducts = Array.from({ length: 20 }, (_, i) => ({
          id: `men-product-${i + 1}`,
          name: `Men's Product ${i + 1}`,
          slug: `mens-product-${i + 1}`,
          price: Math.floor(Math.random() * 200) + 30,
          compareAtPrice: Math.random() > 0.5 ? Math.floor(Math.random() * 300) + 200 : null,
          thumbnailUrl: `/men-category/product-${(i % 4) + 1}.jpg`,
          images: JSON.stringify([`/men-category/product-${(i % 4) + 1}.jpg`]),
          category: {
            name: "Men's Fashion",
            slug: "men",
          },
          isFeatured: Math.random() > 0.7,
        }));

        setProducts(mockProducts);
        setFeaturedProducts(mockProducts.filter(p => p.isFeatured).slice(0, 6));
        setBrands(["Nike", "Adidas", "Levi's", "Ralph Lauren", "Tommy Hilfiger"]);
      } catch (error) {
        console.error("Error fetching products:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProducts();
  }, []);

  // Filter products based on current filters
  const filteredProducts = products.filter((product) => {
    // Price filter
    if (product.price < filters.priceRange[0] || product.price > filters.priceRange[1]) {
      return false;
    }
    // Add more filter logic here
    return true;
  });

  // Sort products
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    switch (filters.sortBy) {
      case "price-asc":
        return a.price - b.price;
      case "price-desc":
        return b.price - a.price;
      case "popular":
        return b.isFeatured ? 1 : -1;
      case "newest":
      default:
        return 0;
    }
  });

  const handleQuickView = (productId: string) => {
    const product = products.find((p) => p.id === productId);
    if (product) {
      setQuickViewProduct(product);
    }
  };

  const breadcrumbItems = [
    { label: "Home", href: `/store/${storeSlug}` },
    { label: "Categories", href: `/store/${storeSlug}/categories` },
    { label: "Men's" },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <div className="container mx-auto px-4 py-6">
        <Breadcrumb items={breadcrumbItems} className="mb-6" />
        <MenCategoryHero
          title="Men's Collection"
          subtitle="Discover timeless style and modern sophistication"
          imageUrl="/men-category/men-hero.jpg"
        />
      </div>

      {/* Sub-Categories Section */}
      <section className="container mx-auto px-4 py-12">
        <h2 className="text-2xl md:text-3xl font-bold mb-6">Shop by Category</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {SUB_CATEGORIES.map((category) => (
            <Link
              key={category.slug}
              href={`/store/${storeSlug}/categories/men?subcategory=${category.slug}`}
              className="group"
            >
              <div className="relative aspect-square rounded-lg overflow-hidden bg-muted border-2 border-transparent hover:border-primary transition-all duration-300 hover:shadow-lg">
                <Image
                  src={category.image}
                  alt={category.name}
                  fill
                  className="object-cover group-hover:scale-110 transition-transform duration-500"
                  unoptimized
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
                  <p className="text-2xl mb-1">{category.icon}</p>
                  <p className="font-semibold text-sm">{category.name}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      {featuredProducts.length > 0 && (
        <div className="container mx-auto px-4 py-8">
          <MenFeaturedProducts
            products={featuredProducts}
            storeSlug={storeSlug}
            title="Featured Products"
            onQuickView={handleQuickView}
          />
        </div>
      )}

      {/* Main Products Section with Filters */}
      <section id="products-section" className="container mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold">All Men's Products</h2>
            <p className="text-muted-foreground mt-1">
              {sortedProducts.length} {sortedProducts.length === 1 ? "product" : "products"} available
            </p>
          </div>

          <div className="flex gap-3">
            {/* Size Guide Button */}
            <Button
              variant="outline"
              onClick={() => setShowSizeGuide(true)}
              className="hidden md:flex"
            >
              <Ruler className="mr-2 h-4 w-4" />
              Size Guide
            </Button>

            {/* Mobile Filter Button */}
            <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" className="lg:hidden">
                  <SlidersHorizontal className="mr-2 h-4 w-4" />
                  Filters
                  {(filters.sizes.length > 0 ||
                    filters.colors.length > 0 ||
                    filters.brands.length > 0) && (
                    <Badge className="ml-2" variant="secondary">
                      {filters.sizes.length + filters.colors.length + filters.brands.length}
                    </Badge>
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[300px] sm:w-[400px] overflow-y-auto">
                <MenCategoryFilter
                  filters={filters}
                  onFiltersChange={(newFilters) => {
                    setFilters(newFilters);
                    setMobileFiltersOpen(false);
                  }}
                  availableBrands={brands}
                />
              </SheetContent>
            </Sheet>
          </div>
        </div>

        <div className="grid lg:grid-cols-[280px_1fr] gap-8" id="filters-section">
          {/* Desktop Filters Sidebar */}
          <aside className="hidden lg:block">
            <div className="sticky top-24">
              <MenCategoryFilter
                filters={filters}
                onFiltersChange={setFilters}
                availableBrands={brands}
              />
              <Button
                variant="outline"
                onClick={() => setShowSizeGuide(true)}
                className="w-full mt-4"
              >
                <Ruler className="mr-2 h-4 w-4" />
                View Size Guide
              </Button>
            </div>
          </aside>

          {/* Products Grid */}
          <div>
            {isLoading ? (
              <div className="flex justify-center items-center py-24">
                <Loader2 className="h-12 w-12 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <MenProductGrid
                products={sortedProducts}
                storeSlug={storeSlug}
                onQuickView={handleQuickView}
                columns={{ mobile: 1, tablet: 2, desktop: 3 }}
              />
            )}
          </div>
        </div>
      </section>

      {/* Quick View Modal */}
      <MenQuickView
        product={quickViewProduct}
        storeSlug={storeSlug}
        isOpen={!!quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />

      {/* Size Guide Modal */}
      <MenSizeGuide isOpen={showSizeGuide} onClose={() => setShowSizeGuide(false)} />
    </div>
  );
}
