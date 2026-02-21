"use client";
/**
 * Promo & Incentives Blocks
 *
 * Ported from tailwind-css-prebuild-ui-themes:
 *  - ecommerce/incentives (trust/incentive strip + cards)
 *  - ecommerce/promo-sections
 *
 * All colours use CSS theme variables.
 */

import Image from "next/image";
import Link from "next/link";
import { Truck, RefreshCw, Gift, Lock, Headphones, Heart } from "lucide-react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { IncentivesProps, Incentive, PromoSectionProps } from "../types";

// ── Icon mapper ────────────────────────────────────────────────────────
const INCENTIVE_ICONS = {
  shipping: Truck,
  exchange: RefreshCw,
  gift: Gift,
  lock: Lock,
  support: Headphones,
  heart: Heart,
} as const;

// ═══════════════════════════════════════════════════════════════════════
// Incentives: Strip Variant
// ═══════════════════════════════════════════════════════════════════════

function IncentiveStrip({ incentives, headline }: IncentivesProps) {
  return (
    <section aria-label="Store incentives" className="bg-muted/40 border-y border-border">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {headline && (
          <h2 className="sr-only">{headline}</h2>
        )}
        <div
          className={cn(
            "grid gap-y-8 text-center",
            incentives.length === 2 && "sm:grid-cols-2",
            incentives.length === 3 && "sm:grid-cols-3",
            incentives.length >= 4 && "sm:grid-cols-2 lg:grid-cols-4",
          )}
        >
          {incentives.map((incentive, idx) => (
            <IncentiveItem key={idx} incentive={incentive} variant="strip" />
          ))}
        </div>
      </div>
    </section>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Incentives: Cards Variant
// ═══════════════════════════════════════════════════════════════════════

function IncentiveCards({ incentives, headline }: IncentivesProps) {
  return (
    <section aria-label="Store incentives" className="bg-background">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        {headline && (
          <h2 className="text-2xl font-bold tracking-tight text-foreground mb-10 text-center">
            {headline}
          </h2>
        )}
        <div
          className={cn(
            "grid gap-8",
            incentives.length === 2 && "sm:grid-cols-2",
            incentives.length === 3 && "sm:grid-cols-3",
            incentives.length >= 4 && "sm:grid-cols-2 lg:grid-cols-4",
          )}
        >
          {incentives.map((incentive, idx) => (
            <IncentiveItem key={idx} incentive={incentive} variant="cards" />
          ))}
        </div>
      </div>
    </section>
  );
}

// ── Shared incentive item ──────────────────────────────────────────────
function IncentiveItem({
  incentive,
  variant,
}: {
  incentive: Incentive;
  variant: "strip" | "cards";
}) {
  const Icon = INCENTIVE_ICONS[incentive.icon] ?? Truck;

  if (variant === "strip") {
    return (
      <div className="flex flex-col items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-full bg-primary/10">
          <Icon className="size-5 text-primary" aria-hidden="true" />
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">{incentive.name}</p>
          {incentive.description && (
            <p className="mt-0.5 text-xs text-muted-foreground">{incentive.description}</p>
          )}
        </div>
      </div>
    );
  }

  // cards variant
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6 shadow-sm">
      <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10">
        <Icon className="size-6 text-primary" aria-hidden="true" />
      </div>
      <div>
        <h3 className="text-base font-semibold text-foreground">{incentive.name}</h3>
        {incentive.description && (
          <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">
            {incentive.description}
          </p>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// IncentivesBlock – public API
// ═══════════════════════════════════════════════════════════════════════

/**
 * IncentivesBlock
 *
 * Trust / incentive strip or card grid.
 *
 * @example
 * <IncentivesBlock
 *   variant="strip"
 *   incentives={[
 *     { name: "Free Shipping", description: "On orders over $50", icon: "shipping" },
 *     { name: "Easy Returns", description: "90-day return window", icon: "exchange" },
 *     { name: "Secure Payment", description: "256-bit SSL encryption", icon: "lock" },
 *   ]}
 * />
 */
export function IncentivesBlock({ variant = "strip", ...props }: IncentivesProps) {
  return variant === "cards" ? (
    <IncentiveCards variant="cards" {...props} />
  ) : (
    <IncentiveStrip variant="strip" {...props} />
  );
}

// ═══════════════════════════════════════════════════════════════════════
// PromoSectionBlock
// ═══════════════════════════════════════════════════════════════════════

/**
 * PromoSectionBlock
 *
 * Full-width promotional section with heading, description and CTAs.
 * Three layout variants: 'centered', 'with-image', 'split-image'.
 */
export function PromoSectionBlock({
  heading,
  description,
  primaryCTA,
  secondaryCTA,
  backgroundImage,
  overlayOpacity = 60,
  variant = "centered",
}: PromoSectionProps) {
  if (variant === "centered") {
    return (
      <section className="relative isolate overflow-hidden bg-card border-y border-border">
        <div className="px-6 py-24 sm:px-6 sm:py-32 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              {heading}
            </h2>
            <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-muted-foreground">
              {description}
            </p>
            {(primaryCTA || secondaryCTA) && (
              <div className="mt-10 flex items-center justify-center gap-x-6">
                {primaryCTA && (
                  <Link
                    href={primaryCTA.href}
                    className="rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors"
                  >
                    {primaryCTA.text}
                  </Link>
                )}
                {secondaryCTA && (
                  <Link
                    href={secondaryCTA.href}
                    className="text-sm font-semibold leading-6 text-foreground flex items-center gap-1 group"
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

  if (variant === "with-image") {
    return (
      <section className="relative isolate overflow-hidden min-h-[400px] flex items-center">
        {backgroundImage ? (
          <Image
            src={backgroundImage}
            alt=""
            fill
            className="object-cover -z-20"
            aria-hidden="true"
            unoptimized
          />
        ) : (
          <div className="absolute inset-0 -z-20 bg-linear-to-br from-primary/30 to-secondary/30" />
        )}
        <div
          className="absolute inset-0 -z-10"
          style={{ backgroundColor: `rgba(0,0,0,${overlayOpacity / 100})` }}
          aria-hidden="true"
        />
        <div className="mx-auto max-w-7xl px-6 py-24 lg:px-8">
          <div className="mx-auto max-w-2xl text-center text-white">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl drop-shadow-lg">
              {heading}
            </h2>
            <p className="mt-6 text-lg leading-8 text-white/80">{description}</p>
            {(primaryCTA || secondaryCTA) && (
              <div className="mt-10 flex items-center justify-center gap-x-6">
                {primaryCTA && (
                  <Link
                    href={primaryCTA.href}
                    className="rounded-lg bg-white px-4 py-3 text-sm font-semibold text-foreground shadow-sm hover:bg-white/90 transition-colors"
                  >
                    {primaryCTA.text}
                  </Link>
                )}
                {secondaryCTA && (
                  <Link
                    href={secondaryCTA.href}
                    className="text-sm font-semibold text-white flex items-center gap-1 group"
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

  // split-image variant
  return (
    <section className="relative bg-background overflow-hidden">
      <div className="mx-auto max-w-7xl">
        <div className="relative z-10 lg:w-full lg:max-w-2xl">
          <svg
            className="absolute inset-y-0 right-8 hidden h-full w-80 translate-x-1/2 fill-background lg:block"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <polygon points="0,0 90,0 50,100 0,100" />
          </svg>

          <div className="relative px-6 py-32 sm:py-40 lg:px-8 lg:py-56 lg:pr-0">
            <div className="mx-auto max-w-2xl lg:mx-0 lg:max-w-xl">
              <h2 className="text-4xl font-bold tracking-tight text-foreground sm:text-6xl">
                {heading}
              </h2>
              <p className="mt-6 text-lg leading-8 text-muted-foreground">{description}</p>
              <div className="mt-10 flex items-center gap-x-6">
                {primaryCTA && (
                  <Link
                    href={primaryCTA.href}
                    className="rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow hover:bg-primary/90 transition-colors"
                  >
                    {primaryCTA.text}
                  </Link>
                )}
                {secondaryCTA && (
                  <Link
                    href={secondaryCTA.href}
                    className="text-sm font-semibold text-foreground flex items-center gap-1 group"
                  >
                    {secondaryCTA.text}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-muted lg:absolute lg:inset-y-0 lg:right-0 lg:w-1/2">
        {backgroundImage ? (
          <div className="relative h-56 sm:h-72 lg:h-full">
            <Image
              src={backgroundImage}
              alt=""
              fill
              className="object-cover"
              aria-hidden="true"
              unoptimized
            />
          </div>
        ) : (
          <div className="h-56 sm:h-72 lg:h-full bg-linear-to-br from-primary/20 to-secondary/20" />
        )}
      </div>
    </section>
  );
}

export type { IncentivesProps, Incentive, PromoSectionProps };
