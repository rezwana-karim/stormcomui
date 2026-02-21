"use client";

/**
 * ProductTabs — client component.
 *
 * Extracted from the server-rendered product page so that the Radix UI
 * `Tabs` component (which generates dynamic IDs via `useId`) is only
 * mounted on the client. This prevents the SSR ↔ hydration ID mismatch
 * that would otherwise occur when Next.js server-renders an RSC page
 * containing Radix primitives.
 */

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Specs {
  sku?: string | null;
  barcode?: string | null;
  weight?: number | null;
  length?: number | null;
  width?: number | null;
  height?: number | null;
}

interface ProductTabsProps {
  description?: string | null;
  specs: Specs;
}

export function ProductTabs({ description, specs }: ProductTabsProps) {
  return (
    <Tabs defaultValue="description" className="w-full">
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
          {specs.sku && (
            <div className="grid grid-cols-3 gap-4 py-3 border-b">
              <span className="font-medium">SKU</span>
              <span className="col-span-2 text-muted-foreground">{specs.sku}</span>
            </div>
          )}
          {specs.barcode && (
            <div className="grid grid-cols-3 gap-4 py-3 border-b">
              <span className="font-medium">Barcode</span>
              <span className="col-span-2 text-muted-foreground">{specs.barcode}</span>
            </div>
          )}
          {specs.weight && (
            <div className="grid grid-cols-3 gap-4 py-3 border-b">
              <span className="font-medium">Weight</span>
              <span className="col-span-2 text-muted-foreground">{specs.weight} kg</span>
            </div>
          )}
          {specs.length && specs.width && specs.height && (
            <div className="grid grid-cols-3 gap-4 py-3 border-b">
              <span className="font-medium">Dimensions</span>
              <span className="col-span-2 text-muted-foreground">
                {specs.length} × {specs.width} × {specs.height} cm
              </span>
            </div>
          )}
        </div>
      </TabsContent>
    </Tabs>
  );
}
