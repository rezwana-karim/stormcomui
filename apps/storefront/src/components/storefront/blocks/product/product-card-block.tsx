"use client";
/**
 * Product Card Block Variants
 *
 * Multiple product card/grid designs ported from tailwind-css-prebuild-ui-themes.
 * Theme-variable driven – all hard-coded Tailwind palette utilities replaced
 * with CSS variable-backed classes (bg-primary, text-foreground, etc.)
 *
 * Card Variants:
 *  – standard     : Image + name + price (clean, universal)
 *  – detailed     : Card with description, options line, full price
 *  – overlay      : Image fills card; name/price appear on hover
 *  – minimal      : Just image + subtle name + price (luxury feel)
 *  – horizontal   : Thumbnail left, details right (list view)
 *  – tall-image   : Portrait-aspect image, minimal footer
 */

import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { ShoppingCart, Heart, Eye, Star } from "lucide-react";
import type { ProductCardProps, ProductCardVariant, ProductGridProps, BlockProduct } from "../types";

// ── Star rating ────────────────────────────────────────────────────────
function StarRating({
  rating,
  count,
}: {
  rating: number;
  count: number;
}) {
  return (
    <div
      className="flex items-center gap-1"
      aria-label={`Rating: ${rating} out of 5 (${count} reviews)`}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={cn(
            "size-3.5",
            i <= Math.round(rating)
              ? "fill-yellow-400 text-yellow-400"
              : "fill-muted text-muted-foreground/40",
          )}
          aria-hidden="true"
        />
      ))}
      <span className="text-xs text-muted-foreground">({count})</span>
    </div>
  );
}

// ── Discount badge ─────────────────────────────────────────────────────
function DiscountBadge({ text }: { text: string }) {
  return (
    <span className="absolute top-2 left-2 z-10 rounded-full bg-destructive px-2.5 py-0.5 text-xs font-semibold text-destructive-foreground">
      {text}
    </span>
  );
}

// ── "New" badge ────────────────────────────────────────────────────────
function NewBadge() {
  return (
    <span className="absolute top-2 left-2 z-10 rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">
      New
    </span>
  );
}

// ── AddToCart icon button ──────────────────────────────────────────────
function AddToCartBtn({
  productId,
  name,
  onAddToCart,
}: {
  productId: string;
  name: string;
  onAddToCart?: (id: string) => void;
}) {
  if (!onAddToCart) return null;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        onAddToCart(productId);
      }}
      className="rounded-full bg-background p-2 shadow-md ring-1 ring-border hover:bg-primary hover:text-primary-foreground hover:ring-primary transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
      aria-label={`Add ${name} to cart`}
    >
      <ShoppingCart className="size-4" aria-hidden="true" />
    </button>
  );
}

// ── Quick-view button ──────────────────────────────────────────────────
function QuickViewBtn({
  productId,
  name,
  onQuickView,
}: {
  productId: string;
  name: string;
  onQuickView?: (id: string) => void;
}) {
  if (!onQuickView) return null;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        onQuickView(productId);
      }}
      className="rounded-full bg-background p-2 shadow-md ring-1 ring-border hover:bg-primary hover:text-primary-foreground hover:ring-primary transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
      aria-label={`Quick view ${name}`}
    >
      <Eye className="size-4" aria-hidden="true" />
    </button>
  );
}

