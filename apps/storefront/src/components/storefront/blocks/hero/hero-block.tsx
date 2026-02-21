"use client";
/**
 * Hero Block Variants
 *
 * Multiple hero section designs ported from tailwind-css-prebuild-ui-themes.
 * All colours are CSS-variable driven (bg-primary, text-primary, etc.)
 * so they respond to the store owner's theme settings in real-time.
 *
 * Variants:
 *  – centered        : centred text, optional badge, dual CTAs
 *  – split-left      : content left, image right
 *  – split-right     : image left, content right
 *  – image-tiles     : full-bleed with decorative image tile grid
 *  – angled          : content left, image right with diagonal clip
 *  – full-bleed      : full-width background image with overlay
 */

import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import type { HeroBlockProps, HeroVariant } from "../types";
import { ArrowRight, ShoppingBag, Sparkles } from "lucide-react";

// ── Star rating helper (used in social-proof strip) ────────────────────
function StarRating({ rating }: { rating: number }) {
  return (
    <span className="flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          className={cn(
            "size-4 fill-current",
            i <= rating ? "text-yellow-400" : "text-muted/40",
          )}
          aria-hidden="true"
        >
          <path d="M12 .587l3.668 7.568L24 9.423l-6 5.847 1.417 8.253L12 19.196l-7.417 4.327L6 15.27 0 9.423l8.332-1.268z" />
        </svg>
      ))}
    </span>
  );
}

// ── Badge ──────────────────────────────────────────────────────────────
function AnnouncementBadge({
  text,
  href,
}: {
  text: string;
  href?: string;
}) {
  const inner = (
    <span className="relative rounded-full px-3 py-1 text-sm leading-6 text-muted-foreground ring-1 ring-border hover:ring-border/70 transition-colors">
      {text}{" "}
      {href && (
        <span className="font-semibold text-primary">
          <span className="absolute inset-0" aria-hidden="true" />
          Read more <span aria-hidden="true">&rarr;</span>
        </span>
      )}
    </span>
  );
  return (
    <div className="hidden sm:mt-32 sm:flex lg:mt-16">
      {href ? <Link href={href}>{inner}</Link> : inner}
    </div>
  );
}

