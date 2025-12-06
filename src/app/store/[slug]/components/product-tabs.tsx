"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface ProductTabsProps {
  description?: string | null;
  specifications: {
    sku: string;
    barcode?: string | null;
    weight?: number | null;
    length?: number | null;
    width?: number | null;
    height?: number | null;
  };
  className?: string;
}

/**
 * Product tabs component for product detail page
 * Features: Description, Specifications, and Reviews tabs
 * Uses shadcn/ui Tabs primitives
 */
export function ProductTabs({ description, specifications, className }: ProductTabsProps) {
  return (
    <Tabs defaultValue="description" className={className}>
      <TabsList className="w-full justify-start border-b rounded-none h-auto p-0 bg-transparent">
        <TabsTrigger
          value="description"
          className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent"
        >
          Description
        </TabsTrigger>
        <TabsTrigger
          value="specs"
          className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent"
        >
          Specifications
        </TabsTrigger>
        <TabsTrigger
          value="reviews"
          className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent"
        >
          Reviews
        </TabsTrigger>
      </TabsList>

      <TabsContent value="description" className="mt-6">
        <div className="prose prose-sm max-w-none dark:prose-invert">
          {description ? (
            <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
              {description}
            </p>
          ) : (
            <p className="text-muted-foreground">
              No description available for this product.
            </p>
          )}
        </div>
      </TabsContent>

      <TabsContent value="specs" className="mt-6">
        <div className="grid gap-3">
          <div className="grid grid-cols-3 gap-4 py-3 border-b">
            <span className="font-medium">SKU</span>
            <span className="col-span-2 text-muted-foreground">{specifications.sku}</span>
          </div>
          {specifications.barcode && (
            <div className="grid grid-cols-3 gap-4 py-3 border-b">
              <span className="font-medium">Barcode</span>
              <span className="col-span-2 text-muted-foreground">{specifications.barcode}</span>
            </div>
          )}
          {specifications.weight && (
            <div className="grid grid-cols-3 gap-4 py-3 border-b">
              <span className="font-medium">Weight</span>
              <span className="col-span-2 text-muted-foreground">{specifications.weight} kg</span>
            </div>
          )}
          {(specifications.length && specifications.width && specifications.height) && (
            <div className="grid grid-cols-3 gap-4 py-3 border-b">
              <span className="font-medium">Dimensions</span>
              <span className="col-span-2 text-muted-foreground">
                {specifications.length} × {specifications.width} × {specifications.height} cm
              </span>
            </div>
          )}
        </div>
      </TabsContent>

      <TabsContent value="reviews" className="mt-6">
        <div className="text-center py-12">
          <p className="text-muted-foreground mb-4">
            No reviews yet. Be the first to review this product!
          </p>
          {/* TODO: Add review form and list when review feature is implemented */}
        </div>
      </TabsContent>
    </Tabs>
  );
}