// ── Price display ──────────────────────────────────────────────────────
function PriceDisplay({
  price,
  compareAtPrice,
  className,
}: {
  price: string;
  compareAtPrice?: string;
  className?: string;
}) {
  if (compareAtPrice) {
    return (
      <p className={cn("flex items-center gap-2", className)}>
        <span className="text-sm font-medium text-destructive" aria-label={`Sale price ${price}`}>
          {price}
        </span>
        <span
          className="text-sm text-muted-foreground line-through"
          aria-label={`Original price ${compareAtPrice}`}
        >
          {compareAtPrice}
        </span>
      </p>
    );
  }
  return (
    <p className={cn("text-sm font-medium text-foreground", className)} aria-label={`Price ${price}`}>
      {price}
    </p>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Variant: Standard
// ═══════════════════════════════════════════════════════════════════════
function StandardCard({
  id,
  name,
  href,
  price,
  compareAtPrice,
  badge,
  isNew,
  image,
  rating,
  onAddToCart,
  onQuickView,
}: ProductCardProps) {
  return (
    <div className="group relative flex flex-col">
      {/* Image container */}
      <div className="relative aspect-square overflow-hidden rounded-xl bg-muted">
        <Link href={href} tabIndex={-1} aria-hidden="true">
          {image.src ? (
            <Image
              src={image.src}
              alt={image.alt}
              fill
              className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
              unoptimized
            />
          ) : (
            <div className="size-full flex items-center justify-center">
              <ShoppingCart className="size-12 text-muted-foreground/20" />
            </div>
          )}
        </Link>

        {/* Badges */}
        {badge && <DiscountBadge text={badge} />}
        {isNew && !badge && <NewBadge />}

        {/* Action buttons (appear on hover) */}
        <div
          className="absolute right-2 top-2 flex flex-col gap-2 translate-x-12 group-hover:translate-x-0 transition-transform duration-200"
          aria-hidden="true"
        >
          <AddToCartBtn productId={id} name={name} onAddToCart={onAddToCart} />
          <QuickViewBtn productId={id} name={name} onQuickView={onQuickView} />
        </div>
      </div>

      {/* Details */}
      <div className="mt-3 space-y-1">
        <h3 className="text-sm font-medium text-foreground">
          <Link href={href} className="hover:text-primary transition-colors focus-visible:outline-none focus-visible:underline">
            <span className="absolute inset-0" aria-hidden="true" />
            {name}
          </Link>
        </h3>
        {rating && <StarRating rating={rating.value} count={rating.count} />}
        <PriceDisplay price={price} compareAtPrice={compareAtPrice} />
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Variant: Detailed (with description + options)
// ═══════════════════════════════════════════════════════════════════════
function DetailedCard({
  id,
  name,
  href,
  price,
  compareAtPrice,
  badge,
  isNew,
  description,
  options,
  image,
  rating,
  onAddToCart,
  onQuickView,
}: ProductCardProps) {
  return (
    <div className="group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm hover:shadow-md transition-shadow">
      {/* Image */}
      <div className="relative aspect-[3/4] overflow-hidden bg-muted">
        <Link href={href} tabIndex={-1} aria-hidden="true">
          {image.src ? (
            <Image
              src={image.src}
              alt={image.alt}
              fill
              className="object-cover object-center transition-opacity group-hover:opacity-90"
              unoptimized
            />
          ) : (
            <div className="size-full flex items-center justify-center bg-muted">
              <ShoppingCart className="size-12 text-muted-foreground/20" />
            </div>
          )}
        </Link>
        {badge && <DiscountBadge text={badge} />}
        {isNew && !badge && <NewBadge />}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col space-y-2 p-4">
        <h3 className="text-sm font-medium text-foreground">
          <Link
            href={href}
            className="relative hover:text-primary transition-colors focus-visible:outline-none focus-visible:underline"
          >
            <span className="absolute inset-0" aria-hidden="true" />
            {name}
          </Link>
        </h3>
        {description && (
          <p className="text-xs text-muted-foreground line-clamp-2 flex-1">{description}</p>
        )}
        {rating && <StarRating rating={rating.value} count={rating.count} />}
        <div className="flex items-center justify-between mt-auto pt-2">
          <div>
            {options && (
              <p className="text-xs text-muted-foreground italic mb-1">{options}</p>
            )}
            <PriceDisplay price={price} compareAtPrice={compareAtPrice} />
          </div>
          <AddToCartBtn productId={id} name={name} onAddToCart={onAddToCart} />
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Variant: Overlay (image fills card, text on hover overlay)
// ═══════════════════════════════════════════════════════════════════════
function OverlayCard({
  id,
  name,
  href,
  price,
  compareAtPrice,
  badge,
  isNew,
  image,
  onAddToCart,
}: ProductCardProps) {
  return (
    <div className="group relative overflow-hidden rounded-xl bg-muted">
      {/* Full-bleed image */}
      <div className="aspect-square overflow-hidden">
        <Link href={href} tabIndex={-1} aria-hidden="true">
          {image.src ? (
            <Image
              src={image.src}
              alt={image.alt}
              fill
              className="object-cover object-center transition-transform duration-700 group-hover:scale-110"
              unoptimized
            />
          ) : (
            <div className="size-full flex items-center justify-center bg-muted">
              <ShoppingCart className="size-12 text-muted-foreground/20" />
            </div>
          )}
        </Link>
      </div>

      {badge && <DiscountBadge text={badge} />}
      {isNew && !badge && <NewBadge />}

      {/* Overlay panel */}
      <div className="absolute inset-x-0 bottom-0 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out bg-background/95 backdrop-blur-sm p-4 flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-medium text-foreground truncate">
            <Link href={href} className="hover:text-primary">
              {name}
            </Link>
          </h3>
          <PriceDisplay price={price} compareAtPrice={compareAtPrice} className="mt-0.5" />
        </div>
        {onAddToCart && (
          <button
            type="button"
            onClick={() => onAddToCart(id)}
            className="shrink-0 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            aria-label={`Add ${name} to cart`}
          >
            Add to cart
          </button>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Variant: Minimal (luxury/editorial feel)
// ═══════════════════════════════════════════════════════════════════════
function MinimalCard({
  id,
  name,
  href,
  price,
  compareAtPrice,
  badge,
  image,
  onAddToCart,
}: ProductCardProps) {
  return (
    <div className="group relative">
      {/* Image */}
      <div className="relative aspect-[3/4] overflow-hidden bg-muted rounded-lg">
        <Link href={href} tabIndex={-1} aria-hidden="true">
          {image.src ? (
            <Image
              src={image.src}
              alt={image.alt}
              fill
              className="object-cover transition-transform duration-700 group-hover:scale-105"
              unoptimized
            />
          ) : (
            <div className="size-full bg-muted" />
          )}
        </Link>
        {badge && (
          <span className="absolute top-3 left-3 text-xs font-medium text-foreground bg-background/90 px-2 py-0.5 rounded">
            {badge}
          </span>
        )}
        {onAddToCart && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onAddToCart(id);
            }}
            className="absolute inset-x-4 bottom-4 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg bg-background/95 py-2 text-xs font-semibold text-foreground hover:bg-primary hover:text-primary-foreground"
            aria-label={`Add ${name} to cart`}
          >
            Add to bag
          </button>
        )}
      </div>

      {/* Text – minimal */}
      <div className="mt-3">
        <h3 className="text-sm text-foreground">
          <Link href={href} className="hover:text-primary">
            {name}
          </Link>
        </h3>
        <PriceDisplay price={price} compareAtPrice={compareAtPrice} className="mt-0.5" />
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Variant: Horizontal (list view)
// ═══════════════════════════════════════════════════════════════════════
function HorizontalCard({
  id,
  name,
  href,
  price,
  compareAtPrice,
  badge,
  description,
  options,
  image,
  rating,
  onAddToCart,
}: ProductCardProps) {
  return (
    <div className="group flex gap-4 border-b border-border py-5 first:border-t">
      {/* Thumbnail */}
      <div className="relative size-24 shrink-0 overflow-hidden rounded-lg bg-muted">
        <Link href={href} tabIndex={-1} aria-hidden="true">
          {image.src ? (
            <Image
              src={image.src}
              alt={image.alt}
              fill
              className="object-cover group-hover:opacity-90 transition-opacity"
              unoptimized
            />
          ) : (
            <div className="size-full bg-muted" />
          )}
        </Link>
        {badge && <DiscountBadge text={badge} />}
      </div>

      {/* Details */}
      <div className="flex flex-1 flex-col justify-between min-w-0">
        <div>
          <h3 className="text-sm font-medium text-foreground">
            <Link href={href} className="hover:text-primary transition-colors focus-visible:underline">
              {name}
            </Link>
          </h3>
          {description && (
            <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{description}</p>
          )}
          {options && (
            <p className="mt-1 text-xs text-muted-foreground italic">{options}</p>
          )}
          {rating && <div className="mt-1"><StarRating rating={rating.value} count={rating.count} /></div>}
        </div>

        <div className="mt-2 flex items-center justify-between">
          <PriceDisplay price={price} compareAtPrice={compareAtPrice} />
          <AddToCartBtn productId={id} name={name} onAddToCart={onAddToCart} />
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Variant: Tall image
// ═══════════════════════════════════════════════════════════════════════
function TallImageCard({
  id,
  name,
  href,
  price,
  compareAtPrice,
  badge,
  isNew,
  image,
  onAddToCart,
}: ProductCardProps) {
  return (
    <div className="group relative">
      <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-muted">
        <Link href={href} tabIndex={-1} aria-hidden="true">
          {image.src ? (
            <Image
              src={image.src}
              alt={image.alt}
              fill
              className="object-cover transition-transform duration-700 group-hover:scale-105"
              unoptimized
            />
          ) : (
            <div className="size-full bg-muted" />
          )}
        </Link>
        {badge && <DiscountBadge text={badge} />}
        {isNew && !badge && <NewBadge />}
      </div>
      <div className="mt-3 flex items-start justify-between">
        <div>
          <h3 className="text-sm font-medium text-foreground">
            <Link href={href} className="hover:text-primary focus-visible:underline">
              {name}
            </Link>
          </h3>
          <PriceDisplay price={price} compareAtPrice={compareAtPrice} className="mt-0.5" />
        </div>
        <AddToCartBtn productId={id} name={name} onAddToCart={onAddToCart} />
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Map of variants
// ═══════════════════════════════════════════════════════════════════════

const CARD_MAP: Record<ProductCardVariant, React.ComponentType<ProductCardProps>> = {
  standard: StandardCard,
  detailed: DetailedCard,
  overlay: OverlayCard,
  minimal: MinimalCard,
  horizontal: HorizontalCard,
  "tall-image": TallImageCard,
};

// ═══════════════════════════════════════════════════════════════════════
// ProductCardBlock – renders a single card in the chosen variant
// ═══════════════════════════════════════════════════════════════════════

/**
 * ProductCardBlock
 *
 * Renders a single product card in one of the available visual styles.
 * All colours respond to the active store theme.
 */
export function ProductCardBlock(props: ProductCardProps) {
  const variant: ProductCardVariant = props.variant ?? "standard";
  const Component = CARD_MAP[variant] ?? StandardCard;
  return <Component {...props} />;
}

// ═══════════════════════════════════════════════════════════════════════
// ProductGridBlock – responsive grid of ProductCardBlock
// ═══════════════════════════════════════════════════════════════════════

const GRID_CLASS: Record<2 | 3 | 4, string> = {
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
};

/**
 * ProductGridBlock
 *
 * Responsive product grid with optional heading, CTA link and multi-variant cards.
 *
 * @example
 * <ProductGridBlock
 *   products={products}
 *   variant="detailed"
 *   columns={3}
 *   heading="New Arrivals"
 *   cta={{ text: "View All", href: "/products" }}
 * />
 */
export function ProductGridBlock({
  products,
  variant = "standard",
  columns = 4,
  onAddToCart,
  onQuickView,
  heading,
  cta,
}: ProductGridProps) {
  const isHorizontal = variant === "horizontal";

  return (
    <div>
      {(heading || cta) && (
        <div className="flex items-center justify-between mb-8">
          {heading && (
            <h2 className="text-2xl font-bold tracking-tight text-foreground">{heading}</h2>
          )}
          {cta && (
            <Link
              href={cta.href}
              className="text-sm font-semibold text-primary hover:text-primary/80 transition-colors flex items-center gap-1"
            >
              {cta.text}
              <span aria-hidden="true"> →</span>
            </Link>
          )}
        </div>
      )}

      {isHorizontal ? (
        <div className="divide-y divide-border">
          {products.map((product) => (
            <ProductCardBlock
              key={product.id}
              {...product}
              variant={variant}
              onAddToCart={onAddToCart}
              onQuickView={onQuickView}
            />
          ))}
        </div>
      ) : (
        <div className={cn("grid gap-x-6 gap-y-10", GRID_CLASS[columns])}>
          {products.map((product) => (
            <ProductCardBlock
              key={product.id}
              {...product}
              variant={variant}
              onAddToCart={onAddToCart}
              onQuickView={onQuickView}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export {
  StandardCard,
  DetailedCard,
  OverlayCard,
  MinimalCard,
  HorizontalCard,
  TallImageCard,
};
export type { ProductCardProps, ProductCardVariant, ProductGridProps };