// ── CTAs ───────────────────────────────────────────────────────────────
function PrimaryCTAButton({ cta }: { cta: NonNullable<HeroBlockProps["primaryCTA"]> }) {
  return (
    <Link
      href={cta.href}
      className={cn(
        "inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground",
        "shadow-sm hover:bg-primary/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        "transition-colors duration-150",
      )}
      {...(cta.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      <ShoppingBag className="size-4" aria-hidden="true" />
      {cta.text}
    </Link>
  );
}

function SecondaryCTAButton({ cta }: { cta: NonNullable<HeroBlockProps["secondaryCTA"]> }) {
  return (
    <Link
      href={cta.href}
      className="inline-flex items-center gap-2 text-sm font-semibold leading-6 text-foreground group"
      {...(cta.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {cta.text}
      <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
    </Link>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Variant: Centered
// ═══════════════════════════════════════════════════════════════════════
function CenteredHero({
  heading,
  subheading,
  announcement,
  announcementHref,
  primaryCTA,
  secondaryCTA,
  logoSrc,
}: HeroBlockProps) {
  return (
    <section className="relative isolate overflow-hidden bg-background">
      {/* Decorative blurred gradient circles */}
      <div
        className="absolute inset-x-0 -top-40 -z-10 transform-gpu overflow-hidden blur-3xl sm:-top-80"
        aria-hidden="true"
      >
        <div
          className="relative left-[calc(50%-11rem)] aspect-[1155/678] w-[36.125rem] -translate-x-1/2 rotate-[30deg] bg-linear-to-tr from-primary/40 to-secondary/40 opacity-30 sm:left-[calc(50%-30rem)] sm:w-[72.1875rem]"
        />
      </div>

      <div className="mx-auto max-w-2xl py-32 sm:py-48 lg:py-56 px-4">
        <div className="text-center">
          {logoSrc && (
            <Image
              src={logoSrc}
              alt=""
              width={120}
              height={40}
              className="mx-auto h-11 w-auto mb-8"
            />
          )}

          {announcement && (
            <AnnouncementBadge text={announcement} href={announcementHref} />
          )}

          <h1 className="mt-10 text-4xl font-bold tracking-tight text-foreground sm:text-6xl">
            {heading}
          </h1>

          {subheading && (
            <p className="mt-6 text-lg leading-8 text-muted-foreground">
              {subheading}
            </p>
          )}

          {(primaryCTA || secondaryCTA) && (
            <div className="mt-10 flex items-center justify-center gap-x-6">
              {primaryCTA && <PrimaryCTAButton cta={primaryCTA} />}
              {secondaryCTA && <SecondaryCTAButton cta={secondaryCTA} />}
            </div>
          )}
        </div>
      </div>

      {/* Bottom blur */}
      <div
        className="absolute inset-x-0 top-[calc(100%-13rem)] -z-10 transform-gpu overflow-hidden blur-3xl sm:top-[calc(100%-30rem)]"
        aria-hidden="true"
      >
        <div className="relative left-[calc(50%+3rem)] aspect-[1155/678] w-[36.125rem] -translate-x-1/2 bg-linear-to-tr from-primary/40 to-secondary/40 opacity-20 sm:left-[calc(50%+36rem)] sm:w-[72.1875rem]" />
      </div>
    </section>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Variant: Split (left or right)
// ═══════════════════════════════════════════════════════════════════════
function SplitHero({
  heading,
  subheading,
  announcement,
  announcementHref,
  primaryCTA,
  secondaryCTA,
  image,
  logoSrc,
  variant = "split-left",
}: HeroBlockProps) {
  const imageRight = variant === "split-left";

  return (
    <section className="relative bg-background">
      <div
        className={cn(
          "mx-auto max-w-7xl lg:grid lg:grid-cols-12 lg:gap-x-8 lg:px-8",
          !imageRight && "flex flex-col-reverse lg:flex-row-reverse",
        )}
      >
        {/* Content col */}
        <div
          className={cn(
            "px-6 pb-24 pt-10 sm:pb-32 lg:px-0 lg:pb-56 lg:pt-48 xl:pb-60",
            imageRight ? "lg:col-span-7 xl:col-span-6" : "lg:col-span-7 xl:col-span-6",
          )}
        >
          <div className="mx-auto max-w-2xl lg:mx-0">
            {logoSrc && (
              <Image src={logoSrc} alt="" width={120} height={44} className="h-11 w-auto mb-6" />
            )}

            {announcement && (
              <AnnouncementBadge text={announcement} href={announcementHref} />
            )}

            <h1 className="mt-10 text-4xl font-bold tracking-tight text-foreground sm:mt-10 sm:text-6xl">
              {heading}
            </h1>

            {subheading && (
              <p className="mt-6 text-lg leading-8 text-muted-foreground">
                {subheading}
              </p>
            )}

            {(primaryCTA || secondaryCTA) && (
              <div className="mt-10 flex items-center gap-x-6">
                {primaryCTA && <PrimaryCTAButton cta={primaryCTA} />}
                {secondaryCTA && <SecondaryCTAButton cta={secondaryCTA} />}
              </div>
            )}
          </div>
        </div>

        {/* Image col */}
        <div
          className={cn(
            "relative",
            imageRight
              ? "lg:col-span-5 lg:-mr-8 xl:absolute xl:inset-0 xl:left-1/2 xl:mr-0"
              : "lg:col-span-5 lg:-ml-8",
          )}
        >
          {image ? (
            <Image
              src={image.src}
              alt={image.alt}
              width={image.width ?? 1920}
              height={image.height ?? 1080}
              className="aspect-[3/2] w-full bg-muted object-cover lg:absolute lg:inset-0 lg:aspect-auto lg:h-full"
              priority
              unoptimized
            />
          ) : (
            <div className="aspect-[3/2] w-full bg-muted lg:absolute lg:inset-0 lg:aspect-auto lg:h-full flex items-center justify-center">
              <ShoppingBag className="size-16 text-muted-foreground/30" />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Variant: Image Tiles
// ═══════════════════════════════════════════════════════════════════════
function ImageTilesHero({
  heading,
  subheading,
  announcement,
  announcementHref,
  primaryCTA,
  secondaryCTA,
  imageTiles = [],
}: HeroBlockProps) {
  const tiles =
    imageTiles.length > 0
      ? imageTiles
      : Array.from({ length: 6 }, (_, i) => ({
          src: "",
          alt: `Tile image ${i + 1}`,
        }));

  return (
    <section className="relative isolate overflow-hidden bg-background">
      {/* Background grid pattern */}
      <svg
        className="absolute inset-0 -z-10 size-full stroke-border/10 [mask-image:radial-gradient(100%_100%_at_top_right,white,transparent)]"
        aria-hidden="true"
      >
        <defs>
          <pattern id="hero-tiles-grid" width={200} height={200} x="50%" y={-1} patternUnits="userSpaceOnUse">
            <path d="M.5 200V.5H200" fill="none" />
          </pattern>
        </defs>
        <rect fill="url(#hero-tiles-grid)" width="100%" height="100%" strokeWidth={0} />
      </svg>

      {/* Gradient blob */}
      <div
        className="absolute left-[calc(50%-4rem)] top-10 -z-10 transform-gpu blur-3xl sm:left-[calc(50%-18rem)] lg:left-48 lg:top-[calc(50%-30rem)] xl:left-[calc(50%-24rem)]"
        aria-hidden="true"
      >
        <div className="aspect-[1108/632] w-[69.25rem] bg-linear-to-r from-primary/40 to-secondary/40 opacity-20" />
      </div>

      <div className="mx-auto max-w-7xl px-6 pb-24 pt-10 sm:pb-32 lg:flex lg:px-8 lg:py-40">
        {/* Content */}
        <div className="mx-auto max-w-2xl shrink-0 lg:mx-0 lg:max-w-xl lg:pt-8">
          {announcement && (
            <AnnouncementBadge text={announcement} href={announcementHref} />
          )}

          <h1 className="mt-10 text-4xl font-bold tracking-tight text-foreground sm:text-6xl">
            {heading}
          </h1>

          {subheading && (
            <p className="mt-6 text-lg leading-8 text-muted-foreground">
              {subheading}
            </p>
          )}

          {(primaryCTA || secondaryCTA) && (
            <div className="mt-10 flex items-center gap-x-6">
              {primaryCTA && <PrimaryCTAButton cta={primaryCTA} />}
              {secondaryCTA && <SecondaryCTAButton cta={secondaryCTA} />}
            </div>
          )}

          {/* Social proof */}
          <div className="mt-10 flex items-center gap-x-6">
            <div className="flex items-center gap-2">
              <div className="flex -space-x-2">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="size-8 rounded-full border-2 border-background bg-primary/20 flex items-center justify-center text-xs font-bold text-primary"
                    aria-hidden="true"
                  >
                    {String.fromCharCode(64 + i)}
                  </div>
                ))}
              </div>
              <StarRating rating={5} />
              <p className="text-sm text-muted-foreground">
                <span className="font-semibold text-foreground">500+</span> happy customers
              </p>
            </div>
          </div>
        </div>

        {/* Image tiles grid */}
        <div className="mx-auto mt-16 flex max-w-2xl sm:mt-24 lg:ml-10 lg:mr-0 lg:mt-0 lg:max-w-none lg:flex-none xl:ml-32">
          <div className="max-w-3xl flex-none sm:max-w-5xl lg:max-w-none">
            <div className="-m-2 rounded-xl bg-muted/5 p-2 ring-1 ring-inset ring-border/10 lg:-m-4 lg:rounded-2xl lg:p-4">
              <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
                {tiles.slice(0, 6).map((tile, idx) => (
                  <div
                    key={idx}
                    className={cn(
                      "relative aspect-[3/4] overflow-hidden rounded-xl bg-muted shadow-lg ring-1 ring-border/10",
                      idx === 0 && "row-span-2",
                    )}
                  >
                    {tile.src ? (
                      <Image
                        src={tile.src}
                        alt={tile.alt}
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    ) : (
                      <div className="size-full bg-linear-to-br from-primary/10 to-secondary/10" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Variant: Full-bleed background image
// ═══════════════════════════════════════════════════════════════════════
function FullBleedHero({
  heading,
  subheading,
  announcement,
  announcementHref,
  primaryCTA,
  secondaryCTA,
  image,
}: HeroBlockProps) {
  return (
    <section className="relative min-h-[600px] flex items-center overflow-hidden isolate">
      {/* Background image */}
      {image ? (
        <Image
          src={image.src}
          alt={image.alt}
          fill
          className="object-cover -z-20"
          priority
          unoptimized
        />
      ) : (
        <div className="absolute inset-0 -z-20 bg-linear-to-br from-primary/30 to-secondary/30" />
      )}

      {/* Overlay */}
      <div className="absolute inset-0 -z-10 bg-black/50" aria-hidden="true" />

      <div className="mx-auto max-w-7xl px-6 py-32 sm:py-48 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          {announcement && (
            <div className="mb-8 flex justify-center">
              <span className="relative rounded-full px-3 py-1 text-sm leading-6 text-white/80 ring-1 ring-white/20">
                {announcement}
                {announcementHref && (
                  <Link href={announcementHref} className="ml-2 font-semibold text-white">
                    <span className="absolute inset-0" aria-hidden="true" />
                    Learn more <span aria-hidden="true">&rarr;</span>
                  </Link>
                )}
              </span>
            </div>
          )}

          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-6xl drop-shadow-2xl">
            {heading}
          </h1>

          {subheading && (
            <p className="mt-6 text-lg leading-8 text-white/80">
              {subheading}
            </p>
          )}

          {(primaryCTA || secondaryCTA) && (
            <div className="mt-10 flex items-center justify-center gap-x-6">
              {primaryCTA && (
                <Link
                  href={primaryCTA.href}
                  className="rounded-lg bg-white px-4 py-3 text-sm font-semibold text-foreground shadow-sm hover:bg-white/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white transition-colors"
                >
                  {primaryCTA.text}
                </Link>
              )}
              {secondaryCTA && (
                <Link
                  href={secondaryCTA.href}
                  className="text-sm font-semibold leading-6 text-white group flex items-center gap-2"
                >
                  {secondaryCTA.text}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Variant: Angled (content left, image right with clip-path)
// ═══════════════════════════════════════════════════════════════════════
function AngledHero({
  heading,
  subheading,
  announcement,
  announcementHref,
  primaryCTA,
  secondaryCTA,
  image,
}: HeroBlockProps) {
  return (
    <section className="relative isolate bg-background min-h-[600px] flex items-center overflow-hidden">
      {/* Background gradient for the right half */}
      <div
        className="absolute inset-y-0 right-1/2 -z-10 -mr-96 w-[200%] origin-top-right skew-x-[-30deg] bg-muted shadow-xl shadow-primary/10 ring-1 ring-primary/10 sm:-mr-80 lg:-mr-96"
        aria-hidden="true"
      />

      <div className="mx-auto max-w-7xl px-6 py-32 sm:py-40 lg:grid lg:grid-cols-2 lg:px-8">
        {/* Content */}
        <div className="max-w-2xl lg:mx-0 lg:max-w-xl lg:flex-auto lg:py-6">
          {announcement && (
            <AnnouncementBadge text={announcement} href={announcementHref} />
          )}

          <h1 className="mt-10 max-w-lg text-4xl font-bold tracking-tight text-foreground sm:text-6xl">
            {heading}
          </h1>

          {subheading && (
            <p className="mt-6 text-base leading-7 text-muted-foreground">
              {subheading}
            </p>
          )}

          <div className="mt-10 flex items-center gap-x-6">
            {primaryCTA && <PrimaryCTAButton cta={primaryCTA} />}
            {secondaryCTA && <SecondaryCTAButton cta={secondaryCTA} />}
          </div>
        </div>

        {/* Image */}
        <div className="mt-16 sm:mt-24 lg:mt-0 lg:shrink-0 lg:grow">
          {image ? (
            <div className="relative overflow-hidden rounded-2xl shadow-2xl">
              <Image
                src={image.src}
                alt={image.alt}
                width={image.width ?? 700}
                height={image.height ?? 500}
                className="w-full object-cover"
                priority
                unoptimized
              />
            </div>
          ) : (
            <div className="aspect-[4/3] rounded-2xl bg-muted flex items-center justify-center">
              <ShoppingBag className="size-16 text-muted-foreground/30" />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Public API: HeroBlock
// ═══════════════════════════════════════════════════════════════════════

const VARIANT_MAP: Record<HeroVariant, React.ComponentType<HeroBlockProps>> = {
  centered: CenteredHero,
  "split-left": SplitHero,
  "split-right": SplitHero,
  "image-tiles": ImageTilesHero,
  angled: AngledHero,
  "full-bleed": FullBleedHero,
};

/**
 * HeroBlock
 *
 * Drop-in hero section with multiple visual variants.
 * All colours respond to the active store theme.
 *
 * @example
 * <HeroBlock
 *   variant="split-left"
 *   heading="Summer Collection"
 *   subheading="New arrivals, fresh styles."
 *   primaryCTA={{ text: "Shop Now", href: "/products" }}
 *   image={{ src: "/hero.jpg", alt: "Summer clothes" }}
 * />
 */
export function HeroBlock(props: HeroBlockProps) {
  const variant: HeroVariant = props.variant ?? "centered";
  const Component = VARIANT_MAP[variant] ?? CenteredHero;
  return <Component {...props} variant={variant} />;
}

export { CenteredHero, SplitHero, ImageTilesHero, FullBleedHero, AngledHero };
export type { HeroBlockProps, HeroVariant };
