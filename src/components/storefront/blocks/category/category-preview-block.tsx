"use client";
/**
 * Category Preview Block Variants
 *
 * Ported from tailwind-css-prebuild-ui-themes ecommerce/category-previews.
 * All colours use CSS theme variables (bg-primary, text-foreground, etc.)
 *
 * Variants:
 *  – image-backgrounds  : three-column grid, images fill the card background
 *  – three-column       : three-column with description text
 *  – split-images       : alternating split image layout
 *  – scrolling-cards    : horizontally-scrollable category cards
 */

import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { ArrowRight } from "lucide-react";
import type { CategoryPreviewProps, CategoryPreviewVariant, BlockCategory } from "../types";

// ── Image Backgrounds Variant ──────────────────────────────────────────
function ImageBackgroundsVariant({
  categories,
  heading,
  cta,
}: Omit<CategoryPreviewProps, "variant">) {
  return (
    <section className="bg-background" aria-labelledby={heading ? "cat-previews-heading" : undefined}>
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        {heading && (
          <h2
            id="cat-previews-heading"
            className="text-2xl font-bold tracking-tight text-foreground mb-10"
          >
            {heading}
          </h2>
        )}

        <div className="grid grid-cols-1 gap-y-6 sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-3 xl:gap-x-8">
          {categories.map((category) => (
            <CategoryImageCard key={category.id} category={category} />
          ))}
        </div>

        {cta && (
          <div className="mt-12 text-center">
            <Link
              href={cta.href}
              className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary/80 transition-colors"
            >
              {cta.text}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

function CategoryImageCard({ category }: { category: BlockCategory }) {
  return (
    <Link
      href={category.href}
      className="group relative overflow-hidden rounded-xl bg-muted aspect-[4/3] block"
      aria-label={`Browse ${category.name}`}
    >
      {category.image ? (
        <Image
          src={category.image.src}
          alt={category.image.alt}
          fill
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          unoptimized
        />
      ) : (
        <div className="absolute inset-0 bg-linear-to-br from-primary/20 to-secondary/20" />
      )}
      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/20 to-transparent" />

      {/* Text */}
      <div className="absolute inset-x-0 bottom-0 p-6">
        <h3 className="text-lg font-semibold text-white">
          {category.name}
        </h3>
        {category.productCount !== undefined && (
          <p className="mt-0.5 text-sm text-white/70">
            {category.productCount} {category.productCount === 1 ? "product" : "products"}
          </p>
        )}
        <div
          className="mt-3 flex items-center gap-1 text-sm font-medium text-white/80 group-hover:text-white transition-colors"
          aria-hidden="true"
        >
          Shop now
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </div>
      </div>
    </Link>
  );
}

// ── Three Column With Description Variant ─────────────────────────────
function ThreeColumnVariant({
  categories,
  heading,
  cta,
}: Omit<CategoryPreviewProps, "variant">) {
  return (
    <section className="bg-background" aria-labelledby={heading ? "cat-three-heading" : undefined}>
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        {heading && (
          <h2
            id="cat-three-heading"
            className="text-2xl font-bold tracking-tight text-foreground"
          >
            {heading}
          </h2>
        )}

        <div
          className={cn(
            "grid grid-cols-1 gap-y-12 sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-3 lg:gap-x-8",
            heading && "mt-10",
          )}
        >
          {categories.map((category) => (
            <div key={category.id}>
              <div className="relative h-80 w-full overflow-hidden rounded-lg sm:aspect-[2/3] sm:h-auto">
                {category.image ? (
                  <Image
                    src={category.image.src}
                    alt={category.image.alt}
                    fill
                    className="object-cover object-center group-hover:opacity-75 transition-opacity"
                    unoptimized
                  />
                ) : (
                  <div className="size-full bg-muted flex items-center justify-center">
                    <span className="text-4xl opacity-20" aria-hidden="true">📦</span>
                  </div>
                )}
              </div>
              <div className="mt-4">
                <Link
                  href={category.href}
                  className="text-base font-semibold text-foreground hover:text-primary transition-colors"
                >
                  <span className="absolute inset-0" aria-hidden="true" />
                  {category.name}
                </Link>
                {category.description && (
                  <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
                    {category.description}
                  </p>
                )}
                <p className="mt-3 text-sm font-medium text-primary group-hover:text-primary/80">
                  Shop the collection
                  <span aria-hidden="true"> &rarr;</span>
                </p>
              </div>
            </div>
          ))}
        </div>

        {cta && (
          <div className="mt-12 text-center">
            <Link
              href={cta.href}
              className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary/80 transition-colors"
            >
              {cta.text}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

// ── Split Images Variant ───────────────────────────────────────────────
function SplitImagesVariant({
  categories,
  heading,
}: Omit<CategoryPreviewProps, "variant">) {
  const pairs = [];
  for (let i = 0; i < categories.length; i += 2) {
    pairs.push(categories.slice(i, i + 2));
  }

  return (
    <section className="bg-background" aria-labelledby={heading ? "cat-split-heading" : undefined}>
      <div className="mx-auto max-w-7xl lg:px-8 py-16 sm:py-24">
        {heading && (
          <h2 id="cat-split-heading" className="sr-only">
            {heading}
          </h2>
        )}

        <div className="space-y-14 sm:space-y-20">
          {pairs.map((pair, pairIdx) => (
            <div
              key={pairIdx}
              className={cn(
                "flex flex-col gap-y-8 lg:flex-row lg:gap-x-8",
                pairIdx % 2 !== 0 && "lg:flex-row-reverse",
              )}
            >
              {pair.map((category) => (
                <Link
                  key={category.id}
                  href={category.href}
                  className="group relative isolate overflow-hidden aspect-[5/3] rounded-2xl flex-1"
                >
                  {category.image ? (
                    <Image
                      src={category.image.src}
                      alt={category.image.alt}
                      fill
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                      unoptimized
                    />
                  ) : (
                    <div className="size-full bg-linear-to-br from-primary/20 to-secondary/20" />
                  )}
                  <div className="absolute inset-0 bg-linear-to-t from-black/70 to-black/10" />
                  <div className="absolute bottom-6 left-6">
                    <h3 className="text-xl font-bold text-white">{category.name}</h3>
                    <p className="mt-1 text-sm font-medium text-white/70 group-hover:text-white/90">
                      Shop now &rarr;
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── Scrolling Cards Variant ────────────────────────────────────────────
function ScrollingCardsVariant({
  categories,
  heading,
  cta,
}: Omit<CategoryPreviewProps, "variant">) {
  return (
    <section className="bg-background overflow-x-hidden" aria-labelledby={heading ? "cat-scroll-heading" : undefined}>
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        {(heading || cta) && (
          <div className="flex items-center justify-between mb-10">
            {heading && (
              <h2 id="cat-scroll-heading" className="text-2xl font-bold tracking-tight text-foreground">
                {heading}
              </h2>
            )}
            {cta && (
              <Link
                href={cta.href}
                className="text-sm font-semibold text-primary hover:text-primary/80 transition-colors flex items-center gap-1"
              >
                {cta.text}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            )}
          </div>
        )}

        {/* Scrollable container */}
        <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 snap-x snap-mandatory scrollbar-thin scrollbar-track-transparent scrollbar-thumb-border">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={category.href}
              className="group relative shrink-0 w-56 sm:w-64 snap-start overflow-hidden rounded-xl bg-muted"
              aria-label={`Browse ${category.name}`}
            >
              <div className="aspect-square overflow-hidden">
                {category.image ? (
                  <Image
                    src={category.image.src}
                    alt={category.image.alt}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-110"
                    unoptimized
                  />
                ) : (
                  <div className="size-full bg-linear-to-br from-primary/20 to-secondary/20 flex items-center justify-center">
                    <span className="text-4xl opacity-20" aria-hidden="true">📦</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent" />
              </div>
              <div className="absolute inset-x-0 bottom-0 p-4">
                <p className="text-base font-semibold text-white">{category.name}</p>
                {category.productCount !== undefined && (
                  <p className="text-xs text-white/70 mt-0.5">{category.productCount} products</p>
                )}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Public API: CategoryPreviewBlock
// ═══════════════════════════════════════════════════════════════════════

const VARIANT_MAP: Record<
  CategoryPreviewVariant,
  React.ComponentType<Omit<CategoryPreviewProps, "variant">>
> = {
  "image-backgrounds": ImageBackgroundsVariant,
  "three-column": ThreeColumnVariant,
  "split-images": SplitImagesVariant,
  "scrolling-cards": ScrollingCardsVariant,
};

/**
 * CategoryPreviewBlock
 *
 * Flexible category preview section with multiple visual variants.
 * All colours are theme-variable driven for live customisation.
 */
export function CategoryPreviewBlock(props: CategoryPreviewProps) {
  const variant: CategoryPreviewVariant = props.variant ?? "image-backgrounds";
  const Component = VARIANT_MAP[variant] ?? ImageBackgroundsVariant;
  return <Component {...props} />;
}

export {
  ImageBackgroundsVariant,
  ThreeColumnVariant,
  SplitImagesVariant,
  ScrollingCardsVariant,
};
export type { CategoryPreviewProps, CategoryPreviewVariant };
